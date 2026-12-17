import React, { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  ActivityIndicator,
  Alert,
  Button,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import api from '../services/api';
import { getStoredOfficer } from '../services/sessionService';
import {
  flushQueue,
  getQueueItems,
  resolveBackupLocally
} from '../services/offlineQueue';
import type { QueueItem } from '../services/offlineQueue';

export default function SyncCenterScreen({ navigation }: any) {
  const [items, setItems] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [checkingItemId, setCheckingItemId] =
    useState<string | null>(null);
  const [reviewItem, setReviewItem] =
    useState<QueueItem | null>(null);
  const [reviewReason, setReviewReason] = useState('');
  const [resolving, setResolving] = useState(false);

  const loadingRef = useRef(false);
  const syncingRef = useRef(false);
  const checkingRef = useRef(false);
  const resolvingRef = useRef(false);
  const confirmingRef = useRef(false);
  const reviewOpenRef = useRef(false);

  const queueFocusedRef = useRef(false);
  const queueLoadVersion = useRef(0);

  const operationBusy =
    loading ||
    syncing ||
    checkingItemId !== null ||
    resolving ||
    reviewItem !== null;

  async function loadItems() {
  const version = ++queueLoadVersion.current;

  loadingRef.current = true;
  setItems([]);
  setLoading(true);
  setErrorMessage('');

  try {
    const queue = await getQueueItems();

    if (
      queueFocusedRef.current &&
      version === queueLoadVersion.current
    ) {
      setItems(queue);
    }
  } catch {
    if (
      queueFocusedRef.current &&
      version === queueLoadVersion.current
    ) {
      setErrorMessage(
        'Could not load your queue. Confirm your officer session. Stored records have not been cleared.'
      );
    }
  } finally {
    if (version === queueLoadVersion.current) {
      loadingRef.current = false;

      if (queueFocusedRef.current) {
        setLoading(false);
      }
    }
  }
}

useFocusEffect(
  useCallback(() => {
    queueFocusedRef.current = true;
    void loadItems();

    return () => {
      queueFocusedRef.current = false;
      queueLoadVersion.current += 1;
      loadingRef.current = false;

      setItems([]);
      setErrorMessage('');

      reviewOpenRef.current = false;
      setReviewItem(null);
      setReviewReason('');
    };
  }, [])
);

  async function handleSync() {
    if (
      loadingRef.current ||
      syncingRef.current ||
      checkingRef.current ||
      resolvingRef.current ||
      reviewOpenRef.current
    ) {
      return;
    }

    syncingRef.current = true;
    setSyncing(true);
    setErrorMessage('');

    try {
      const result = await flushQueue();

      Alert.alert(
        'Sync finished',
        `Remaining queued items: ${result.pending}`
      );
    } catch (error: any) {
      console.log('SYNC ERROR', error?.message);

      Alert.alert(
        'Sync could not finish',
        'Check the backend connection and device storage. Remaining queued items have not been deliberately cleared.'
      );
    } finally {
      await loadItems();
      syncingRef.current = false;
      setSyncing(false);
    }
  }

  function itemTitle(item: QueueItem): string {
    switch (item.endpoint) {
      case '/traffic-stops':
        return 'Traffic Stop';
      case '/incidents':
        return 'Incident';
      case '/backup-requests':
        return 'Backup Request';
      default:
        return 'Queued Submission';
    }
  }

  function formatDate(value?: string): string {
    if (!value) return 'Not recorded';

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? 'Invalid recorded date'
      : date.toLocaleString();
  }

  async function checkBackupDelivery(item: QueueItem) {
    if (
      loadingRef.current ||
      checkingRef.current ||
      syncingRef.current ||
      resolvingRef.current ||
      reviewOpenRef.current
    ) {
      return;
    }

    if (
      item.endpoint !== '/backup-requests' ||
      !item.payload?.submissionId ||
      !item.ownerOfficerId
    ) {
      Alert.alert(
        'Manual review required',
        'This item has no usable submission reference or recorded owner. It cannot be checked automatically.'
      );
      return;
    }

    checkingRef.current = true;
    setCheckingItemId(item.id);

    try {
      const officer = await getStoredOfficer();

      if (!officer || officer.id !== item.ownerOfficerId) {
        Alert.alert(
          'Different officer',
          'Log in as the officer who created this request before checking delivery.'
        );
        return;
      }

      const response = await api.get(
        `/backup-requests/submissions/${encodeURIComponent(
          item.payload.submissionId
        )}`,
        { timeout: 10000 }
      );

      if (
        response.data?.recorded !== true ||
        !response.data?.backupRequest?.id
      ) {
        Alert.alert(
          'Unable to confirm',
          'The server returned an unexpected response. The queued item remains held.'
        );
        return;
      }

      const backupRequest = response.data.backupRequest;

      Alert.alert(
        'Recorded on server',
        `Current status: ${backupRequest.status || 'Unknown'}\n\n` +
          'The server recorded this request. This does not by itself confirm that a unit is responding. The local copy remains held.',
        [
          {
            text: 'Keep Held',
            style: 'cancel'
          },
          {
            text: 'View Status',
            onPress: () =>
              navigation.navigate('BackupStatus', {
                backupRequest
              })
          }
        ]
      );
    } catch (error: any) {
      console.log(
        'CHECK BACKUP DELIVERY ERROR',
        error?.message,
        error?.response?.status
      );

      const status = error?.response?.status;

      if (status === 404) {
        Alert.alert(
          'Not found at this check',
          'No recorded submission was found for this officer on this backend. This is not permission to resend automatically. The queued item remains held for review.'
        );
      } else if (status === 401) {
        Alert.alert(
          'Login required',
          'Log in again as the submitting officer. The queued item remains held.'
        );
      } else {
        Alert.alert(
          'Unable to check',
          'Delivery could not be confirmed. The queued item remains held. Use your established emergency communication method if assistance is needed.'
        );
      }
    } finally {
      checkingRef.current = false;
      setCheckingItemId(null);
    }
  }

  async function openLocalReview(item: QueueItem) {
    if (
      loadingRef.current ||
      syncingRef.current ||
      checkingRef.current ||
      resolvingRef.current ||
      reviewOpenRef.current
    ) {
      return;
    }

    if (
      item.endpoint !== '/backup-requests' ||
      !item.payload?.submissionId ||
      !item.ownerOfficerId
    ) {
      Alert.alert(
        'Manual review required',
        'Legacy requests without a submission reference and owner cannot use this action.'
      );
      return;
    }

    // Block other operations while ownership is checked.
    reviewOpenRef.current = true;

    try {
      const officer = await getStoredOfficer();

      if (!officer || officer.id !== item.ownerOfficerId) {
        reviewOpenRef.current = false;

        Alert.alert(
          'Different officer',
          'Only the officer who created this request can resolve it locally.'
        );
        return;
      }

      setReviewReason('');
      setReviewItem(item);
    } catch (error: any) {
      reviewOpenRef.current = false;

      console.log('OPEN BACKUP REVIEW ERROR', error?.message);

      Alert.alert(
        'Unable to open review',
        'Could not verify the current officer. The queued item remains held.'
      );
    }
  }

  function closeLocalReview() {
    if (resolvingRef.current || confirmingRef.current) return;

    reviewOpenRef.current = false;
    setReviewItem(null);
    setReviewReason('');
  }

  function confirmLocalReview() {
    if (
      !reviewItem ||
      resolvingRef.current ||
      confirmingRef.current
    ) {
      return;
    }

    const reason = reviewReason.trim();

    if (reason.length < 5 || reason.length > 1000) {
      Alert.alert(
        'Review reason required',
        'Enter a reason between 5 and 1000 characters explaining why assistance is no longer needed.'
      );
      return;
    }

    const itemId = reviewItem.id;
    confirmingRef.current = true;

    Alert.alert(
      'Resolve local queued item?',
      'This will save a local review record and remove this item from the active queue. It does NOT cancel any request already recorded by dispatch. If dispatch may have received it, contact dispatch through your established communication method.',
      [
        {
          text: 'Keep Held',
          style: 'cancel',
          onPress: () => {
            confirmingRef.current = false;
          }
        },
        {
          text: 'Resolve Locally',
          style: 'destructive',
          onPress: () => {
            confirmingRef.current = false;
            void finishLocalReview(itemId, reason);
          }
        }
      ],
      { cancelable: false }
    );
  }

  async function finishLocalReview(
    itemId: string,
    reason: string
  ) {
    if (
      resolvingRef.current ||
      checkingRef.current ||
      syncingRef.current
    ) {
      return;
    }

    resolvingRef.current = true;
    setResolving(true);

    try {
      // The service rechecks ownership, saves the review first,
      // then removes only this local queue item.
      await resolveBackupLocally(itemId, reason);

      reviewOpenRef.current = false;
      setReviewItem(null);
      setReviewReason('');

      await loadItems();

      Alert.alert(
        'Local review saved',
        'The item was removed from the active local queue. No server request was cancelled or changed.'
      );
    } catch (error: any) {
      console.log('RESOLVE BACKUP LOCALLY ERROR', error?.message);

      Alert.alert(
        'Could not complete local review',
        error?.message ||
          'The item may remain held. Refresh the queue before taking another action.'
      );
    } finally {
      resolvingRef.current = false;
      setResolving(false);
    }
  }

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.heading}>Sync Center</Text>

        <Text style={styles.summary}>
           My queued items: {loading ? 'Loading...' : items.length}
        </Text>

        <Button
          title={syncing ? 'Syncing...' : 'Run Sync'}
          onPress={handleSync}
          disabled={operationBusy || items.length === 0}
        />

        <View style={styles.spacer} />

        <Button
          title="Refresh Queue"
          onPress={loadItems}
          disabled={operationBusy}
        />
        <View style={styles.spacer} />

        <Button
          title="My Local Review History"
          onPress={() => navigation.navigate('LocalReviewHistory')}
          disabled={operationBusy}
        />

        {(loading || syncing || resolving) && (
          <ActivityIndicator
            size="small"
            style={styles.indicator}
          />
        )}

        {!!errorMessage && (
          <Text style={styles.errorText}>
            {errorMessage}
          </Text>
        )}

        {!loading && !errorMessage && items.length === 0 && (
          <Text style={styles.emptyText}>
            No queued submissions.
          </Text>
        )}

        {items.map((item, index) => {
          const isTrafficStop = item.endpoint === '/traffic-stops';
          const isBackup = item.endpoint === '/backup-requests';

          const hasBackupReference =
            isBackup &&
            Boolean(item.payload?.submissionId) &&
            Boolean(item.ownerOfficerId);

          const isLegacyTrafficStop =
            isTrafficStop &&
            (!item.payload?.submissionId || !item.ownerOfficerId);

          return (
            <View
              key={`${item.endpoint}:${item.id}:${index}`}
              style={styles.card}
            >
              <Text style={styles.cardTitle}>
                {itemTitle(item)}
              </Text>

              <Text style={styles.status}>
                {isBackup
                  ? 'Held for explicit review'
                  : isLegacyTrafficStop
                    ? 'Held for manual review'
                    : 'Pending submission or local cleanup'}
              </Text>

              {isTrafficStop && (
                <>
                  <Text style={styles.detail}>
                    Driver: {item.payload?.driverName || 'Not recorded'}
                  </Text>

                  <Text style={styles.detail}>
                    Vehicle: {item.payload?.vehiclePlate || 'Not recorded'}
                  </Text>

                  <Text style={styles.detail}>
                    Stop reason: {item.payload?.stopReason || 'Not recorded'}
                  </Text>

                  <Text style={styles.detail}>
                    Location: {item.payload?.locationText || 'Not recorded'}
                  </Text>

                  <Text style={styles.detail}>
                    Violation: {item.payload?.violationCode || 'Not recorded'}
                  </Text>
                </>
              )}

              {isBackup && (
                <>
                  <Text style={styles.detail}>
                    Severity: {item.payload?.severity || 'Not recorded'}
                  </Text>

                  <Text style={styles.detail}>
                    Original request time:{' '}
                    {formatDate(item.payload?.clientCreatedAt)}
                  </Text>
                </>
              )}

              <Text style={styles.label}>
                Latest sync information
              </Text>

              <Text style={styles.detail}>
                {item.lastError ||
                  (isBackup
                    ? 'Held for review. Use Check Delivery when available; general sync will not send this request.'
                    : 'No sync error recorded. Run Sync to check this item.')}
              </Text>

              {isBackup && (
                <>
                  <Text style={styles.warningText}>
                    Backup requests are held for review. Run Sync will
                    not send them.
                  </Text>

                  {hasBackupReference ? (
                    <View style={styles.checkButtonContainer}>
                      <Button
                        title={
                          checkingItemId === item.id
                            ? 'Checking...'
                            : 'Check Delivery'
                        }
                        onPress={() => checkBackupDelivery(item)}
                        disabled={operationBusy}
                      />

                      <View style={styles.spacer} />

                      <Button
                        title="Assistance No Longer Needed"
                        onPress={() => {
                          void openLocalReview(item);
                        }}
                        disabled={operationBusy}
                        color="#805500"
                      />
                    </View>
                  ) : (
                    <Text style={styles.warningText}>
                      Legacy backup request: manually compare it with
                      server records. Automatic delivery checking and
                      local resolution are unavailable.
                    </Text>
                  )}
                </>
              )}

              {isLegacyTrafficStop && (
                <Text style={styles.warningText}>
                  This submission has no duplicate-protection reference.
                  Compare its details with database records before
                  removing or resubmitting it.
                </Text>
              )}
            </View>
          );
        })}

        <Text style={styles.footer}>
          A remaining queue item is not proof that the server never
          saved it. A response may have been lost.
        </Text>
      </ScrollView>

      <Modal
        visible={reviewItem !== null}
        transparent
        animationType="fade"
        onRequestClose={closeLocalReview}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.cardTitle}>
                Review Held Backup Request
              </Text>

              <Text style={styles.detail}>
                Severity:{' '}
                {reviewItem?.payload?.severity || 'Not recorded'}
              </Text>

              <Text style={styles.detail}>
                Original request time:{' '}
                {formatDate(reviewItem?.payload?.clientCreatedAt)}
              </Text>

              <Text style={styles.warningText}>
                This resolves the local queued item only. It does not
                cancel a request already recorded by dispatch. Contact
                dispatch if delivery may have occurred.
              </Text>

              <TextInput
                style={styles.reviewInput}
                placeholder="Why is assistance no longer needed?"
                value={reviewReason}
                onChangeText={setReviewReason}
                multiline
                maxLength={1000}
                editable={!resolving}
              />

              <Button
                title={
                  resolving
                    ? 'Saving Review...'
                    : 'Review and Confirm'
                }
                onPress={confirmLocalReview}
                disabled={resolving}
              />

              <View style={styles.spacer} />

              <Button
                title="Keep Request Held"
                onPress={closeLocalReview}
                disabled={resolving}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1
  },
  container: {
    padding: 20,
    paddingBottom: 40
  },
  heading: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 16
  },
  summary: {
    fontSize: 16,
    marginBottom: 16
  },
  spacer: {
    height: 12
  },
  indicator: {
    marginVertical: 16
  },
  errorText: {
    color: '#B00020',
    marginTop: 16
  },
  emptyText: {
    color: '#555',
    marginTop: 20
  },
  card: {
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 10,
    padding: 14,
    marginTop: 16,
    backgroundColor: '#F8F9FA'
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6
  },
  status: {
    fontWeight: '600',
    color: '#805500',
    marginBottom: 10
  },
  label: {
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 4
  },
  detail: {
    marginBottom: 4
  },
  warningText: {
    color: '#805500',
    marginTop: 12
  },
  checkButtonContainer: {
    marginTop: 12
  },
  footer: {
    fontSize: 12,
    color: '#666',
    marginTop: 20
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)'
  },
  modalCard: {
    maxHeight: '85%',
    padding: 20,
    borderRadius: 12,
    backgroundColor: '#FFF'
  },
  reviewInput: {
    borderWidth: 1,
    borderColor: '#CCC',
    borderRadius: 8,
    padding: 12,
    minHeight: 90,
    marginVertical: 16,
    textAlignVertical: 'top'
  }
});