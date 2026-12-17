import AsyncStorage from '@react-native-async-storage/async-storage';
import api from './api';
import { appConfig } from '../config/appConfig';

export type LookupName =
  | 'violation-codes'
  | 'backup-severities';

export interface LookupOption {
  code: string;
  label: string;
  description?: string;
  default_fine_amount?: string | number;
  currency?: string;
  points?: number | null;
}

export interface CachedLookup {
  items: LookupOption[];
  fetchedAt: string;
}

function cacheKey(name: LookupName): string {
  // Separate caches when the configured backend changes.
  return `police_lookup_v1:${appConfig.apiBaseUrl}:${name}`;
}

function validItems(value: unknown): value is LookupOption[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        item !== null &&
        typeof item === 'object' &&
        typeof item.code === 'string' &&
        item.code.length > 0 &&
        typeof item.label === 'string'
    )
  );
}

export async function getCachedLookup(
  name: LookupName
): Promise<CachedLookup | null> {
  try {
    const raw = await AsyncStorage.getItem(cacheKey(name));

    if (!raw) return null;

    const parsed = JSON.parse(raw);

    if (
      !validItems(parsed.items) ||
      typeof parsed.fetchedAt !== 'string' ||
      Number.isNaN(Date.parse(parsed.fetchedAt))
    ) {
      return null;
    }

    return parsed;
  } catch {
    // A cache read failure must not prevent an online refresh.
    return null;
  }
}

export async function refreshLookup(
  name: LookupName
): Promise<CachedLookup & { persisted: boolean }> {
  const response = await api.get(`/lookups/${name}`, {
    timeout: 10000
  });

  if (!validItems(response.data)) {
    throw new Error('The backend returned an invalid lookup list.');
  }

  const lookup: CachedLookup = {
    items: response.data,
    fetchedAt: new Date().toISOString()
  };

  let persisted = true;

  try {
    // Save even an empty list: the backend may have deactivated
    // every option. Do not restore old options in that situation.
    await AsyncStorage.setItem(
      cacheKey(name),
      JSON.stringify(lookup)
    );
  } catch {
    persisted = false;
  }

  return { ...lookup, persisted };
}