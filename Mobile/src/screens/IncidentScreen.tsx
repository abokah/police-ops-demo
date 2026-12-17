// FORM_KEYBOARD_MVP_V1 - layout only; existing submission safeguards preserved.
import KeyboardForm from '../components/KeyboardForm';
import { Keyboard } from 'react-native';
// Replace Mobile/src/screens/IncidentScreen.tsx completely.
// Requires /incidents to be HELD (not posted) by offlineQueue.runSync.
// This file does NOT implement backend incident duplicate protection.
import * as Location from 'expo-location';
import * as Crypto from 'expo-crypto';
import axios from 'axios';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Button, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { appConfig } from '../config/appConfig';
import { readSecureSession } from '../services/secureSessionStorage';
import {
  addToQueue,
  removeFromQueue
} from '../services/offlineQueue';

// INCIDENT_TYPE_SELECTOR_MVP_V1
const INCIDENT_TYPES = ['GENERAL', 'ACCIDENT'] as const;
type IncidentType = typeof INCIDENT_TYPES[number];
const ROLES = ['REPORTER', 'WITNESS', 'VICTIM', 'SUSPECT', 'DRIVER', 'OTHER'] as const;
type Role = typeof ROLES[number];
interface Person {
  id: string; first_name?: string; last_name?: string;
  national_id_number?: string; driver_license_number?: string; role: Role;
}
export default function IncidentScreen({ navigation, route }: any) {
  const [incidentType, setIncidentType] = useState<IncidentType>('GENERAL');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [locationText, setLocationText] = useState('');
  const [loading, setLoading] = useState(false);
  const [nextPersonRole, setNextPersonRole] = useState<Role>('REPORTER');
  const [linkedPeople, setLinkedPeople] = useState<Person[]>([]);
  const [notice, setNotice] = useState('');
  const submittingRef = useRef(false);

  useEffect(() => {
    const person = route?.params?.selectedPerson;
    if (!person?.id || typeof person.id !== 'string') return;
    setLinkedPeople(previous => previous.some(p => p.id === person.id) ? previous :
      [...previous, { ...person, role: nextPersonRole }]);
    navigation.setParams({ selectedPerson: undefined });
  }, [route?.params?.selectedPerson, nextPersonRole, navigation]);

  function changeRole(id: string, value: string) {
    if (submittingRef.current || !ROLES.some(role => role === value)) return;
    setLinkedPeople(previous => previous.map(p => p.id === id ? { ...p, role: value as Role } : p));
  }
  function clearForm() {
    setIncidentType('GENERAL');
    setTitle(''); setDescription(''); setLocationText('');
    setLinkedPeople([]); setNextPersonRole('REPORTER');
    navigation.setParams({ selectedPerson: undefined });
  }
  async function submitIncident() {
    Keyboard.dismiss();
  if (submittingRef.current) return;

  if (
    title.trim().length < 3 ||
    title.trim().length > 200 ||
    description.trim().length < 5 ||
    description.trim().length > 20000 ||
    locationText.trim().length < 3 ||
    locationText.trim().length > 500
  ) {
    Alert.alert(
      'Check form',
      'Title: 3–200 characters. Description: 5–20,000. Location: 3–500.'
    );
    return;
  }

  if (
    linkedPeople.length > 100 ||
    linkedPeople.some(
      (person) => !person.id || !ROLES.includes(person.role)
    )
  ) {
    Alert.alert(
      'Check linked people',
      'Check each person and role. At most 100 links are allowed.'
    );
    return;
  }

  submittingRef.current = true;
  setLoading(true);
  setNotice('');

  const form = {
    title: title.trim(),
    description: description.trim(),
    locationText: locationText.trim(),
    incidentType,
    occurredAt: new Date().toISOString(),
    parties: linkedPeople.map((person) => ({
      personId: person.id,
      role: person.role
    }))
  };

  try {
    const session = await readSecureSession('officer');
    const officer = session?.profile as any;

    if (!session || typeof officer?.id !== 'string') {
      Alert.alert('Login required', 'Sign in as an officer.');
      return;
    }

    const permission =
      await Location.requestForegroundPermissionsAsync();

    if (permission.status !== 'granted') {
      Alert.alert(
        'Location required',
        'Allow location access. Nothing has been sent or queued.'
      );
      return;
    }

    const position = await Location.getCurrentPositionAsync({});
    const { latitude, longitude } = position.coords;

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      Alert.alert(
        'Location unavailable',
        'No valid GPS position. Nothing has been sent or queued.'
      );
      return;
    }

    const current = await readSecureSession('officer');

    if (!current || current.token !== session.token) {
      Alert.alert(
        'Session changed',
        'Review your session before submitting again.'
      );
      return;
    }

    const submissionId = Crypto.randomUUID();

    const payload = {
      ...form,
      submissionId,
      latitude,
      longitude
    };

    // Persist the original ID and payload before sending.
    await addToQueue({
      id: submissionId,
      endpoint: '/incidents',
      method: 'POST',
      ownerOfficerId: officer.id,
      payload
    });

    clearForm();

    let response;

    try {
      response = await axios.post(
        `${appConfig.apiBaseUrl.replace(/\/$/, '')}/incidents`,
        payload,
        {
          timeout: 15000,
          headers: {
            Authorization: `Bearer ${session.token}`
          }
        }
      );
    } catch (error: any) {
      const status = error?.response?.status;

      console.log('INCIDENT ERROR', error?.message, status);

      if (
        status === 400 ||
        status === 403 ||
        status === 404 ||
        status === 409
      ) {
        setNotice('Submission retained in your queue for review.');

        Alert.alert(
          'Submission needs review',
          error.response.data?.message ||
            'The server rejected this submission. Do not create a replacement until the queued item has been reviewed.'
        );
      } else if (status === 401) {
        setNotice(
          'Submission retained. Log in again before syncing.'
        );

        Alert.alert(
          'Login required',
          'Log in as the submitting officer, then use Sync Center.'
        );
      } else {
        setNotice(
          'Saved for retry. Sync Center will reuse the original submission reference.'
        );

        Alert.alert(
          'Saved for retry',
          'Delivery was not confirmed. Use Sync Center; do not submit the same incident again as a new form.'
        );
      }

      return;
    }

    if (!response.data?.id) {
      setNotice(
        'Unexpected response. The queued submission is retained.'
      );

      Alert.alert(
        'Incident not confirmed',
        'No incident reference was returned. Check server records before taking further action.'
      );
      return;
    }

    try {
      await removeFromQueue(submissionId, '/incidents');
    } catch {
      setNotice(
        'Recorded on server; local queue cleanup needs attention.'
      );

      Alert.alert(
        'Saved on server',
        'The incident was recorded, but local cleanup failed. A retry with the same submission ID returns the original result.'
      );
      return;
    }

    setNotice('Incident recorded by the server.');
    Alert.alert('Success', 'Incident submitted');
  } catch (error: any) {
    console.log('INCIDENT PREPARATION ERROR', error?.message);

    Alert.alert(
      'Could not prepare incident',
      'Check your session, location, and storage. If the form was already cleared, inspect Sync Center before creating a replacement.'
    );
  } finally {
    submittingRef.current = false;
    setLoading(false);
  }
}
  return (
    <KeyboardForm>
<ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
      <Text style={styles.heading}>New Incident</Text>
      <Text style={styles.helper}>Development prototype. Offline incidents are held for review, not automatically resent.</Text>
      <Text style={styles.section}>Incident Type</Text>
      <View style={styles.picker}>
        <Picker selectedValue={incidentType} enabled={!loading} accessibilityLabel="Incident type"
          onValueChange={value => {
            if (submittingRef.current) return;
            const selected = String(value);
            if (INCIDENT_TYPES.some(type => type === selected)) setIncidentType(selected as IncidentType);
          }}>
          <Picker.Item label="General" value="GENERAL" />
          <Picker.Item label="Accident" value="ACCIDENT" />
        </Picker>
      </View>
      <Text style={styles.helper}>Accident enables scene/photo tools after the server saves the incident as ACCIDENT. Existing GPS requirements and protected submission queue remain unchanged.</Text>
      <Text style={styles.section}>Default Role for Next Person</Text>
      <View style={styles.picker}>
        <Picker selectedValue={nextPersonRole} enabled={!loading} onValueChange={value => {
          const role = String(value); if (ROLES.some(r => r === role)) setNextPersonRole(role as Role);
        }}>
          {ROLES.map(role => <Picker.Item key={role} label={role} value={role} />)}
        </Picker>
      </View>
      <Text style={styles.helper}>Selected default role: {nextPersonRole}</Text>
      <Button title="Lookup / Create Person" disabled={loading}
        onPress={() => navigation.navigate('PersonLookup', { returnTo: 'Incident' })} />
      <Text style={styles.section}>Linked People</Text>
      {linkedPeople.length === 0 && <Text style={styles.helper}>No people linked yet</Text>}
      {linkedPeople.map(person => (
        <View key={person.id} style={styles.card}>
          <Text style={styles.personName}>{person.first_name} {person.last_name}</Text>
          <Text>National ID: {person.national_id_number || 'N/A'}</Text>
          <Text>DL: {person.driver_license_number || 'N/A'}</Text>
          <Text style={styles.section}>Role</Text>
          <View style={styles.picker}>
            <Picker selectedValue={person.role} enabled={!loading}
              onValueChange={value => changeRole(person.id, String(value))}>
              {ROLES.map(role => <Picker.Item key={role} label={role} value={role} />)}
            </Picker>
          </View>
          <View style={{ height: 12 }} />
          <Button title="Remove Person" color="red" disabled={loading} onPress={() => {
            if (!submittingRef.current) setLinkedPeople(previous => previous.filter(p => p.id !== person.id));
          }} />
        </View>
      ))}
      <TextInput style={styles.input} placeholder="Title" value={title} onChangeText={setTitle} editable={!loading} />
      <TextInput style={[styles.input, styles.multiline]} placeholder="Description" value={description}
        onChangeText={setDescription} multiline editable={!loading} />
      <TextInput style={styles.input} placeholder="Location" value={locationText}
        onChangeText={setLocationText} editable={!loading} />
      {!!notice && <Text style={styles.notice}>{notice}</Text>}
      <Button title={loading ? 'Submitting...' : 'Submit Incident'} onPress={submitIncident} disabled={loading} />
    </ScrollView>
    </KeyboardForm>
  );
}
const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 40 },
  heading: { fontSize: 24, fontWeight: '700', marginBottom: 16 },
  section: { fontSize: 18, fontWeight: '700', marginTop: 16, marginBottom: 8 },
  helper: { fontSize: 12, color: '#666', marginVertical: 12 },
  input: { borderWidth: 1, borderColor: '#CCC', borderRadius: 8, padding: 12, marginVertical: 12 },
  multiline: { minHeight: 100, textAlignVertical: 'top' },
  card: { borderWidth: 1, borderColor: '#DDD', borderRadius: 10, padding: 12, marginBottom: 12, backgroundColor: '#F8F9FA' },
  personName: { fontSize: 18, fontWeight: '700', marginBottom: 6 },
  picker: { borderWidth: 1, borderColor: '#CCC', borderRadius: 8, overflow: 'hidden', backgroundColor: '#FFF' },
  notice: { color: '#805500', marginVertical: 16 }
});
