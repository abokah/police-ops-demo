// Replace Mobile/src/services/offlineQueue.ts with this entire file.
// Native prototype: depends on the SecureStore helper from the previous update.
// Existing AsyncStorage queue and review keys are retained; no records are reassigned.
// Filtering is not encryption or protection against direct local-storage tampering.
// New-format incident retries require migration 007 and its matching backend.
// Legacy incidents stay held. Backup requests are never auto-sent.

import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { appConfig } from '../config/appConfig';
import { readSecureSession } from './secureSessionStorage';

const QUEUE_KEY = 'offline_queue';
const BACKUP_REVIEW_KEY = 'backup_queue_reviews_v1';
const OFFICER_ENDPOINTS = ['/traffic-stops', '/incidents', '/backup-requests'];

export interface QueueItem {
  id: string;
  endpoint: string;
  method: 'POST';
  payload: any;
  ownerOfficerId?: string;
  lastError?: string;
}

export interface BackupQueueReview {
  queueItemId: string;
  submissionId: string;
  ownerOfficerId: string;
  reviewedByOfficerId: string;
  reviewedAt: string;
  outcome: 'ASSISTANCE_NO_LONGER_NEEDED_LOCALLY';
  reason: string;
  originalItem: QueueItem;
}

interface OfficerIdentity { officerId: string; token: string; }
let storageLock: Promise<unknown> = Promise.resolve();
let activeSync: Promise<{ pending: number }> | null = null;

function withStorageLock<T>(operation: () => Promise<T>): Promise<T> {
  const next = storageLock.then(operation);
  storageLock = next.then(() => undefined, () => undefined);
  return next;
}

async function currentOfficer(): Promise<OfficerIdentity | null> {
  const session = await readSecureSession('officer');
  const profile = session?.profile as any;
  if (!session || typeof profile?.id !== 'string' || !profile.id) return null;
  return { officerId: profile.id, token: session.token };
}

async function requireOfficer(): Promise<OfficerIdentity> {
  const officer = await currentOfficer();
  if (!officer) throw new Error('An officer session is required.');
  return officer;
}

function sameSession(first: OfficerIdentity, second: OfficerIdentity | null): boolean {
  return second !== null && first.officerId === second.officerId && first.token === second.token;
}

async function readQueue(): Promise<QueueItem[]> {
  const raw = await AsyncStorage.getItem(QUEUE_KEY);
  if (!raw) return [];
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error('Offline queue has an invalid format.');
  return parsed;
}

async function writeQueue(queue: QueueItem[]): Promise<void> {
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
}

async function readBackupReviews(): Promise<BackupQueueReview[]> {
  const raw = await AsyncStorage.getItem(BACKUP_REVIEW_KEY);
  if (!raw) return [];
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error('Backup review storage has an invalid format.');
  return parsed;
}

export async function getQueueItems(): Promise<QueueItem[]> {
  return withStorageLock(async () => {
    const officer = await requireOfficer();
    const queue = await readQueue();
    if (!sameSession(officer, await currentOfficer())) {
      throw new Error('Officer session changed. Refresh the queue.');
    }
    return queue.filter(item => item.ownerOfficerId === officer.officerId);
  });
}

export async function getLocalBackupReviews(): Promise<BackupQueueReview[]> {
  return withStorageLock(async () => {
    const officer = await requireOfficer();
    const reviews = await readBackupReviews();
    if (!sameSession(officer, await currentOfficer())) {
      throw new Error('Officer session changed. Refresh the history.');
    }
    return reviews.filter(review =>
      review.ownerOfficerId === officer.officerId &&
      review.reviewedByOfficerId === officer.officerId
    ).sort((a, b) => b.reviewedAt.localeCompare(a.reviewedAt));
  });
}

export async function addToQueue(item: QueueItem): Promise<void> {
  const frozen: QueueItem = JSON.parse(JSON.stringify(item));
  await withStorageLock(async () => {
    const officer = await requireOfficer();
    if (!frozen.ownerOfficerId || frozen.ownerOfficerId !== officer.officerId) {
      throw new Error('Queue submission must explicitly belong to the current officer.');
    }
    if (!frozen.id || frozen.method !== 'POST' || !OFFICER_ENDPOINTS.includes(frozen.endpoint)) {
      throw new Error('Unsupported officer queue submission.');
    }
    const queue = await readQueue();
    const existing = queue.find(entry => entry.id === frozen.id && entry.endpoint === frozen.endpoint);
    if (existing) {
      if (existing.ownerOfficerId !== frozen.ownerOfficerId ||
          JSON.stringify(existing.payload) !== JSON.stringify(frozen.payload)) {
        throw new Error('Queue reference already belongs to another submission.');
      }
      return;
    }
    if (!sameSession(officer, await currentOfficer())) {
      throw new Error('Officer session changed before queue storage.');
    }
    queue.push(frozen);
    await writeQueue(queue);
  });
}

export async function removeFromQueue(id: string, endpoint: string): Promise<void> {
  await withStorageLock(async () => {
    const officer = await requireOfficer();
    const queue = await readQueue();
    const matches = queue.filter(item => item.id === id && item.endpoint === endpoint);
    if (matches.length === 0) return;
    if (matches.length !== 1 || matches[0].ownerOfficerId !== officer.officerId) {
      throw new Error('This queue item cannot be removed by the current officer.');
    }
    if (!sameSession(officer, await currentOfficer())) {
      throw new Error('Officer session changed before queue removal.');
    }
    await writeQueue(queue.filter(item => !(item.id === id && item.endpoint === endpoint)));
  });
}

async function recordQueueError(item: QueueItem, message: string, identity: OfficerIdentity): Promise<void> {
  await withStorageLock(async () => {
    if (!sameSession(identity, await currentOfficer())) return;
    const queue = await readQueue();
    await writeQueue(queue.map(entry =>
      entry.id === item.id && entry.endpoint === item.endpoint &&
      entry.ownerOfficerId === identity.officerId
        ? { ...entry, lastError: message } : entry
    ));
  });
}

async function runSync(): Promise<{ pending: number }> {
  const identity = await requireOfficer();

  const snapshot = await withStorageLock(async () => {
    const queue = await readQueue();

    return queue.filter(
      (item) => item.ownerOfficerId === identity.officerId
    );
  });

  for (const item of snapshot) {
    if (!sameSession(identity, await currentOfficer())) {
      break;
    }

    // Backups always require explicit review.
    if (item.endpoint === '/backup-requests') {
      await recordQueueError(
        item,
        'Held for explicit review. General sync will not send backup requests.',
        identity
      );
      continue;
    }

    if (
      item.method !== 'POST' ||
      !OFFICER_ENDPOINTS.includes(item.endpoint)
    ) {
      await recordQueueError(
        item,
        'Unsupported queue item held for review.',
        identity
      );
      continue;
    }

    if (
      item.endpoint === '/traffic-stops' &&
      !item.payload?.submissionId
    ) {
      await recordQueueError(
        item,
        'Legacy traffic stop held for manual reconciliation.',
        identity
      );
      continue;
    }

    if (
      item.endpoint === '/incidents' &&
      !item.payload?.submissionId
    ) {
      await recordQueueError(
        item,
        'Legacy incident held for manual reconciliation. No backend submission reference exists.',
        identity
      );
      continue;
    }

    try {
      await axios.post(
        `${appConfig.apiBaseUrl.replace(/\/$/, '')}${item.endpoint}`,
        item.payload,
        {
          timeout: 15000,
          headers: {
            Authorization: `Bearer ${identity.token}`
          }
        }
      );
    } catch (error: any) {
      const status = error?.response?.status;

      const message =
        status === 401
          ? 'Session rejected. Log in again before syncing.'
          : error?.response
            ? `HTTP ${status}: ${
                error.response.data?.message || 'Request rejected'
              }`
            : 'No server response; retained for retry.';

      await recordQueueError(item, message, identity);

      if (status === 401 || !error?.response) {
        break;
      }

      continue;
    }

    if (!sameSession(identity, await currentOfficer())) {
      break;
    }

    await removeFromQueue(item.id, item.endpoint);
  }

  const remaining = await getQueueItems();

  return {
    pending: remaining.length
  };
}
export function flushQueue(): Promise<{ pending: number }> {
  if (activeSync) return activeSync;
  activeSync = runSync().finally(() => { activeSync = null; });
  return activeSync;
}

export async function resolveBackupLocally(queueItemId: string, reason: string): Promise<void> {
  const trimmedReason = reason.trim();
  if (trimmedReason.length < 5 || trimmedReason.length > 1000) {
    throw new Error('Enter a review reason between 5 and 1000 characters.');
  }
  await withStorageLock(async () => {
    const officer = await requireOfficer();
    const queue = await readQueue();
    const matches = queue.filter(item => item.id === queueItemId && item.endpoint === '/backup-requests');
    if (matches.length !== 1) {
      throw new Error('The queue item is missing or duplicated. Refresh before reviewing.');
    }
    const item = matches[0];
    if (!item.payload?.submissionId || item.ownerOfficerId !== officer.officerId) {
      throw new Error('Only the recorded owner can review a new-format backup request.');
    }
    const reviews = await readBackupReviews();
    const existing = reviews.find(review => review.queueItemId === item.id &&
      review.submissionId === item.payload.submissionId);
    if (existing) {
      if (existing.ownerOfficerId !== officer.officerId ||
          existing.reviewedByOfficerId !== officer.officerId ||
          JSON.stringify(existing.originalItem.payload) !== JSON.stringify(item.payload)) {
        throw new Error('Existing review does not match this submission.');
      }
    } else {
      if (!sameSession(officer, await currentOfficer())) {
        throw new Error('Officer session changed before review storage.');
      }
      const review: BackupQueueReview = {
        queueItemId: item.id,
        submissionId: item.payload.submissionId,
        ownerOfficerId: officer.officerId,
        reviewedByOfficerId: officer.officerId,
        reviewedAt: new Date().toISOString(),
        outcome: 'ASSISTANCE_NO_LONGER_NEEDED_LOCALLY',
        reason: trimmedReason,
        originalItem: item
      };
      // Save review first. On queue-removal failure, retry reuses this review.
      await AsyncStorage.setItem(BACKUP_REVIEW_KEY, JSON.stringify([...reviews, review]));
    }
    if (!sameSession(officer, await currentOfficer())) {
      throw new Error('Officer session changed. Review may be saved; the item remains held.');
    }
    await writeQueue(queue.filter(entry =>
      !(entry.id === item.id && entry.endpoint === '/backup-requests')));
  });
}
