// NEW FILE: Mobile/src/screens/IncidentPersonLinkScreen.tsx
// Requires latest incidentRoutes.ts, migrations 008/009/010,
// matching person backend and personCreationService.ts.
// Search uses /persons/search; creation uses the shared saved-request helper.
// Person creation and incident linking remain separate confirmations.
// Route params: incidentId, expectedVersion, officerId. NO tokens in params.
// Person creation is a separate server record, not an incident link.
// Cancelling linking does not delete a newly created person.
// Person creation saves an officer/backend-bound reference before POST.
// Recovery uses that saved body/reference; no automatic retries.
// Local creation drafts contain personal data and are NOT encrypted.
// Versions are not refreshed/rebased here. Return to detail and review again
// if another officer changes the incident during lookup or person creation.

import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Button, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { useFocusEffect } from '@react-navigation/native';
import axios from 'axios';
import { appConfig } from '../config/appConfig';
import { readSecureSession } from '../services/secureSessionStorage';
import {
  capturePersonCreationContext, getPendingPersonCreation, preparePersonCreation,
  submitPersonCreation, discardUnsentPersonCreation, finishConfirmedPersonCreation
} from '../services/personCreationService';
import type { PersonCreationContext, PendingPersonCreation } from '../services/personCreationService';

const ROLES = ['REPORTER', 'WITNESS', 'VICTIM', 'SUSPECT', 'DRIVER', 'OTHER'];
type Task = 'search' | 'create' | 'link';
interface Person {
  id: string; first_name?: string; last_name?: string;
  national_id_number?: string | null; driver_license_number?: string | null;
  primary_phone?: string | null;
}
interface PersonForm {
  firstName: string; lastName: string; nationalIdNumber: string;
  driverLicenseNumber: string; primaryPhone: string; city: string;
}
const EMPTY: PersonForm = {
  firstName: '', lastName: '', nationalIdNumber: '', driverLicenseNumber: '', primaryPhone: '', city: ''
};
function formOf(saved: PendingPersonCreation): PersonForm {
  return {
    firstName: saved.fields.firstName, lastName: saved.fields.lastName,
    nationalIdNumber: saved.fields.nationalIdNumber || '',
    driverLicenseNumber: saved.fields.driverLicenseNumber || '',
    primaryPhone: saved.fields.primaryPhone || '', city: saved.fields.city || ''
  };
}
function nameOf(person: Person) {
  return `${person.first_name || ''} ${person.last_name || ''}`.trim() || 'Selected person';
}
function clientFor(token: string) {
  return axios.create({ baseURL: appConfig.apiBaseUrl.replace(/\/$/, ''), timeout: 15000,
    headers: { Authorization: `Bearer ${token}` } });
}

export default function IncidentPersonLinkScreen({ route, navigation }: any) {
  const incidentId = route?.params?.incidentId;
  const expectedVersion = route?.params?.expectedVersion;
  const officerId = route?.params?.officerId;
  const [title, setTitle] = useState('');
  const [checking, setChecking] = useState(true);
  const [task, setTask] = useState<Task | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Person[]>([]);
  const [searched, setSearched] = useState(false);
  const [person, setPerson] = useState<Person | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<PersonForm>({ ...EMPTY });
  const [role, setRole] = useState('OTHER');
  const [notes, setNotes] = useState('');
  const [reason, setReason] = useState('');
  const [creationHeld, setCreationHeld] = useState(false);
  const [creation, setCreation] = useState<PendingPersonCreation | null>(null);
  const creationContext = useRef<PersonCreationContext | null>(null);
  const focused = useRef(false);
  const generation = useRef(0);
  const tokenRef = useRef<string | null>(null);
  const taskRef = useRef<Task | null>(null);
  const confirming = useRef(false);
  const linkedIds = useRef<Set<string>>(new Set());
  const current = (g: number) => focused.current && generation.current === g;

  function rejectContext(message: string): never { throw new Error(message); }
  async function checkSession(token: string) {
    const session = await readSecureSession('officer');
    const profile = session?.profile as { id?: string } | undefined;
    if (!session || session.token !== token || profile?.id !== officerId) {
      rejectContext('Officer session changed. Return to incident details and review under the correct officer.');
    }
  }
  async function checkIncident(client: ReturnType<typeof clientFor>) {
    const response = await client.get(`/incidents/${incidentId}`);
    const incident = response.data;
    if (incident?.id !== incidentId || incident?.row_version !== expectedVersion) {
      rejectContext('Incident changed. Return to details, refresh, and review it before starting another link.');
    }
    if (incident.status === 'APPROVED' || incident.status === 'CLOSED' || incident.can_edit !== true) {
      rejectContext('Incident is locked or not editable. An admin must reopen approved/closed incidents before linking people.');
    }
    return incident;
  }

  useFocusEffect(useCallback(() => {
    focused.current = true;
    const g = ++generation.current;
    setChecking(true); setTask(taskRef.current); setBlocked(false); setErrorText('');
    setNotice(''); setResults([]); setSearched(false); setPerson(null);
    setQuery(''); setCreating(false); setForm({ ...EMPTY });
    setRole('OTHER'); setNotes(''); setReason(''); setCreationHeld(false); setTitle('');
    linkedIds.current = new Set(); tokenRef.current = null; confirming.current = false;
    creationContext.current = null; setCreation(null);
    void (async () => {
      try {
        if (typeof incidentId !== 'string' || typeof officerId !== 'string' ||
          !Number.isInteger(expectedVersion) || expectedVersion < 1) {
          rejectContext('Missing incident/officer/version context. Open this screen from incident details.');
        }
        const session = await readSecureSession('officer');
        const profile = session?.profile as { id?: string } | undefined;
        if (!session?.token || profile?.id !== officerId) rejectContext('Officer login changed. Return to incident details.');
        const token = session!.token;
        const client = clientFor(token);
        const incident = await checkIncident(client);
        const parties = await client.get(`/incidents/${incidentId}/parties`);
        if (!Array.isArray(parties.data)) rejectContext('Invalid linked-person response. Return to details.');
        await checkIncident(client);
        await checkSession(token);
        const context = await capturePersonCreationContext();
        if (context.token !== token || context.officerId !== officerId.toLowerCase()) rejectContext('Officer context changed. Reopen incident details.');
        const saved = await getPendingPersonCreation(context);
        await checkSession(token);
        if (!current(g)) return;
        tokenRef.current = token;
        creationContext.current = context;
        linkedIds.current = new Set(parties.data.map((p: any) => p.person_id));
        setTitle(incident.title || 'Incident');
        setCreation(saved);
        if (saved) {
          setForm(formOf(saved));
          if (saved.phase === 'CONFIRMED' && saved.person) {
            setCreationHeld(true);
            if (linkedIds.current.has(saved.person.id)) {
              setNotice('Saved created person is already linked. Acknowledge the saved result below; do not create or link a replacement.');
            } else {
              setPerson(saved.person as Person);
              setNotice('Saved creation confirmed. Choose a role/reason and separately confirm the incident link.');
            }
          } else {
            setCreating(true);
            setNotice('A saved creation was recovered for this officer/backend. Resume its original fields/reference.');
          }
        }
      } catch (error: any) {
        if (!current(g)) return;
        setBlocked(true); tokenRef.current = null;
        setErrorText(error?.response?.data?.message || error?.message || 'Could not verify incident access.');
      } finally { if (current(g)) setChecking(false); }
    })();
    return () => {
      focused.current = false; ++generation.current;
      tokenRef.current = null; linkedIds.current = new Set(); confirming.current = false;
      setResults([]); setPerson(null); setForm({ ...EMPTY }); setQuery(''); setNotes(''); setReason(''); setTitle('');
      creationContext.current = null; setCreation(null);
    };
  // Route context is immutable while this linking screen is in use.
  }, [incidentId, expectedVersion, officerId]));

  const busy = checking || task !== null;
  const disabled = busy || blocked;
  async function perform(type: Task, work: (client: ReturnType<typeof clientFor>, g: number) => Promise<void>) {
    if (!focused.current || checking || blocked || taskRef.current || !tokenRef.current) return;
    const g = generation.current;
    const token = tokenRef.current;
    taskRef.current = type; setTask(type); setErrorText('');
    let sent = false;
    try {
      await checkSession(token);
      const client = clientFor(token);
      await checkIncident(client);
      if (!current(g)) return;
      // Recheck session after asynchronous incident verification.
      await checkSession(token);
      if (!current(g)) return;
      sent = true;
      await work(client, g);
    } catch (error: any) {
      if (!current(g)) return;
      const status = error?.response?.status;
      const message = error?.response?.data?.message || error?.message || 'Request could not be confirmed.';
      try { await checkSession(token); }
      catch {
        if (!current(g)) return;
        setBlocked(true); setResults([]); setPerson(null); setForm({ ...EMPTY });
        setCreation(null); creationContext.current = null; tokenRef.current = null;
        setErrorText('Officer session changed. Saved creation stays with its original account/backend.');
        return;
      }
      if (!current(g)) return;
      if (type === 'create' && sent && creationContext.current) {
        try {
          const saved = await getPendingPersonCreation(creationContext.current);
          if (!current(g)) return;
          if (!saved) {
            setBlocked(true); setErrorText(message + '\nSaved request unavailable. Return and review before creating a replacement.');
            return;
          }
          setCreation(saved); setForm(formOf(saved)); setErrorText(message);
          if (saved.phase === 'CONFIRMED' && saved.person) {
            setCreationHeld(true); setCreating(false);
            if (!linkedIds.current.has(saved.person.id)) setPerson(saved.person as Person);
            setNotice('Creation is confirmed and saved. Linking still needs a separate confirmation.');
          } else {
            setCreationHeld(false); setCreating(true);
            setNotice('Resume the saved request. Its fields/reference cannot be replaced after an uncertain attempt.');
          }
        } catch {
          if (!current(g)) return;
          setBlocked(true); setPerson(null); setResults([]); setForm({ ...EMPTY }); setCreation(null);
          setErrorText('Saved creation could not be safely read. Reopen under the correct account; no saved data was deleted.');
        }
        return;
      }
      if (status === 400) {
        setErrorText(message);
      } else if (type === 'search' && status !== 401 && status !== 403 && status !== 404 && sent) {
        setResults([]); setSearched(false); setErrorText(message);
      } else {
        setBlocked(true); setErrorText(message + '\nReturn to incident details and refresh before trying again.');
        if (type === 'create' && sent) setNotice('Creation request retained for review. Do not create a replacement blindly.');
        if (type === 'link' && sent) setNotice('Check linked people and edit history after refreshing. This link request will not be automatically retried.');
        if (status === 401 || status === 403 || status === 404) {
          setResults([]); setPerson(null); setForm({ ...EMPTY }); tokenRef.current = null;
          setCreation(null); creationContext.current = null; setQuery('');
        }
      }
    } finally {
      taskRef.current = null;
      if (focused.current) setTask(null);
    }
  }
  function search() {
    const value = query.trim();
    if (!value) { Alert.alert('Search required', 'Enter a name, ID, license number, or phone.'); return; }
    setResults([]); setSearched(false);
    void perform('search', async (client, g) => {
      const response = await client.get('/persons/search', { params: { q: value } });
      if (!Array.isArray(response.data) || response.data.some((p: any) => !p || typeof p.id !== 'string')) {
        throw new Error('Invalid person search response.');
      }
      await checkSession(tokenRef.current!);
      if (current(g)) { setResults(response.data); setSearched(true); }
    });
  }
  function selectPerson(selected: Person) {
    if (disabled || confirming.current) return;
    if (linkedIds.current.has(selected.id)) {
      Alert.alert('Already linked', 'This person is already linked. Use Edit Role / Notes in incident details.'); return;
    }
    setPerson(selected); setCreating(false); setResults([]); setRole('OTHER'); setNotes(''); setReason('');
  }
  function reviewSavedCreation() {
    if (!creation || disabled || confirming.current || !creationContext.current) return;
    const reference = creation.submissionId;
    const context = creationContext.current;
    void perform('search', async (_client, g) => {
      const saved = await getPendingPersonCreation(context);
      if (!current(g)) return;
      if (!saved || saved.submissionId !== reference) throw new Error('Saved creation changed. Reopen the screen.');
      if (saved.phase === 'CONFIRMED' && saved.person) {
        if (linkedIds.current.has(saved.person.id)) {
          await finishConfirmedPersonCreation(context, reference);
          if (!current(g)) return;
          setCreation(null); setCreationHeld(false); setForm({ ...EMPTY });
          setNotice('Already-linked confirmed creation acknowledged. No person or link was deleted.');
        } else {
          setCreation(saved); setCreationHeld(true);
          selectPerson(saved.person as Person);
          setNotice('Using the saved created person. No new creation request was sent.');
        }
      } else {
        setCreation(saved); setForm(formOf(saved)); setCreating(true); setPerson(null);
        setCreationHeld(false); setRole('OTHER'); setNotes(''); setReason('');
      }
    });
  }
  function discardSavedCreation() {
    if (!creation || creation.phase !== 'UNSENT' || disabled || confirming.current || !creationContext.current) return;
    const saved = creation;
    const context = creationContext.current;
    const g = generation.current;
    confirming.current = true;
    Alert.alert('Discard eligible creation request?',
      'Only a never-sent or definitively rejected request without an earlier uncertain attempt may be discarded. The displayed fields will remain for correction.', [
      { text: 'Keep', style: 'cancel', onPress: () => { confirming.current = false; } },
      { text: 'Discard Saved Request', style: 'destructive', onPress: () => {
        confirming.current = false;
        if (!current(g)) return;
        void perform('create', async (_client, requestGeneration) => {
          await discardUnsentPersonCreation(context, saved.submissionId);
          if (!current(requestGeneration)) return;
          setCreation(null); setCreationHeld(false); setForm(formOf(saved));
          setPerson(null); setCreating(true); setNotice('Eligible saved request discarded. Correct fields before a new creation.');
        });
      } }
    ], { cancelable: false });
  }
  function confirmAction(type: 'create' | 'link') {
    if (disabled || confirming.current || taskRef.current) return;
    if (type === 'create' && (creationHeld || !form.firstName.trim() || !form.lastName.trim())) {
      Alert.alert('Check person information', 'Enter both names, or use an already-confirmed saved person.'); return;
    }
    if (type === 'link' && (!person || reason.trim().length < 5 || reason.trim().length > 2000 || !ROLES.includes(role))) {
      Alert.alert('Check link information', 'Select a person and role, and enter a reason of 5-2000 characters.'); return;
    }
    const g = generation.current;
    const payload = { ...form };
    const savedCreationReference = creation?.submissionId;
    const context = creationContext.current;
    const selected = person;
    const linkPayload = { personId: selected?.id, role, notes: notes.trim() || null,
      expectedVersion, changeReason: reason.trim() };
    confirming.current = true;
    Alert.alert(type === 'create' ? 'Create this person record?' : 'Link this person to the incident?',
      type === 'create'
        ? 'This creates a separate person record. It will remain even if you later cancel linking. The incident link still needs its own confirmation.'
        : 'The selected person, role, notes, and reason will be recorded against the displayed incident version.', [
        { text: 'Cancel', style: 'cancel', onPress: () => { confirming.current = false; } },
        { text: 'Confirm', onPress: () => {
          confirming.current = false;
          if (!current(g)) return;
          void perform(type, async (client, requestGeneration) => {
            if (type === 'create') {
              if (!context) throw new Error('Creation context unavailable. Reopen incident details.');
              const saved = savedCreationReference
                ? await getPendingPersonCreation(context)
                : await preparePersonCreation(context, payload);
              if (!current(requestGeneration)) return;
              if (!saved || (savedCreationReference && saved.submissionId !== savedCreationReference)) throw new Error('Saved creation changed. Reopen it.');
              setCreation(saved); setForm(formOf(saved));
              const result = await submitPersonCreation(context, saved.submissionId);
              await checkSession(tokenRef.current!);
              if (!current(requestGeneration)) return;
              if (result.phase !== 'CONFIRMED' || !result.person) throw new Error('Creation result unavailable. Retain the saved request.');
              setCreation(result); setCreating(false); setCreationHeld(true);
              if (!linkedIds.current.has(result.person.id)) setPerson(result.person as Person);
              setRole('OTHER'); setNotes(''); setReason('');
              setNotice('Person creation confirmed and saved. It is NOT linked yet. Choose role/reason and separately confirm the link.');
            } else {
              const response = await client.post(`/incidents/${incidentId}/parties`, linkPayload);
              if (typeof response.data?.id !== 'string') throw new Error('Link response was invalid. Check linked people/history before trying again.');
              if (!current(requestGeneration)) return;
              let cleanupPending = false;
              if (context && creation?.phase === 'CONFIRMED' && creation.person?.id === selected?.id) {
                try {
                  await finishConfirmedPersonCreation(context, creation.submissionId);
                  if (current(requestGeneration)) setCreation(null);
                } catch { cleanupPending = true; } // Link already succeeded: NEVER resend because local cleanup failed.
              }
              if (!current(requestGeneration)) return;
              setBlocked(true); setPerson(null); setResults([]);
              if (cleanupPending) setErrorText('Link succeeded. Saved creation cleanup was not confirmed; review it after reopening. Do not resend the link.');
              Alert.alert('Linked', 'The person was linked. Return to details to reload the incident and edit history.', [
                { text: 'Return to Details', onPress: () => { if (current(requestGeneration)) navigation.goBack(); } }
              ], { cancelable: false });
              setNotice('Link confirmed by the server. Return to details to refresh before making another change.');
            }
          });
        } }
      ], { cancelable: false });
  }

  const formLabels: Record<keyof PersonForm, string> = {
    firstName: 'First Name', lastName: 'Last Name', nationalIdNumber: 'National ID Number',
    driverLicenseNumber: 'Driver License Number', primaryPhone: 'Phone', city: 'City'
  };
  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.heading}>Add Linked Person</Text>
      {!!title && <Text style={styles.title}>{title}</Text>}
      <Text>Reviewed incident version: {String(expectedVersion || 'Unavailable')}</Text>
      <Text style={styles.helper}>Selecting or creating a person does not link them automatically. Confirm the role, notes, and actual reason below.</Text>
      {busy && <ActivityIndicator style={styles.spacer} />}
      {!!errorText && <Text style={styles.error}>{errorText}</Text>}
      {!!notice && <Text style={styles.notice}>{notice}</Text>}
      {blocked && <Text style={styles.notice}>Return to incident details and refresh. This screen does not automatically retry writes or replace the reviewed version.</Text>}
      {creation && !blocked && (
        <View style={styles.card}>
          <Text style={styles.title}>Saved Person Creation</Text>
          <Text>State: {creation.phase}</Text>
          <Text>Send attempts: {creation.attempts}</Text>
          <Text style={styles.notice}>This officer/backend request may have started in another creation screen. Its stored fields/reference are retained. Local person data is not encrypted.</Text>
          <Button title={creation.phase === 'CONFIRMED'
            ? creation.person && linkedIds.current.has(creation.person.id)
              ? 'Acknowledge Already-Linked Saved Person' : 'Use Saved Created Person'
            : 'Review Saved Creation Request'}
            onPress={reviewSavedCreation} disabled={disabled} />
          {creation.phase === 'UNSENT' && (
            <>
              <View style={styles.spacer} />
              <Button title="Discard Eligible Request / Correct Fields" onPress={discardSavedCreation} disabled={disabled} color="#805500" />
            </>
          )}
        </View>
      )}
      {!person && !creating && (
        <>
          <Text style={styles.label}>Search Existing People</Text>
          <TextInput style={styles.input} value={query}
            onChangeText={value => { setQuery(value); setResults([]); setSearched(false); }}
            placeholder="Name, ID, DL, TIN, phone" editable={!disabled} />
          <Button title={task === 'search' ? 'Searching...' : 'Search'} onPress={search} disabled={disabled} />
          <View style={styles.spacer} />
          <Button title={creation && !creationHeld ? 'Open Saved Creation' : 'Create New Person'} disabled={disabled || creationHeld}
            onPress={() => {
              if (creation) { reviewSavedCreation(); return; }
              setCreating(true); setResults([]); setForm({ ...EMPTY }); setErrorText('');
            }} />
          {searched && results.length === 0 && <Text style={styles.helper}>No results returned. Try another known identifier before creating a new record.</Text>}
          {results.map(result => (
            <View key={result.id} style={styles.card}>
              <Text style={styles.title}>{nameOf(result)}</Text>
              <Text>National ID: {result.national_id_number || 'N/A'}</Text>
              <Text>DL: {result.driver_license_number || 'N/A'}</Text>
              <Text>Phone: {result.primary_phone || 'N/A'}</Text>
              <View style={styles.spacer} />
              <Button title={linkedIds.current.has(result.id) ? 'Already Linked' : 'Select for Linking'}
                disabled={disabled || linkedIds.current.has(result.id)} onPress={() => selectPerson(result)} />
            </View>
          ))}
        </>
      )}
      {creating && !person && (
        <View style={styles.card}>
          <Text style={styles.title}>Create a Person Record</Text>
          <Text style={styles.notice}>Check existing records first. This separate record remains even if linking is cancelled.</Text>
          {(Object.keys(formLabels) as (keyof PersonForm)[]).map(key => (
            <View key={key}>
              <Text style={styles.label}>{formLabels[key]}</Text>
              <TextInput style={styles.input} value={form[key]} editable={!disabled && !creationHeld && creation === null}
                onChangeText={value => setForm(previous => ({ ...previous, [key]: value }))} />
            </View>
          ))}
          <Button title={task === 'create' ? 'Processing...' : creation ? 'Review and Resume Saved Creation' : 'Review and Create Person'}
            onPress={() => confirmAction('create')} disabled={disabled || creationHeld} />
          <View style={styles.spacer} />
          <Button title="Cancel Creation / Search Instead" disabled={busy}
            onPress={() => { if (!confirming.current) { setCreating(false); if (!creation) setForm({ ...EMPTY }); } }} />
          <Text style={styles.helper}>An uncertain creation stays saved with its original fields/reference. Resume that request explicitly. Do not create a replacement blindly; choosing a new reference is a separate creation, not identity deduplication.</Text>
        </View>
      )}
      {person && (
        <View style={styles.card}>
          <Text style={styles.title}>Selected: {nameOf(person)}</Text>
          <Text>National ID: {person.national_id_number || 'N/A'}</Text>
          <Text>DL: {person.driver_license_number || 'N/A'}</Text>
          <Text style={styles.label}>Incident Role</Text>
          <View style={styles.picker}>
            <Picker selectedValue={role} enabled={!disabled} onValueChange={value => setRole(String(value))}>
              {ROLES.map(value => <Picker.Item key={value} label={value} value={value} />)}
            </Picker>
          </View>
          <Text style={styles.label}>Notes (Optional)</Text>
          <TextInput style={[styles.input, styles.multiline]} value={notes} onChangeText={setNotes}
            maxLength={2000} multiline editable={!disabled} />
          <Text style={styles.label}>Actual Reason for Linking</Text>
          <TextInput style={[styles.input, styles.multiline]} value={reason} onChangeText={setReason}
            placeholder="Explain why this person belongs on this incident" maxLength={2000} multiline editable={!disabled} />
          <Button title={task === 'link' ? 'Linking...' : 'Review and Confirm Link'}
            disabled={disabled} onPress={() => confirmAction('link')} />
          <View style={styles.spacer} />
          <Button title="Choose Another Person" disabled={disabled}
            onPress={() => { if (!confirming.current) { setPerson(null); setReason(''); setNotes(''); } }} />
        </View>
      )}
      <View style={styles.spacer} />
      <Button title="Return to Incident Details" disabled={task !== null}
        onPress={() => { if (!confirming.current) navigation.goBack(); }} />
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 40 },
  heading: { fontSize: 24, fontWeight: '700', marginBottom: 12 },
  title: { fontSize: 18, fontWeight: '700', marginBottom: 8 },
  label: { fontWeight: '600', marginTop: 12, marginBottom: 6 },
  helper: { color: '#666', marginVertical: 12 },
  notice: { color: '#805500', marginVertical: 12 },
  error: { color: '#B00020', marginVertical: 12 },
  input: { borderWidth: 1, borderColor: '#CCC', borderRadius: 8, padding: 12, marginBottom: 12 },
  multiline: { minHeight: 90, textAlignVertical: 'top' },
  spacer: { height: 12 },
  card: { borderWidth: 1, borderColor: '#DDD', borderRadius: 10, padding: 12, marginTop: 16, backgroundColor: '#F8F9FA' },
  picker: { borderWidth: 1, borderColor: '#CCC', borderRadius: 8, backgroundColor: '#FFF' }
});
