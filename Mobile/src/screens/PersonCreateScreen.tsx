import { returnToExistingOrNavigate } from '../services/navigationReturnCompatService';
// COMPLETE REPLACEMENT: Mobile/src/screens/PersonCreateScreen.tsx
// Requires personCreationService.ts, migration 010, matching backend code.
// Existing returnTo / prefillQuery / selectedPerson flow is preserved.
// Saved drafts are officer/backend scoped. No automatic network retries.
// Confirmed creation results remain saved until explicitly used.
// Person fields in AsyncStorage are not encrypted; use controlled demo data.

import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Button, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  capturePersonCreationContext, getPendingPersonCreation, preparePersonCreation,
  submitPersonCreation, discardUnsentPersonCreation, finishConfirmedPersonCreation
} from '../services/personCreationService';
import type {
  PersonCreationContext, PersonCreationFields, PendingPersonCreation
} from '../services/personCreationService';

const EMPTY: PersonCreationFields = {
  firstName: '', lastName: '', nationalIdNumber: '', driverLicenseNumber: '', primaryPhone: '', city: ''
};
const INPUTS: { key: keyof PersonCreationFields; label: string }[] = [
  { key: 'firstName', label: 'First Name' }, { key: 'lastName', label: 'Last Name' },
  { key: 'nationalIdNumber', label: 'National ID Number' },
  { key: 'driverLicenseNumber', label: 'Driver License Number' },
  { key: 'primaryPhone', label: 'Phone' }, { key: 'city', label: 'City' }
];

export default function PersonCreateScreen({ navigation, route }: any) {
  const returnTo = typeof route?.params?.returnTo === 'string' ? route.params.returnTo : 'TrafficStop';
  const prefillQuery = typeof route?.params?.prefillQuery === 'string' ? route.params.prefillQuery : '';
  const [fields, setFields] = useState<PersonCreationFields>({ ...EMPTY });
  const [pending, setPending] = useState<PendingPersonCreation | null>(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [ready, setReady] = useState(false);
  const contextRef = useRef<PersonCreationContext | null>(null);
  const focused = useRef(false);
  const generation = useRef(0);
  const workingRef = useRef(false);
  const confirmingRef = useRef(false);
  const current = (g: number) => focused.current && generation.current === g;

  const loadSaved = useCallback(async (g: number) => {
    setLoading(true); setReady(false); setErrorText(''); setPending(null);
    setFields({ ...EMPTY }); contextRef.current = null;
    try {
      const context = await capturePersonCreationContext();
      const saved = await getPendingPersonCreation(context);
      if (!focused.current || generation.current !== g) return;
      contextRef.current = context;
      setPending(saved);
      setFields(saved ? { ...saved.fields } : { ...EMPTY, lastName: prefillQuery });
      setReady(true);
    } catch (error: any) {
      if (focused.current && generation.current === g) {
        setErrorText(error?.message || 'Could not read your officer session or saved request.');
      }
    } finally { if (focused.current && generation.current === g) setLoading(false); }
  }, [prefillQuery]);

  useFocusEffect(useCallback(() => {
    focused.current = true;
    const g = ++generation.current;
    setWorking(workingRef.current); confirmingRef.current = false;
    void loadSaved(g);
    return () => {
      focused.current = false; ++generation.current; contextRef.current = null;
      confirmingRef.current = false;
      setFields({ ...EMPTY }); setPending(null); setReady(false); setErrorText('');
    };
  }, [loadSaved]));

  const busy = loading || working;
  const confirmed = pending?.phase === 'CONFIRMED';

  async function recover(context: PersonCreationContext, g: number, message: string) {
    if (!current(g)) return;
    try {
      const saved = await getPendingPersonCreation(context);
      if (!current(g)) return;
      setPending(saved);
      if (saved) setFields({ ...saved.fields });
      setErrorText(message);
    } catch {
      if (!current(g)) return;
      contextRef.current = null; setReady(false); setPending(null); setFields({ ...EMPTY });
      setErrorText('Session/storage changed. Reopen under the correct officer. Saved data was not reassigned or deleted.');
    }
  }

  function confirmCreation() {
    if (!ready || busy || confirmed || workingRef.current || confirmingRef.current || !contextRef.current) return;
    if (!fields.firstName.trim() || !fields.lastName.trim()) {
      Alert.alert('Names required', 'Enter both first and last names.'); return;
    }
    const g = generation.current;
    const context = contextRef.current;
    const frozenFields = { ...fields };
    const savedReference = pending?.submissionId;
    confirmingRef.current = true;
    Alert.alert(savedReference ? 'Resume saved creation?' : 'Create this person?',
      savedReference
        ? 'The saved fields and original creation reference will be used. No replacement request will be generated.'
        : 'This creates a separate person record. Search existing people first. A creation reference will be saved before sending.', [
        { text: 'Cancel', style: 'cancel', onPress: () => { confirmingRef.current = false; } },
        { text: 'Confirm', onPress: () => {
          confirmingRef.current = false;
          if (current(g)) void createOrResume(context, frozenFields, savedReference, g);
        } }
      ], { cancelable: false });
  }
  async function createOrResume(context: PersonCreationContext, input: PersonCreationFields,
    savedReference: string | undefined, g: number) {
    if (!current(g) || workingRef.current) return;
    workingRef.current = true; setWorking(true); setErrorText('');
    try {
      const saved = savedReference ? await getPendingPersonCreation(context) : await preparePersonCreation(context, input);
      if (!current(g)) return;
      if (!saved || (savedReference && saved.submissionId !== savedReference)) throw new Error('Saved request changed. Reopen it before retrying.');
      setPending(saved); setFields({ ...saved.fields });
      const result = await submitPersonCreation(context, saved.submissionId);
      if (!current(g)) return;
      setPending(result); setFields({ ...result.fields });
      Alert.alert('Creation confirmed', 'Use the saved person below. Selecting it will not send another creation request.');
    } catch (error: any) {
      await recover(context, g, error?.message || 'Creation was not confirmed. Resume the saved request, not a replacement.');
    } finally { workingRef.current = false; if (focused.current) setWorking(false); }
  }

  function confirmDiscard() {
    if (!pending || pending.phase !== 'UNSENT' || busy || workingRef.current || confirmingRef.current || !contextRef.current) return;
    const saved = pending;
    const context = contextRef.current;
    const g = generation.current;
    confirmingRef.current = true;
    Alert.alert('Discard this eligible request?',
      'Only a never-sent request or a definitively rejected request with no earlier uncertain attempt can be discarded. Its fields will remain in the form for correction.', [
        { text: 'Keep', style: 'cancel', onPress: () => { confirmingRef.current = false; } },
        { text: 'Discard Saved Request', style: 'destructive', onPress: () => {
          confirmingRef.current = false;
          if (current(g)) void discard(context, saved, g);
        } }
      ], { cancelable: false });
  }
  async function discard(context: PersonCreationContext, saved: PendingPersonCreation, g: number) {
    if (!current(g) || workingRef.current) return;
    workingRef.current = true; setWorking(true);
    try {
      await discardUnsentPersonCreation(context, saved.submissionId);
      if (current(g)) { setPending(null); setFields({ ...saved.fields }); setErrorText(''); }
    } catch (error: any) { await recover(context, g, error?.message || 'Could not discard the saved request.'); }
    finally { workingRef.current = false; if (focused.current) setWorking(false); }
  }

  async function useConfirmedPerson() {
    if (!pending || !confirmed || busy || workingRef.current || confirmingRef.current || !contextRef.current) return;
    const g = generation.current;
    const context = contextRef.current;
    const reference = pending.submissionId;
    workingRef.current = true; setWorking(true);
    try {
      const saved = await getPendingPersonCreation(context);
      if (!current(g)) return;
      if (!saved || saved.submissionId !== reference || saved.phase !== 'CONFIRMED' || !saved.person) {
        throw new Error('Saved confirmed result changed. Reopen the screen.');
      }
      const routeNames: string[] = navigation.getState()?.routeNames || [];
      if (!routeNames.includes(returnTo)) throw new Error('The requested return screen is not registered. The confirmed result has been retained.');
      // Same selectedPerson contract as the supplied original screen.
      returnToExistingOrNavigate(navigation, returnTo, { selectedPerson: saved.person });
      // Finish only AFTER dispatching the selected result. If cleanup fails,
      // the confirmed result remains available, not a new creation request.
      await finishConfirmedPersonCreation(context, reference);
    } catch (error: any) { await recover(context, g, error?.message || 'Could not use the saved person.'); }
    finally { workingRef.current = false; if (focused.current) setWorking(false); }
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.heading}>Create New Person</Text>
      {busy && <ActivityIndicator style={styles.spacer} />}
      {!!errorText && <Text style={styles.error}>{errorText}</Text>}
      {!ready && !loading && (
        <Button title="Reload Saved Request" disabled={working}
          onPress={() => { if (!workingRef.current) void loadSaved(generation.current); }} />
      )}
      {ready && (
        <>
          <Text style={styles.notice}>
            Search existing people first. A new creation is a separate database record, not automatic identity matching.
          </Text>
          {pending && (
            <View style={styles.card}>
              <Text style={styles.label}>Saved Request</Text>
              <Text>State: {pending.phase}</Text>
              <Text>Send attempts: {pending.attempts}</Text>
              <Text>Saved At: {pending.createdAt}</Text>
              <Text style={styles.notice}>
                This request belongs to your officer/backend scope and may have been started from another creation screen. Its saved fields are locked.
              </Text>
              {pending.phase === 'ATTEMPTED' && (
                <Text style={styles.notice}>The server may already have created the person. Resume this request; do not generate a replacement reference.</Text>
              )}
              {confirmed && <Text style={styles.notice}>Creation is confirmed. Use the saved result below; no additional creation request is needed.</Text>}
            </View>
          )}
          {INPUTS.map(input => (
            <View key={input.key}>
              <Text style={styles.label}>{input.label}</Text>
              <TextInput style={styles.input} placeholder={input.label}
                value={fields[input.key] || ''} editable={!busy && pending === null}
                onChangeText={value => setFields(previous => ({ ...previous, [input.key]: value }))} />
            </View>
          ))}
          {confirmed ? (
            <Button title="Use This Confirmed Person" onPress={() => { void useConfirmedPerson(); }} disabled={busy} />
          ) : (
            <Button title={working ? 'Processing...' : pending ? 'Review and Resume Saved Request' : 'Review and Create Person'}
              onPress={confirmCreation} disabled={busy} />
          )}
          {pending?.phase === 'UNSENT' && (
            <>
              <View style={styles.spacer} />
              <Button title="Discard Eligible Request / Correct Fields" onPress={confirmDiscard} disabled={busy} color="#805500" />
            </>
          )}
          <Text style={styles.helper}>Saved person fields use unencrypted local storage in this prototype. Tokens are not saved with the request. Use controlled demonstration data.</Text>
        </>
      )}
      <View style={styles.spacer} />
      <Button title="Back — Keep Saved Request" disabled={working}
        onPress={() => { if (!confirmingRef.current) navigation.goBack(); }} />
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 40 },
  heading: { fontSize: 24, fontWeight: '700', marginBottom: 16 },
  label: { fontWeight: '600', marginTop: 10, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#CCC', borderRadius: 8, padding: 12, marginBottom: 12 },
  spacer: { height: 12 },
  error: { color: '#B00020', marginVertical: 12 },
  notice: { color: '#805500', marginVertical: 12 },
  helper: { color: '#666', marginVertical: 12 },
  card: { borderWidth: 1, borderColor: '#DDD', borderRadius: 10, padding: 12, marginBottom: 12, backgroundColor: '#F8F9FA' }
});
