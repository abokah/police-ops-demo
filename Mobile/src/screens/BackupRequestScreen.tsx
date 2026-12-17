import SyntheticBackupTestPanel from '../components/SyntheticBackupTestPanel';
import * as Location from 'expo-location';
import * as Crypto from 'expo-crypto';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Button,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import api from '../services/api';
import {
  addToQueue,
  removeFromQueue
} from '../services/offlineQueue';
import { getStoredOfficer } from '../services/sessionService';
import {
  getCachedLookup,
  refreshLookup
} from '../services/lookupCache';

interface SeverityOption {
  code: string;
  label: string;
}

export default function BackupRequestScreen({ navigation }: any) {
  const [notes, setNotes] = useState('');
  const [severity, setSeverity] = useState<string>('HIGH');
  const [severityOptions, setSeverityOptions] =
    useState<SeverityOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingSeverities, setLoadingSeverities] = useState(false);
  const [severityInfo, setSeverityInfo] = useState('');
  const [severityFetchedAt, setSeverityFetchedAt] =
    useState<string | null>(null);
  const [deliveryWarning, setDeliveryWarning] = useState('');

  const submittingRef = useRef(false);
  const refreshingRef = useRef(false);

  useEffect(() => {
    void loadSeverityOptions();
  }, []);

  function applySeverityOptions(
    items: SeverityOption[],
    fetchedAt: string
  ) {
    setSeverityOptions(items);
    setSeverityFetchedAt(fetchedAt);

    setSeverity((current) => {
      if (items.some((item) => item.code === current)) {
        return current;
      }

      if (items.some((item) => item.code === 'HIGH')) {
        return 'HIGH';
      }

      return items[0]?.code || '';
    });
  }

  async function loadSeverityOptions() {
    if (refreshingRef.current) return;

    refreshingRef.current = true;
    setLoadingSeverities(true);

    try {
      const cached = await getCachedLookup('backup-severities');

      if (cached) {
        applySeverityOptions(cached.items, cached.fetchedAt);

        setSeverityInfo(
          'Showing saved severities; checking for updates.'
        );
      } else {
        setSeverityInfo('Downloading severity options...');
      }

      try {
        const fresh = await refreshLookup('backup-severities');

        applySeverityOptions(fresh.items, fresh.fetchedAt);

        if (fresh.items.length === 0) {
          setSeverityInfo(
            'The backend returned no active severity options.'
          );
        } else {
          setSeverityInfo(
            fresh.persisted
              ? 'Severity options updated and saved for offline use.'
              : 'Options updated, but could not be saved on this device.'
          );
        }
      } catch (error: any) {
        const status = error?.response?.status;

        if (status === 401 || status === 403) {
          setSeverityOptions([]);
          setSeverity('');
          setSeverityFetchedAt(null);

          setSeverityInfo(
            'Log in with authorized access to load severity options.'
          );
        } else if (cached) {
          setSeverityInfo(
            'Using saved severity options. They may be out of date.'
          );
        } else {
          setSeverityOptions([]);
          setSeverity('');
          setSeverityFetchedAt(null);

          setSeverityInfo(
            'No saved severities available. Connect to the backend and tap Refresh Severities.'
          );
        }

        console.log(
          'BACKUP SEVERITY REFRESH ERROR',
          error?.message
        );
      }
    } catch (error: any) {
      console.log(
        'BACKUP SEVERITY LOAD ERROR',
        error?.message
      );

      setSeverityInfo(
        'Could not load severity options. Please try refreshing.'
      );
    } finally {
      refreshingRef.current = false;
      setLoadingSeverities(false);
    }
  }

 async function requestBackup() {
  if (submittingRef.current) return;

  if (!severityOptions.some((item) => item.code === severity)) {
    Alert.alert(
      'Severity unavailable',
      'Select an available severity. If assistance is urgent, use your established emergency communication method.'
    );
    return;
  }

  submittingRef.current = true;
  setLoading(true);
  setDeliveryWarning('');

  const selectedSeverity = severity;
  const enteredNotes = notes.trim();

  // Record when the officer initiated this request,
  // not when the server eventually receives it.
  const clientCreatedAt = new Date().toISOString();

  let savedLocally = false;

  try {
    const officer = await getStoredOfficer();

    if (!officer?.id) {
      const message =
        'Please log in again. No request has been sent or queued. Use your established emergency communication method if assistance is needed.';

      setDeliveryWarning(message);
      Alert.alert('Login required', message);
      return;
    }

    const permission =
      await Location.requestForegroundPermissionsAsync();

    if (permission.status !== 'granted') {
      const message =
        'Location permission was not granted. No request has been sent or queued. Use your established emergency communication method.';

      setDeliveryWarning(message);
      Alert.alert('Not sent', message);
      return;
    }

    const position = await Location.getCurrentPositionAsync({});
    const latitude = position.coords.latitude;
    const longitude = position.coords.longitude;

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      const message =
        'A valid GPS position could not be obtained. No request has been sent or queued. Use your established emergency communication method.';

      setDeliveryWarning(message);
      Alert.alert('Not sent', message);
      return;
    }

    const submissionId = Crypto.randomUUID();

    const payload = {
      submissionId,
      clientCreatedAt,
      severity: selectedSeverity,
      notes: enteredNotes,
      latitude,
      longitude
    };

    // Persist the original payload before attempting delivery.
    // General sync must hold this endpoint for explicit review.
    await addToQueue({
      id: submissionId,
      endpoint: '/backup-requests',
      method: 'POST',
      ownerOfficerId: officer.id,
      payload,
      lastError:
        'Backup request awaiting delivery confirmation. Hold for review if no successful response is received.'
    });

    savedLocally = true;
    setNotes('');

    let response;

    try {
      response = await api.post('/backup-requests', payload, {
        timeout: 10000
      });
    } catch (error: any) {
      const status = error?.response?.status;

      console.log(
        'BACKUP ERROR',
        error?.message,
        error?.response?.data
      );

      const reason = error?.response
        ? error.response.data?.message ||
          `The server returned HTTP ${status}.`
        : 'No server response was received.';

      const message =
        `${reason}\n\n` +
        'The original request is saved locally and held for review. ' +
        'Delivery is not confirmed. General Run Sync will not send it. ' +
        'Use your established emergency communication method now. ' +
        'Do not repeatedly submit the same request.';

      setDeliveryWarning(message);
      Alert.alert('Delivery not confirmed', message);
      return;
    }

    // A valid response must identify the recorded request.
    if (!response.data?.id) {
      const message =
        'The server response did not identify a backup request. ' +
        'The local copy is retained for review. Delivery is not confirmed. ' +
        'Use your established emergency communication method.';

      setDeliveryWarning(message);
      Alert.alert('Delivery not confirmed', message);
      return;
    }

    let localCleanupSucceeded = true;

    try {
      await removeFromQueue(submissionId, '/backup-requests');
    } catch (error: any) {
      localCleanupSucceeded = false;

      console.log(
        'BACKUP QUEUE CLEANUP ERROR',
        error?.message
      );
    }

    navigation.navigate('BackupStatus', {
      backupRequest: response.data
    });

    Alert.alert(
      'Request recorded',
      localCleanupSucceeded
        ? 'The server recorded the backup request. Check Backup Status for acknowledgment and assignment. This does not confirm that a unit is responding.'
        : 'The server recorded the backup request, but local queue cleanup failed. The local copy remains held for review. Check Backup Status for acknowledgment; do not create a replacement request.'
    );
  } catch (error: any) {
    console.log(
      'BACKUP PREPARATION ERROR',
      error?.message
    );

    const message = savedLocally
      ? 'The request is saved locally, but this operation did not finish. It remains held for review. Use your established emergency communication method if assistance is needed.'
      : 'The request could not be prepared or saved locally. No delivery attempt was made. Check location access and device storage, and use your established emergency communication method.';

    setDeliveryWarning(message);
    Alert.alert('Request needs attention', message);
  } finally {
    submittingRef.current = false;
    setLoading(false);
  }
}
  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.heading}>Emergency Backup</Text>
      <SyntheticBackupTestPanel />

      <Text style={styles.safetyText}>
        If delivery is not confirmed, use your established emergency
        communication method. A queued request is not dispatch acknowledgment.
      </Text>

      <Text style={styles.label}>Severity</Text>

      <View style={styles.pickerWrapper}>
        <Picker
          selectedValue={severity}
          onValueChange={(value) => setSeverity(String(value))}
          enabled={!loading && severityOptions.length > 0}
        >
          {severityOptions.length === 0 ? (
            <Picker.Item
              label={
                loadingSeverities
                  ? 'Loading severities...'
                  : 'No severities loaded'
              }
              value=""
            />
          ) : (
            severityOptions.map((item) => (
              <Picker.Item
                key={item.code}
                label={item.label}
                value={item.code}
              />
            ))
          )}
        </Picker>
      </View>

      <Text style={styles.helperText}>{severityInfo}</Text>

      {severityFetchedAt && (
        <Text style={styles.helperText}>
          Last downloaded:{' '}
          {new Date(severityFetchedAt).toLocaleString()}
        </Text>
      )}

      <Button
        title={
          loadingSeverities
            ? 'Refreshing...'
            : 'Refresh Severities'
        }
        onPress={loadSeverityOptions}
        disabled={loading || loadingSeverities}
      />

      <TextInput
        style={styles.input}
        placeholder="Notes (optional)"
        value={notes}
        onChangeText={setNotes}
        multiline
        editable={!loading}
      />

      <Button
        title={loading ? 'Sending...' : 'Request Backup'}
        onPress={requestBackup}
        color="red"
        disabled={loading || severityOptions.length === 0}
      />

      {!!deliveryWarning && (
        <View style={styles.warningBox}>
          <Text style={styles.warningText}>
            {deliveryWarning}
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
    paddingBottom: 40
  },
  heading: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 16
  },
  safetyText: {
    fontSize: 13,
    color: '#805500',
    marginBottom: 20
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: '#CCC',
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#FFF',
    marginBottom: 12
  },
  helperText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 10
  },
  input: {
    borderWidth: 1,
    borderColor: '#CCC',
    borderRadius: 8,
    padding: 12,
    marginTop: 16,
    marginBottom: 16,
    minHeight: 80,
    textAlignVertical: 'top'
  },
  warningBox: {
    backgroundColor: '#FFF3CD',
    borderRadius: 8,
    padding: 12,
    marginTop: 20
  },
  warningText: {
    color: '#664D03',
    fontSize: 14
  }
});