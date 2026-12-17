// ADVANCED_PERSON_SEARCH_MVP_V1
// Reviewed search candidates only; no automatic matching, creation or linking.
// Keeps the existing selectedPerson return contract. No barcode integration.
import React, { useCallback, useRef, useState } from 'react';
import { AppState, Button, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import axios from 'axios';
import { appConfig } from '../config/appConfig';
import { readSecureSession } from '../services/secureSessionStorage';
import { returnToExistingOrNavigate } from '../services/navigationReturnCompatService';

type Filters = {
  firstName: string; lastName: string; middleName: string; dateOfBirth: string;
  nationalIdNumber: string; driverLicenseNumber: string; tin: string;
  primaryPhone: string; city: string;
};
type Person = Record<string, unknown> & {
  id: string; first_name: string; last_name: string;
};
type Context = { token: string; officerId: string; base: string };
type Page = { items: Person[]; offset: number; nextOffset: number | null; hasMore: boolean; refinementRequired: boolean };
const EMPTY: Filters = { firstName: '', lastName: '', middleName: '', dateOfBirth: '', nationalIdNumber: '', driverLicenseNumber: '', tin: '', primaryPhone: '', city: '' };
const FIELDS: Array<[keyof Filters, string]> = [
  ['firstName', 'First name contains'], ['lastName', 'Last name contains'],
  ['middleName', 'Middle name contains'], ['dateOfBirth', 'Date of birth (YYYY-MM-DD)'],
  ['nationalIdNumber', 'National ID — exact'], ['driverLicenseNumber', 'Driver license — exact'],
  ['tin', 'TIN — exact'], ['primaryPhone', 'Phone — exact, including punctuation'], ['city', 'City contains']
];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('INVALID_RESPONSE');
  return value as Record<string, unknown>;
}
function parsePage(raw: unknown, offset: number): Page {
  const p = object(raw);
  if (!Array.isArray(p.items) || p.items.length > 20 || p.limit !== 20 || p.offset !== offset
    || typeof p.hasMore !== 'boolean' || typeof p.refinementRequired !== 'boolean') throw new Error('INVALID_PAGE');
  const expectedNext = p.hasMore && offset + 20 <= 10000 ? offset + 20 : null;
  if (p.nextOffset !== expectedNext || p.refinementRequired !== (p.hasMore && expectedNext === null)) throw new Error('INVALID_PAGE');
  const ids = new Set<string>();
  const items = p.items.map((rawPerson: unknown): Person => {
    const person = object(rawPerson);
    if (typeof person.id !== 'string' || !UUID.test(person.id) || ids.has(person.id.toLowerCase())
      || typeof person.first_name !== 'string' || typeof person.last_name !== 'string') throw new Error('INVALID_PERSON');
    ids.add(person.id.toLowerCase());
    return person as Person;
  });
  return { items, offset, nextOffset: expectedNext, hasMore: p.hasMore, refinementRequired: p.refinementRequired };
}
function display(value: unknown): string { return typeof value === 'string' && value ? value : 'Not recorded'; }
async function context(): Promise<Context> {
  const session = await readSecureSession('officer');
  const profile = session?.profile as { id?: unknown } | undefined;
  const base = appConfig.apiBaseUrl.replace(/\/$/, '');
  if (!session?.token || typeof profile?.id !== 'string' || !UUID.test(profile.id)
    || !base.startsWith('https://')) throw new Error('OFFICER_HTTPS_CONTEXT_REQUIRED');
  return { token: session.token, officerId: profile.id.toLowerCase(), base };
}
async function same(c: Context): Promise<void> {
  const live = await context();
  if (live.token !== c.token || live.officerId !== c.officerId || live.base !== c.base) throw new Error('SESSION_CHANGED');
}

export default function PersonLookupScreen({ navigation, route }: any) {
  const isFocused = useIsFocused();
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  const [filters, setFilters] = useState<Filters>({ ...EMPTY });
  const [page, setPage] = useState<Page | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const generation = useRef(0), active = useRef(false), locked = useRef(false);
  const pending = useRef<AbortController | null>(null);
  const resultContext = useRef<Context | null>(null);
  const savedFilters = useRef<Record<string, string> | null>(null);
  const returnTo = typeof route?.params?.returnTo === 'string' && route.params.returnTo ? route.params.returnTo : 'TrafficStop';

  function invalidate(clearForm: boolean) {
    generation.current++; pending.current?.abort(); pending.current = null;
    resultContext.current = null; savedFilters.current = null; locked.current = false;
    setPage(null); setBusy(false); setError('');
    if (clearForm) setFilters({ ...EMPTY });
  }
  useFocusEffect(useCallback(() => {
    active.current = true;
    setForeground(AppState.currentState === 'active');
    invalidate(true);
    const subscription = AppState.addEventListener('change', state => {
      setForeground(state === 'active');
      if (state !== 'active') invalidate(true);
    });
    return () => { active.current = false; subscription.remove(); invalidate(true); };
  }, [returnTo]));

  function change(key: keyof Filters, value: string) {
    invalidate(false); setFilters(previous => ({ ...previous, [key]: value }));
  }
  async function search(offset = 0) {
    if (locked.current || !active.current || AppState.currentState !== 'active') return;
    const selected = offset > 0 ? savedFilters.current : Object.fromEntries(
      Object.entries(filters).map(([key, value]) => [key, value.trim()]).filter(([, value]) => Boolean(value))
    );
    if (!selected || Object.keys(selected).length === 0) { setError('Enter at least one search filter.'); return; }
    const previousContext = offset > 0 ? resultContext.current : null;
    const run = ++generation.current;
    pending.current?.abort(); const controller = new AbortController(); pending.current = controller;
    locked.current = true; setBusy(true); setPage(null); setError(''); resultContext.current = null;
    const current = () => active.current && AppState.currentState === 'active' && generation.current === run && !controller.signal.aborted;
    try {
      const c = await context();
      if (previousContext && (c.token !== previousContext.token || c.officerId !== previousContext.officerId || c.base !== previousContext.base)) throw new Error('SESSION_CHANGED');
      if (!current()) return;
      const response = await axios.get<unknown>(c.base + '/persons/advanced-search', {
        params: { ...selected, limit: 20, offset }, timeout: 15000,
        signal: controller.signal, headers: { Authorization: 'Bearer ' + c.token }
      });
      if (response.status !== 200) throw new Error('SEARCH_UNCONFIRMED');
      const result = parsePage(response.data, offset);
      await same(c);
      if (!current()) return;
      savedFilters.current = { ...selected }; resultContext.current = c; setPage(result);
    } catch {
      if (current()) {
        savedFilters.current = null; resultContext.current = null; setPage(null);
        setError('Search could not be confirmed. Check your officer login, private HTTPS connection and filters. Use YYYY-MM-DD for birth date. No records were created or linked.');
      }
    } finally {
      if (generation.current === run) { locked.current = false; pending.current = null; setBusy(false); }
    }
  }
  async function selectPerson(person: Person) {
    const c = resultContext.current, run = generation.current;
    if (!c || locked.current || !active.current || AppState.currentState !== 'active') return;
    locked.current = true; setBusy(true);
    try {
      await same(c);
      if (!active.current || AppState.currentState !== 'active' || generation.current !== run) return;
      returnToExistingOrNavigate(navigation, returnTo, { selectedPerson: person });
    } catch {
      if (generation.current === run) { invalidate(false); setError('Officer session or backend changed. Search again under the correct login.'); }
    } finally {
      if (generation.current === run) { locked.current = false; setBusy(false); }
    }
  }
  return <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
    <Text style={styles.heading}>Advanced Person Search</Text>
    {!isFocused || !foreground ? <Text style={styles.note}>Private search hidden while inactive.</Text> : <>
      <Text style={styles.note}>All filled filters must match. Names and city use literal contains matching; identifiers use exact matching, ignoring letter case but preserving punctuation. No identity verification or automatic duplicate merge.</Text>
      {FIELDS.map(([key, label]) => <View key={key}>
        <Text style={styles.label}>{label}</Text>
        <TextInput style={styles.input} value={filters[key]} editable={!busy}
          maxLength={key === 'primaryPhone' ? 100 : key === 'dateOfBirth' ? 10 : 200}
          autoCorrect={false} autoCapitalize="none" placeholder={key === 'dateOfBirth' ? 'YYYY-MM-DD' : label}
          onChangeText={value => change(key, value)} />
      </View>)}
      <Button title={busy ? 'Please wait...' : 'Search Existing People'} disabled={busy} onPress={() => { void search(); }} />
      <View style={styles.spacer} /><Button title="Clear Filters and Results" disabled={busy} onPress={() => invalidate(true)} />
      {!!error && <Text accessibilityLiveRegion="polite" style={styles.warning}>{error}</Text>}
      {page && <>
        <Text style={styles.note}>{page.items.length === 0 ? 'No matching candidates returned. This is not proof that a person has no existing record; review spelling and known identifiers before creating another.' : `Returned ${page.items.length} candidates at offset ${page.offset}. This is not a total count. Review the person before selection.`}</Text>
        {page.items.map(person => <View key={person.id} style={styles.card}>
          <Text style={styles.title}>{person.first_name} {display(person.middle_name) === 'Not recorded' ? '' : display(person.middle_name) + ' '}{person.last_name}</Text>
          <Text style={styles.text}>Birth date: {display(person.date_of_birth)}</Text>
          <Text style={styles.text}>National ID: {display(person.national_id_number)}</Text>
          <Text style={styles.text}>DL: {display(person.driver_license_number)}</Text>
          <Text style={styles.text}>Phone: {display(person.primary_phone)}</Text>
          <Text style={styles.text}>City: {display(person.city)}</Text>
          <Text style={styles.note}>Candidate record only. Selection does not itself create a traffic stop or incident link.</Text>
          <Button title="Use This Person" disabled={busy} onPress={() => { void selectPerson(person); }} />
        </View>)}
        {page.offset > 0 && <><Button title="Previous Page" disabled={busy} onPress={() => { void search(Math.max(0, page.offset - 20)); }} /><View style={styles.spacer} /></>}
        {page.nextOffset !== null && <Button title="Next Page" disabled={busy} onPress={() => { void search(page.nextOffset!); }} />}
        {page.refinementRequired && <Text style={styles.warning}>Refine the filters to continue; the bounded search window has been reached.</Text>}
        <Text style={styles.note}>Pages can shift when records change. This screen clears its fields and results when left or backgrounded. No search history is saved by this screen.</Text>
      </>}
      <View style={styles.spacer} />
      <Button title="Create New Person — Separate Review" disabled={busy} onPress={() => navigation.navigate('PersonCreate', { returnTo, prefillQuery: '' })} />
      <Text style={styles.note}>Search known identifiers first. Creating a person remains a separate workflow; no filters are automatically treated as verified identity details.</Text>
    </>}
  </ScrollView>;
}
const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 48, flexGrow: 1, backgroundColor: '#202328' },
  heading: { fontSize: 25, fontWeight: '700', color: '#8ec5ff', marginBottom: 12 },
  label: { color: '#f1f4f8', fontWeight: '600', marginBottom: 6 },
  input: { color: '#f7f9fc', backgroundColor: '#383e47', borderWidth: 1, borderColor: '#8b97a7', borderRadius: 8, padding: 12, marginBottom: 14 },
  card: { backgroundColor: '#303640', borderWidth: 1, borderColor: '#78869a', borderRadius: 10, padding: 14, marginBottom: 16 },
  title: { fontSize: 19, fontWeight: '700', color: '#f1f4f8', marginBottom: 8 },
  text: { color: '#f1f4f8', lineHeight: 24 },
  note: { color: '#d5dfec', lineHeight: 22, marginVertical: 14 },
  warning: { color: '#ffe0b2', backgroundColor: '#51351f', padding: 12, lineHeight: 22, marginVertical: 14 },
  spacer: { height: 14 }
});
