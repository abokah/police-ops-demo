import React, { useEffect, useRef, useState } from 'react';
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

type IncidentStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'CLOSED';

interface IncidentRecord {
  id: string;
  title: string;
  status: string;
  incident_type: string;
  description: string;
  location_text: string;
  row_version: number;
}

export default function IncidentReviewScreen() {
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  const [reopenIncident, setReopenIncident] =
    useState<IncidentRecord | null>(null);
  const [reopenReason, setReopenReason] = useState('');

  const updatingRef = useRef(false);
  const loadingRef = useRef(false);
  const confirmingRef = useRef(false);
  const mountedRef = useRef(true);

  const busy = loading || updatingId !== null;

  useEffect(() => {
    mountedRef.current = true;
    void loadIncidents();

    return () => {
      mountedRef.current = false;
    };
  }, []);

  async function loadIncidents() {
    if (loadingRef.current) return;

    loadingRef.current = true;

    if (mountedRef.current) {
      setLoading(true);
      setErrorMessage('');
    }

    try {
      const response = await api.get('/admin/incidents', {
        timeout: 15000
      });

      if (!Array.isArray(response.data)) {
        throw new Error('Invalid incident list response.');
      }

      if (mountedRef.current) {
        setIncidents(response.data);
      }
    } catch (error: any) {
      console.log(
        'INCIDENT REVIEW ERROR',
        error?.message,
        error?.response?.status
      );

      if (mountedRef.current) {
        setErrorMessage(
          error?.response?.data?.message ||
            'Could not load incidents. Check your admin session and connection.'
        );
      }
    } finally {
      loadingRef.current = false;

      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }

  function validVersion(incident: IncidentRecord): boolean {
    return (
      Number.isInteger(incident.row_version) &&
      incident.row_version > 0
    );
  }

  async function sendStatusUpdate(
    incident: IncidentRecord,
    status: IncidentStatus,
    reviewNotes?: string,
    rejectionReason?: string,
    reasonForReopening?: string
  ) {
    if (updatingRef.current || loadingRef.current) return;

    if (!validVersion(incident)) {
      Alert.alert(
        'Refresh required',
        'Reload the incident list before reviewing this record.'
      );
      return;
    }

    updatingRef.current = true;
    setUpdatingId(incident.id);
    setErrorMessage('');

    try {
      await api.patch(`/incidents/${incident.id}`, {
        expectedVersion: incident.row_version,
        status,
        reviewNotes,
        rejectionReason,
        reopenReason: reasonForReopening
      });

      if (!mountedRef.current) return;

      if (reasonForReopening) {
        setReopenIncident(null);
        setReopenReason('');
      }

      await loadIncidents();

      if (mountedRef.current) {
        Alert.alert(
          'Updated',
          reasonForReopening
            ? 'Incident reopened to UNDER_REVIEW. The reopening reason was recorded.'
            : `Incident marked as ${status}.`
        );
      }
    } catch (error: any) {
      console.log(
        'INCIDENT UPDATE ERROR',
        error?.message,
        error?.response?.status
      );

      if (!mountedRef.current) return;

      const responseStatus = error?.response?.status;
      const serverMessage = error?.response?.data?.message;

      if (responseStatus === 409) {
        Alert.alert(
          'Update blocked',
          serverMessage ||
            'The record changed or is locked. Refresh and review it before trying again.'
        );

        // Refresh the list, but do not automatically retry.
        // An open reopening modal retains its original version.
        await loadIncidents();
      } else if (responseStatus === 400) {
        Alert.alert(
          'Check review information',
          serverMessage || 'Check the submitted review fields.'
        );
      } else if (responseStatus === 401) {
        Alert.alert(
          'Login required',
          'Your officer session was rejected. Log in again.'
        );
      } else if (responseStatus === 403) {
        Alert.alert(
          'Admin access required',
          'Only an authorized admin can review or reopen incidents.'
        );
      } else {
        Alert.alert(
          'Update not confirmed',
          serverMessage ||
            'No successful update was confirmed. Refresh and check the current status before retrying.'
        );
      }
    } finally {
      updatingRef.current = false;

      if (mountedRef.current) {
        setUpdatingId(null);
      }
    }
  }

  function openReopenModal(incident: IncidentRecord) {
    if (updatingRef.current || loadingRef.current) return;

    if (
      incident.status !== 'APPROVED' &&
      incident.status !== 'CLOSED'
    ) {
      Alert.alert(
        'Not locked',
        'This reopening action is for approved or closed incidents.'
      );
      return;
    }

    if (!validVersion(incident)) {
      Alert.alert(
        'Refresh required',
        'Reload the incident list before reopening.'
      );
      return;
    }

    // Preserve the version being reviewed.
    setReopenIncident({ ...incident });
    setReopenReason('');
  }

  function closeReopenModal() {
    if (updatingRef.current || confirmingRef.current) return;

    setReopenIncident(null);
    setReopenReason('');
  }

  function confirmReopening() {
    if (
      !reopenIncident ||
      updatingRef.current ||
      confirmingRef.current
    ) {
      return;
    }

    const reason = reopenReason.trim();

    if (reason.length < 5 || reason.length > 2000) {
      Alert.alert(
        'Reason required',
        'Enter a reopening reason between 5 and 2000 characters.'
      );
      return;
    }

    const incident = { ...reopenIncident };
    confirmingRef.current = true;

    Alert.alert(
      'Reopen this incident?',
      'This will change the status to UNDER_REVIEW and record your reason. The coordinated editing routes must enforce which officers may edit the reopened record.',
      [
        {
          text: 'Keep Locked',
          style: 'cancel',
          onPress: () => {
            confirmingRef.current = false;
          }
        },
        {
          text: 'Reopen Incident',
          onPress: () => {
            confirmingRef.current = false;

            void sendStatusUpdate(
              incident,
              'UNDER_REVIEW',
              undefined,
              undefined,
              reason
            );
          }
        }
      ],
      { cancelable: false }
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.heading}>Incident Review</Text>

        <Text style={styles.notice}>
          Approved and closed incidents require explicit reopening
          before further review changes. An approved incident may
          still be closed by an admin.
        </Text>

        <Button
          title={loading ? 'Loading...' : 'Refresh'}
          onPress={loadIncidents}
          disabled={busy || reopenIncident !== null}
        />

        {busy && (
          <ActivityIndicator style={styles.indicator} />
        )}

        {!!errorMessage && (
          <Text style={styles.errorText}>{errorMessage}</Text>
        )}

        {!loading && !errorMessage && incidents.length === 0 && (
          <Text style={styles.empty}>No incidents found.</Text>
        )}

        {incidents.map((incident) => {
          const locked =
            incident.status === 'APPROVED' ||
            incident.status === 'CLOSED';

          const actionDisabled =
            busy ||
            reopenIncident !== null ||
            !validVersion(incident);

          return (
            <View key={incident.id} style={styles.card}>
              <Text style={styles.title}>{incident.title}</Text>

              <Text>Status: {incident.status}</Text>
              <Text>Type: {incident.incident_type}</Text>
              <Text>Description: {incident.description}</Text>
              <Text>Location: {incident.location_text}</Text>
              <Text>Version: {incident.row_version}</Text>

              {!validVersion(incident) && (
                <Text style={styles.errorText}>
                  Missing record version. Apply migration 008 and
                  refresh before reviewing.
                </Text>
              )}

              {locked ? (
                <>
                  <Text style={styles.lockNotice}>
                    Locked. Ordinary review changes are unavailable.
                  </Text>

                  <View style={styles.buttonSpacer} />

                  <Button
                    title="Reopen Incident"
                    onPress={() => openReopenModal(incident)}
                    disabled={actionDisabled}
                    color="#805500"
                  />

                  {incident.status === 'APPROVED' && (
                    <>
                      <View style={styles.buttonSpacer} />

                      <Button
                        title="Close Approved Incident"
                        onPress={() =>
                          sendStatusUpdate(
                            incident,
                            'CLOSED',
                            'Approved incident workflow completed and closed.'
                          )
                        }
                        disabled={actionDisabled}
                        color="green"
                      />
                    </>
                  )}
                </>
              ) : (
                <>
                  <View style={styles.buttonSpacer} />

                  <Button
                    title="Mark Under Review"
                    onPress={() =>
                      sendStatusUpdate(
                        incident,
                        'UNDER_REVIEW',
                        'Incident is under review by admin.'
                      )
                    }
                    disabled={
                      actionDisabled ||
                      incident.status === 'UNDER_REVIEW'
                    }
                  />

                  <View style={styles.buttonSpacer} />

                  <Button
                    title="Approve Incident"
                    onPress={() =>
                      sendStatusUpdate(
                        incident,
                        'APPROVED',
                        'Incident reviewed and approved.'
                      )
                    }
                    disabled={actionDisabled}
                  />

                  <View style={styles.buttonSpacer} />

                  <Button
                    title="Reject Incident"
                    onPress={() =>
                      sendStatusUpdate(
                        incident,
                        'REJECTED',
                        'Incident rejected during admin review.',
                        'Missing or insufficient information in the report.'
                      )
                    }
                    disabled={
                      actionDisabled ||
                      incident.status === 'REJECTED'
                    }
                    color="orange"
                  />

                  <View style={styles.buttonSpacer} />

                  <Button
                    title="Close Incident"
                    onPress={() =>
                      sendStatusUpdate(
                        incident,
                        'CLOSED',
                        'Incident workflow completed and closed.'
                      )
                    }
                    disabled={actionDisabled}
                    color="green"
                  />
                </>
              )}
            </View>
          );
        })}

        <Text style={styles.notice}>
          Review notes and rejection reasons above retain the
          prototype’s preset text. A case-specific review editor is
          separate work.
        </Text>
      </ScrollView>

      <Modal
        visible={reopenIncident !== null}
        transparent
        animationType="fade"
        onRequestClose={closeReopenModal}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.title}>Reopen Incident</Text>

              <Text>{reopenIncident?.title}</Text>
              <Text>
                Current displayed status: {reopenIncident?.status}
              </Text>
              <Text>
                Reviewed version: {reopenIncident?.row_version}
              </Text>

              <Text style={styles.notice}>
                Enter the actual reason for reopening. No generic
                reason will be supplied automatically.
              </Text>

              <TextInput
                style={styles.reasonInput}
                placeholder="Reason for reopening"
                value={reopenReason}
                onChangeText={setReopenReason}
                multiline
                maxLength={2000}
                editable={!busy}
              />

              <Button
                title={
                  updatingId === reopenIncident?.id
                    ? 'Reopening...'
                    : 'Review and Confirm Reopening'
                }
                onPress={confirmReopening}
                disabled={busy}
              />

              <View style={styles.buttonSpacer} />

              <Button
                title="Cancel / Keep Locked"
                onPress={closeReopenModal}
                disabled={updatingId !== null}
              />

              <Text style={styles.helper}>
                If a version conflict occurs, cancel this modal,
                refresh the list, and reopen the current record for
                review. The app will not automatically retry.
              </Text>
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
  notice: {
    color: '#805500',
    marginVertical: 16
  },
  indicator: {
    marginVertical: 16
  },
  errorText: {
    color: '#B00020',
    marginTop: 12
  },
  empty: {
    marginTop: 16,
    color: '#666'
  },
  card: {
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 10,
    padding: 12,
    marginTop: 16,
    backgroundColor: '#F8F9FA'
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 10
  },
  lockNotice: {
    color: '#805500',
    fontWeight: '600',
    marginTop: 12
  },
  buttonSpacer: {
    height: 12
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)'
  },
  modalCard: {
    maxHeight: '85%',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 20
  },
  reasonInput: {
    borderWidth: 1,
    borderColor: '#CCC',
    borderRadius: 8,
    padding: 12,
    minHeight: 100,
    marginBottom: 16,
    textAlignVertical: 'top'
  },
  helper: {
    fontSize: 12,
    color: '#666',
    marginTop: 16
  }
});
