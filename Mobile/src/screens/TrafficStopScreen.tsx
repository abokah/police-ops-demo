// FORM_KEYBOARD_MVP_V1 - layout only; existing submission safeguards preserved.
import KeyboardForm from '../components/KeyboardForm';
import { Keyboard } from 'react-native';
// TRAFFIC_CITATION_SHOWCASE_V1 - explicit location, reviewed issue, original queue retained.
import * as Location from 'expo-location';
import * as Crypto from 'expo-crypto';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  Button,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import axios from 'axios';
import { appConfig } from '../config/appConfig';
import { useIsFocused } from '@react-navigation/native';
import {
  getCachedLookup,
  refreshLookup
} from '../services/lookupCache';
import { readSecureSession } from '../services/secureSessionStorage';
import {
  addToQueue,
  removeFromQueue
} from '../services/offlineQueue';

interface ViolationOption {
  code: string;
  label: string;
  default_fine_amount?: string | number;
  currency?: string;
}

type GpsFix = { latitude: number; longitude: number; capturedAt: number; owner: string; token: string };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function sameOfficer(id: string, token: string, base: string): Promise<boolean> {
  const s = await readSecureSession('officer');
  const p = s?.profile as { id?: string } | undefined;
  return s?.token === token && p?.id?.toLowerCase() === id && appConfig.apiBaseUrl.trim().replace(/\/+$/, '') === base;
}
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('INVALID_RECEIPT');
  return value as Record<string, unknown>;
}
function checkReceipt(value: unknown, officerId: string, personId: string | null, violation: string): string {
  const receipt = record(value), stop = record(receipt.stop), citation = record(receipt.citation);
  if (typeof stop.id !== 'string' || !UUID.test(stop.id) || stop.officer_id !== officerId || stop.driver_person_id !== personId
    || typeof citation.id !== 'string' || !UUID.test(citation.id) || citation.traffic_stop_id !== stop.id
    || typeof citation.citation_number !== 'string' || !/^CIT-[0-9a-f-]{36}$/i.test(citation.citation_number)
    || citation.issue_type !== 'CITATION' || citation.violation_code !== violation
    || typeof citation.currency !== 'string' || !citation.currency.trim()) throw new Error('INVALID_RECEIPT');
  return citation.citation_number;
}

export default function TrafficStopScreen({ navigation, route }: any) {
  const focused = useIsFocused();
  const focusRef = useRef(focused); focusRef.current = focused;
  const alive = useRef(true), captureRun = useRef(0), reviewing = useRef(false);
  const gpsRef = useRef<GpsFix | null>(null);
  const [gps, setGps] = useState<GpsFix | null>(null);
  const [capturing, setCapturing] = useState(false);
  function clearGps() { captureRun.current += 1; gpsRef.current = null; if (alive.current) setGps(null); }
  useEffect(() => { if (!focused) clearGps(); }, [focused]);
  useEffect(() => {
    alive.current = true;
    const sub = AppState.addEventListener('change', state => { if (state !== 'active') clearGps(); });
    return () => { alive.current = false; captureRun.current += 1; gpsRef.current = null; sub.remove(); };
  }, []);
  const [driverName, setDriverName] = useState('');
  const [driverPersonId, setDriverPersonId] = useState<string | null>(null);
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [stopReason, setStopReason] = useState('');
  const [violationCode, setViolationCode] = useState('');
  const [violationOptions, setViolationOptions] =
    useState<ViolationOption[]>([]);
  const [locationText, setLocationText] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingLookups, setLoadingLookups] = useState(false);
  const [violationInfo, setViolationInfo] = useState('');
  const [violationFetchedAt, setViolationFetchedAt] =
    useState<string | null>(null);

  const submittingRef = useRef(false);
  const refreshingLookupsRef = useRef(false);

  useEffect(() => {
    const selectedPerson = route?.params?.selectedPerson;

    if (selectedPerson) {
      setDriverName(
        `${selectedPerson.first_name || ''} ${
          selectedPerson.last_name || ''
        }`.trim()
      );

      setDriverPersonId(selectedPerson.id);
    }
  }, [route?.params?.selectedPerson]);

  useEffect(() => {
    void loadViolationOptions();
  }, []);

  function applyViolationOptions(
    items: ViolationOption[],
    fetchedAt: string
  ) {
    setViolationOptions(items);
    setViolationFetchedAt(fetchedAt);

    setViolationCode((current) =>
      items.some((item) => item.code === current)
        ? current
        : items[0]?.code || ''
    );
  }

  async function loadViolationOptions() {
    if (refreshingLookupsRef.current) return;

    refreshingLookupsRef.current = true;
    setLoadingLookups(true);

    try {
      const cached = await getCachedLookup('violation-codes');

      if (cached) {
        applyViolationOptions(cached.items, cached.fetchedAt);

        setViolationInfo(
          'Showing saved options; checking for updates.'
        );
      } else {
        setViolationInfo('Downloading violation codes...');
      }

      try {
        const fresh = await refreshLookup('violation-codes');

        applyViolationOptions(fresh.items, fresh.fetchedAt);

        if (fresh.items.length === 0) {
          setViolationInfo(
            'The backend returned no active violation codes.'
          );
        } else {
          setViolationInfo(
            fresh.persisted
              ? 'Options updated and saved for offline use.'
              : 'Options updated, but could not be saved on this device.'
          );
        }
      } catch (error: any) {
        const status = error?.response?.status;

        if (status === 401 || status === 403) {
          setViolationOptions([]);
          setViolationCode('');
          setViolationFetchedAt(null);

          setViolationInfo(
            'Log in with authorized access to load options.'
          );
        } else if (cached) {
          setViolationInfo(
            'Using saved options. Their availability and fines will be checked by the server when submitted.'
          );
        } else {
          setViolationOptions([]);
          setViolationCode('');
          setViolationFetchedAt(null);

          setViolationInfo(
            'No saved options available. Connect to the backend and tap Refresh Violation Codes.'
          );
        }

        console.log(
          'VIOLATION LOOKUP REFRESH ERROR',
          error?.message
        );
      }
    } catch (error: any) {
      console.log(
        'VIOLATION LOOKUP LOAD ERROR',
        error?.message
      );

      setViolationInfo(
        'Could not load violation options. Please try refreshing again.'
      );
    } finally {
      refreshingLookupsRef.current = false;
      setLoadingLookups(false);
    }
  }

  function clearForm() {
    setDriverName('');
    setDriverPersonId(null);
    setVehiclePlate('');
    setStopReason('');
    setLocationText(''); clearGps();

    navigation.setParams({ selectedPerson: undefined });
  }

  async function captureLocation() {
    if (submittingRef.current || reviewing.current || capturing) return;
    setCapturing(true); clearGps(); const run = captureRun.current;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const session = await readSecureSession('officer');
      const profile = session?.profile as { id?: string } | undefined;
      if (!session?.token || !profile?.id || !UUID.test(profile.id)) throw new Error('LOGIN_REQUIRED');
      const id = profile.id.toLowerCase(), base = appConfig.apiBaseUrl.trim().replace(/\/+$/, '');
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!alive.current || !focusRef.current || run !== captureRun.current) return;
      if (permission.status !== 'granted') { Alert.alert('GPS not captured', 'Use a written location instead. No coordinates will be invented.'); return; }
      const position = await Promise.race([Location.getCurrentPositionAsync({}), new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error('GPS_TIMEOUT')), 15000);
      })]);
      const matches = await sameOfficer(id, session.token, base);
      if (!matches || !alive.current || !focusRef.current || run !== captureRun.current || AppState.currentState !== 'active') return;
      const { latitude, longitude } = position.coords;
      if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180
        || !Number.isFinite(position.timestamp) || Math.abs(Date.now() - position.timestamp) > 300000) throw new Error('INVALID_GPS');
      const value: GpsFix = { latitude, longitude, capturedAt: position.timestamp, owner: id, token: session.token };
      gpsRef.current = value; setGps(value);
    } catch { if (alive.current && focusRef.current && run === captureRun.current) Alert.alert('GPS unavailable', 'Nothing was submitted. You may describe the location instead.'); }
    finally { if (timer) clearTimeout(timer); if (alive.current) setCapturing(false); }
  }
  async function reviewStop() {
    Keyboard.dismiss();
    if (submittingRef.current || reviewing.current || capturing || loadingLookups) return;
    const selected = violationOptions.find(option => option.code === violationCode);
    if (driverName.trim().length < 4 || vehiclePlate.trim().length < 7 || stopReason.trim().length < 3 || locationText.trim().length < 3 || !selected) {
      Alert.alert('Check the form', 'Enter a driver name (4+ characters), plate (7+), stop reason and location (3+), and choose a violation.'); return;
    }
    reviewing.current = true; setLoading(true); const run = captureRun.current;
    const finishReview = () => { reviewing.current = false; if (alive.current) setLoading(false); };
    try {
      const session = await readSecureSession('officer');
      const profile = session?.profile as { id?: string } | undefined;
      if (!alive.current || !focusRef.current || run !== captureRun.current || AppState.currentState !== 'active') { finishReview(); return; }
      if (!session?.token || !profile?.id || !UUID.test(profile.id)) throw new Error('LOGIN_REQUIRED');
      const owner = { id: profile.id.toLowerCase(), token: session.token, base: appConfig.apiBaseUrl.trim().replace(/\/+$/, '') };
      const fix = gpsRef.current;
      if (fix && (fix.owner !== owner.id || fix.token !== owner.token || Date.now() - fix.capturedAt > 300000)) {
        clearGps(); finishReview(); Alert.alert('Review location again', 'GPS expired or belongs to another session. Capture again or review without GPS.'); return;
      }
      const locationLabel = fix ? 'Device-reported coordinates: ' + fix.latitude.toFixed(6) + ', ' + fix.longitude.toFixed(6) : 'Written location only; GPS not supplied.';
      const fine = selected.default_fine_amount === undefined ? 'Configured fine unavailable' : String(selected.currency || '') + ' ' + String(selected.default_fine_amount);
      Alert.alert('Review citation', 'Driver: ' + driverName.trim() + '\nPlate: ' + vehiclePlate.trim() + '\nViolation: ' + selected.code + ' - ' + selected.label
        + '\nConfigured fine: ' + fine + '\nThe server determines the assessed fine; this is not legal validation.\n\nLocation: ' + locationText.trim() + '\n' + locationLabel
        + '\n\nIssuing saves a stop and citation. Use synthetic data for the showcase. Citizen access is granted separately; no payment or message is sent.',
        [{ text: 'Cancel', style: 'cancel', onPress: finishReview }, { text: 'Issue Citation Once', onPress: () => {
          finishReview();
          if (run !== captureRun.current || !focusRef.current || AppState.currentState !== 'active') { Alert.alert('Review again', 'Screen or location changed. Nothing was queued.'); return; }
          void submitStop(owner);
        } }], { cancelable: false });
    } catch { finishReview(); Alert.alert('Review unavailable', 'Check your officer session. Nothing was submitted.'); }
  }

  async function submitStop(reviewOwner: { id: string; token: string; base: string }) {
    if (submittingRef.current) return;

    if (driverName.trim().length < 4) {
      Alert.alert(
        'Invalid driver name',
        'Enter at least 4 characters.'
      );
      return;
    }

    if (vehiclePlate.trim().length < 7) {
      Alert.alert(
        'Invalid vehicle plate',
        'Enter at least 7 characters.'
      );
      return;
    }

    if (stopReason.trim().length < 3) {
      Alert.alert(
        'Missing stop reason',
        'Enter at least 3 characters.'
      );
      return;
    }

    if (!violationOptions.some((item) => item.code === violationCode)) {
      Alert.alert(
        'Select a violation',
        'Choose an available violation from the list.'
      );
      return;
    }

    if (locationText.trim().length < 3) {
      Alert.alert(
        'Missing location',
        'Enter at least 3 characters.'
      );
      return;
    }

    submittingRef.current = true;
    setLoading(true);

    // Freeze the form before asynchronous work starts.
    const form = {
      driverName: driverName.trim(),
      driverPersonId: driverPersonId || undefined,
      vehiclePlate: vehiclePlate.trim(),
      stopReason: stopReason.trim(),
      violationCode: violationCode.trim(),
      issueType: 'CITATION' as const,
      locationText: locationText.trim()
    };

    try {
      const session = await readSecureSession('officer');
    const profile = session?.profile as { id?: string } | undefined;
    const officer = profile?.id && UUID.test(profile.id) ? { id: profile.id.toLowerCase() } : null;
    const base = appConfig.apiBaseUrl.trim().replace(/\/+$/, '');

      if (!officer?.id || !session?.token || !base) {
        Alert.alert(
          'Login required',
          'Please log in again before submitting.'
        );
        return;
      }

      const originalFix = gpsRef.current;
    if (originalFix && (originalFix.owner !== officer.id || originalFix.token !== session.token
      || Date.now() - originalFix.capturedAt > 300000)) {
      clearGps(); Alert.alert('Location expired or session changed', 'Capture again or review the written-location option. Nothing has been queued.'); return;
    }
    const latitude = originalFix?.latitude ?? null;
    const longitude = originalFix?.longitude ?? null;
    if (!await sameOfficer(officer.id, session.token, base) || !focusRef.current || AppState.currentState !== 'active') {
      Alert.alert('Session changed', 'Nothing has been queued. Review again in the current officer session.'); return;
    }

    if (reviewOwner.id !== officer.id || reviewOwner.token !== session.token || reviewOwner.base !== base) {
      Alert.alert('Review again', 'Officer session or API changed since confirmation. Nothing has been queued.'); return;
    }
    const submissionId = Crypto.randomUUID();

      const payload = {
        ...form,
        submissionId,
        latitude,
        longitude
      };

      // Persist before sending so retries reuse this exact payload.
      await addToQueue({
        id: submissionId,
        endpoint: '/traffic-stops',
        method: 'POST',
        ownerOfficerId: officer.id,
        payload
      });

      // The queue now owns this submission.
      clearForm();

      let response;

      try {
        if (!await sameOfficer(officer.id, session.token, base) || !focusRef.current || AppState.currentState !== 'active') {
          Alert.alert('Queued for review', 'The original submission is retained. Session or screen changed; nothing was sent by this attempt. Do not create a replacement.'); return;
        }
        response = await axios.post(base + '/traffic-stops', payload, {
          timeout: 15000, headers: { Authorization: 'Bearer ' + session.token }
        });
      } catch (error: any) {
        const status = error?.response?.status;

        console.log('TRAFFIC STOP ERROR');

        if (
          status === 400 ||
          status === 403 ||
          status === 404 ||
          status === 409
        ) {
          Alert.alert(
            'Submission needs review',
            `${
              error.response.data?.message ||
              'The server rejected this submission.'
            }\n\nThe original submission is retained in the queue. Do not submit a replacement until it has been reviewed.`
          );
        } else if (status === 401) {
          Alert.alert(
            'Login required',
            'The submission is retained. Log in as the same officer and use Sync Center.'
          );
        } else {
          Alert.alert(
            'Saved for retry',
            'The submission is retained in the queue. Use Sync Center to retry it with the same submission ID.'
          );
        }

        return;
      }

          let confirmedCitation: string;
    try {
      if (!await sameOfficer(officer.id, session.token, base)) throw new Error('SESSION_CHANGED');
      const replay = String(response.headers['x-submission-replayed']);
      if (!((response.status === 201 && replay === 'false') || (response.status === 200 && replay === 'true'))) throw new Error('INVALID_RECEIPT');
      confirmedCitation = checkReceipt(response.data, officer.id, form.driverPersonId ?? null, form.violationCode);
    } catch {
      Alert.alert('Confirmation needs review', 'The original submission stays queued. Stop/citation references or session could not be confirmed. Check server records; do not create a replacement.'); return;
    }

    try {
      await removeFromQueue(submissionId, '/traffic-stops');
      } catch (error: any) {
        console.log('QUEUE CLEANUP ERROR');

        Alert.alert(
          'Saved on server',
          'The stop was saved, but local queue cleanup failed. Syncing it again will return the same result.'
        );

        return;
      }

      const citationNumber = confirmedCitation;

      Alert.alert(
        'Success',
        citationNumber
          ? `Traffic stop saved.\nCitation: ${citationNumber}`
          : 'Traffic stop and citation saved.'
      );
    } catch (error: any) {
      console.log('TRAFFIC STOP PREPARATION ERROR');

      Alert.alert(
        'Could not prepare submission',
        'Check location access and device storage. Your form details remain available unless the submission was already transferred to the queue.'
      );
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  }

  return (
    <KeyboardForm>
<ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
    >
      <Text style={styles.heading}>Traffic Stop</Text>
      <Text style={styles.helperText}>Showcase: synthetic drivers and vehicles only. A citation is a saved record, not a real payment or legal verification. Review before issuing.</Text>

      <Button
        title="Lookup / Create Person"
        onPress={() =>
          navigation.navigate('PersonLookup', {
            returnTo: 'TrafficStop'
          })
        }
        disabled={loading || capturing}
      />

      <TextInput
        style={styles.input}
        placeholder="Driver Name"
        value={driverName}
        onChangeText={(value) => {
          setDriverName(value);
          setDriverPersonId(null);
        }}
        editable={!loading && !capturing}
      />

      <Text style={styles.helperText}>
        {driverPersonId
          ? 'Driver linked to an existing person record'
          : 'No person linked yet'}
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Vehicle Plate"
        value={vehiclePlate}
        onChangeText={setVehiclePlate}
        autoCapitalize="characters"
        editable={!loading && !capturing}
      />

      <TextInput
        style={styles.input}
        placeholder="Stop Reason"
        value={stopReason}
        onChangeText={setStopReason}
        editable={!loading && !capturing}
      />

      <Text style={styles.label}>Violation Code</Text>

      <View style={styles.pickerWrapper}>
        <Picker
          selectedValue={violationCode}
          onValueChange={(value) =>
            setViolationCode(String(value))
          }
          enabled={!loading && !capturing && violationOptions.length > 0}
        >
          {violationOptions.length === 0 ? (
            <Picker.Item
              label={
                loadingLookups
                  ? 'Loading violations...'
                  : 'No violations loaded'
              }
              value=""
            />
          ) : (
            violationOptions.map((item) => (
              <Picker.Item
                key={item.code}
                label={`${item.code} - ${item.label}`}
                value={item.code}
              />
            ))
          )}
        </Picker>
      </View>

      <Text style={styles.helperText}>
        {violationInfo}
      </Text>

      {violationFetchedAt && (
        <Text style={styles.helperText}>
          Last downloaded:{' '}
          {new Date(violationFetchedAt).toLocaleString()}
        </Text>
      )}

      <Button
        title={
          loadingLookups
            ? 'Refreshing...'
            : 'Refresh Violation Codes'
        }
        onPress={loadViolationOptions}
        disabled={loading || loadingLookups}
      />

      <View style={styles.pickerWrapper}>
        <Text style={styles.label}>Stop location</Text>
        <Button title={capturing ? 'Capturing...' : 'Use Current Location'} disabled={loading || capturing} onPress={() => { void captureLocation(); }} />
        <Text style={styles.helperText}>{gps ? 'Device-reported: ' + gps.latitude.toFixed(6) + ', ' + gps.longitude.toFixed(6) : 'No GPS supplied. Describe a place below; no 0/0 substitute is sent.'}</Text>
        {gps && <Button title="Remove Captured Location" disabled={loading || capturing} onPress={clearGps} />}
      </View>
      <TextInput style={styles.input} placeholder="Location"
        value={locationText}
        onChangeText={setLocationText}
        editable={!loading && !capturing}
      />

      <Button
        title={loading ? 'Please wait...' : 'Review Citation'}
        onPress={() => { void reviewStop(); }}
        disabled={loading || capturing || violationOptions.length === 0}
      />
    </ScrollView>
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 40
  },
  heading: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 16
  },
  helperText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
    marginTop: 4
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 10,
    marginBottom: 8,
    color: '#555'
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#fff',
    marginBottom: 12
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    marginTop: 12
  }
});