// VEHICLE_DEMO_REGISTER_MVP_V1
// NEW: Mobile/src/screens/VehicleLookupScreen.tsx
// GET-only demo lookup/detail. No create/edit/delete/selection/traffic-stop writes.
// Route registration and a Home entry must be added separately after compilation.
// Requires private HTTPS and a current officer session; never logs raw errors.
// Clears local fields/results on blur/background. No search persistence added.
import React, { useCallback, useRef, useState } from 'react';
import { AppState, Button, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import axios from 'axios';
import { appConfig } from '../config/appConfig';
import { readSecureSession } from '../services/secureSessionStorage';

type Fields = { countryCode: string; jurisdiction: string; plate: string; vinOrChassisNumber: string };
type Scope = { token: string; officerId: string; base: string };
type Vehicle = {
  id: string; record_scope: 'SYNTHETIC_DEMO'; registration_country_code: string;
  registration_jurisdiction: string; registration_plate: string;
  make: string | null; model: string | null; color: string | null;
  model_year: number | null; vin_or_chassis_number: string | null; created_at: string;
};
type Page = { items: Vehicle[]; offset: number; hasMore: boolean; nextOffset: number | null; refinementRequired: boolean };
const EMPTY: Fields = { countryCode: '', jurisdiction: '', plate: '', vinOrChassisNumber: '' };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FIELD_LABELS: Array<[keyof Fields, string, number]> = [
  ['countryCode', 'Registration country code (two letters)', 2],
  ['jurisdiction', 'Registration jurisdiction (optional)', 100],
  ['plate', 'Exact registration plate', 50],
  ['vinOrChassisNumber', 'Exact VIN / chassis number (optional alternative)', 100]
];
function object(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('INVALID_RESPONSE');
  return raw as Record<string, unknown>;
}
function bounded(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= max;
}
function vehicle(raw: unknown): Vehicle {
  const v = object(raw);
  if (typeof v.id !== 'string' || !UUID.test(v.id) || v.record_scope !== 'SYNTHETIC_DEMO'
    || typeof v.registration_country_code !== 'string' || !/^[A-Z]{2}$/.test(v.registration_country_code)
    || !bounded(v.registration_jurisdiction, 100) || !bounded(v.registration_plate, 50)
    || !bounded(v.created_at, 100) || !Number.isFinite(Date.parse(v.created_at))) throw new Error('INVALID_VEHICLE');
  for (const key of ['make', 'model', 'color', 'vin_or_chassis_number']) {
    if (v[key] !== null && !bounded(v[key], 100)) throw new Error('INVALID_VEHICLE');
  }
  if (v.model_year !== null && (typeof v.model_year !== 'number' || !Number.isInteger(v.model_year)
    || v.model_year < 1886 || v.model_year > 9999)) throw new Error('INVALID_VEHICLE');
  // Retain display fields only, not the backend's actor/reason metadata.
  return {
    id: v.id, record_scope: 'SYNTHETIC_DEMO', registration_country_code: v.registration_country_code,
    registration_jurisdiction: v.registration_jurisdiction, registration_plate: v.registration_plate,
    make: v.make as string | null, model: v.model as string | null, color: v.color as string | null,
    model_year: v.model_year as number | null, vin_or_chassis_number: v.vin_or_chassis_number as string | null,
    created_at: v.created_at
  };
}
function page(raw: unknown, offset: number): Page {
  const p = object(raw);
  if (!Array.isArray(p.items) || p.items.length > 20 || p.limit !== 20 || p.offset !== offset
    || typeof p.hasMore !== 'boolean' || typeof p.refinementRequired !== 'boolean') throw new Error('INVALID_PAGE');
  const next = p.hasMore && offset + 20 <= 10000 ? offset + 20 : null;
  if (p.nextOffset !== next || p.refinementRequired !== (p.hasMore && next === null)) throw new Error('INVALID_PAGE');
  const items = p.items.map(vehicle), ids = new Set(items.map(item => item.id.toLowerCase()));
  if (ids.size !== items.length) throw new Error('DUPLICATE_RESULT');
  return { items, offset, hasMore: p.hasMore, nextOffset: next, refinementRequired: p.refinementRequired };
}
async function scope(): Promise<Scope> {
  const stored = await readSecureSession('officer');
  const profile = stored?.profile as { id?: unknown } | undefined;
  const base = appConfig.apiBaseUrl.replace(/\/$/, '');
  if (!stored?.token || typeof profile?.id !== 'string' || !UUID.test(profile.id)
    || !base.startsWith('https://')) throw new Error('OFFICER_HTTPS_REQUIRED');
  return { token: stored.token, officerId: profile.id.toLowerCase(), base };
}
async function same(expected: Scope): Promise<void> {
  const live = await scope();
  if (live.token !== expected.token || live.officerId !== expected.officerId || live.base !== expected.base) throw new Error('SESSION_CHANGED');
}
function sameScope(a: Scope, b: Scope): boolean {
  return a.token === b.token && a.officerId === b.officerId && a.base === b.base;
}
function shown(value: string | number | null): string { return value === null ? 'Not recorded' : String(value); }

export default function VehicleLookupScreen() {
  const focused = useIsFocused();
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  const [fields, setFields] = useState<Fields>({ ...EMPTY });
  const [results, setResults] = useState<Page | null>(null);
  const [detail, setDetail] = useState<Vehicle | null>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const active = useRef(false), generation = useRef(0), locked = useRef(false);
  const pending = useRef<AbortController | null>(null);
  const resultScope = useRef<Scope | null>(null);
  const reviewedFilters = useRef<Record<string, string> | null>(null);
  function clear(clearFields: boolean) {
    generation.current++; pending.current?.abort(); pending.current = null;
    locked.current = false; resultScope.current = null; reviewedFilters.current = null;
    setResults(null); setDetail(null); setError(''); setBusy(false);
    if (clearFields) setFields({ ...EMPTY });
  }
  useFocusEffect(useCallback(() => {
    active.current = true; setForeground(AppState.currentState === 'active'); clear(true);
    const listener = AppState.addEventListener('change', state => {
      setForeground(state === 'active'); if (state !== 'active') clear(true);
    });
    return () => { active.current = false; listener.remove(); clear(true); };
  }, []));
  function change(key: keyof Fields, value: string) {
    clear(false); setFields(previous => ({ ...previous, [key]: value }));
  }
  async function search(offset = 0, continuation = false) {
    if (locked.current || !active.current || AppState.currentState !== 'active') return;
    const filters = continuation ? reviewedFilters.current : Object.fromEntries(
      Object.entries(fields).map(([key, value]) => [key, value.trim()]).filter(([, value]) => Boolean(value))
    );
    if (!filters || (!filters.plate && !filters.vinOrChassisNumber)) {
      setError('Enter an exact plate with a country code, or an exact VIN/chassis value.'); return;
    }
    if ((filters.plate && !filters.countryCode) || (filters.countryCode && !/^[A-Za-z]{2}$/.test(filters.countryCode))) {
      setError('Use an explicit two-letter registration country code with a plate search. No country is inferred from the plate.'); return;
    }
    const prior = continuation ? resultScope.current : null;
    if (continuation && !prior) { clear(false); setError('Search again to verify the current officer session.'); return; }
    const run = ++generation.current, controller = new AbortController();
    pending.current?.abort(); pending.current = controller; locked.current = true;
    setBusy(true); setError(''); setResults(null); setDetail(null); resultScope.current = null;
    const current = () => active.current && AppState.currentState === 'active' && generation.current === run && !controller.signal.aborted;
    try {
      const c = await scope(); if (prior && !sameScope(c, prior)) throw new Error('SESSION_CHANGED');
      if (!current()) return;
      const response = await axios.get<unknown>(c.base + '/vehicles/search', {
        params: { ...filters, limit: 20, offset }, timeout: 15000,
        signal: controller.signal, headers: { Authorization: 'Bearer ' + c.token }
      });
      if (response.status !== 200) throw new Error('SEARCH_UNCONFIRMED');
      const parsed = page(response.data, offset); await same(c);
      if (!current()) return;
      reviewedFilters.current = { ...filters }; resultScope.current = c; setResults(parsed);
    } catch {
      if (current()) {
        resultScope.current = null; reviewedFilters.current = null; setResults(null); setDetail(null);
        setError('Lookup could not be verified. Check your officer login, private HTTPS connection and exact filters, then search again. No records were changed.');
      }
    } finally {
      if (generation.current === run) { locked.current = false; pending.current = null; setBusy(false); }
    }
  }
  async function viewCurrent(id: string) {
    const c = resultScope.current;
    if (!c || !UUID.test(id) || locked.current || !active.current || AppState.currentState !== 'active') return;
    const run = ++generation.current, controller = new AbortController();
    pending.current?.abort(); pending.current = controller; locked.current = true;
    setBusy(true); setError(''); setDetail(null);
    const current = () => active.current && AppState.currentState === 'active' && generation.current === run && !controller.signal.aborted;
    try {
      await same(c); if (!current()) return;
      const response = await axios.get<unknown>(c.base + '/vehicles/' + encodeURIComponent(id), {
        timeout: 15000, signal: controller.signal, headers: { Authorization: 'Bearer ' + c.token }
      });
      if (response.status !== 200) throw new Error('DETAIL_UNCONFIRMED');
      const parsed = vehicle(response.data); if (parsed.id.toLowerCase() !== id.toLowerCase()) throw new Error('WRONG_VEHICLE');
      await same(c); if (current()) setDetail(parsed);
    } catch {
      if (current()) {
        resultScope.current = null; reviewedFilters.current = null; setResults(null); setDetail(null);
        setError('Current record could not be verified. Search again under the correct officer login. No record changes were requested.');
      }
    } finally {
      if (generation.current === run) { locked.current = false; pending.current = null; setBusy(false); }
    }
  }
  return <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">
    <Text style={s.heading}>Vehicle Records and Lookup</Text>
    {!focused || !foreground ? <Text style={s.note}>Private lookup hidden while inactive.</Text> : <>
      <Text style={s.warning}>Synthetic demonstration register only. Not an official vehicle registry, proof of registration, ownership, insurance or stolen/wanted status. A driver is not automatically an owner.</Text>
      <Text style={s.note}>Use an exact plate and an explicit country code, or an exact VIN/chassis value. Jurisdiction can narrow plate results. All filled filters must match. Case is ignored; spaces and punctuation are preserved.</Text>
      {FIELD_LABELS.map(([key, label, max]) => <View key={key}>
        <Text style={s.label}>{label}</Text>
        <TextInput style={s.input} value={fields[key]} maxLength={max} autoCorrect={false}
          autoCapitalize={key === 'countryCode' ? 'characters' : 'none'} editable={!busy}
          placeholder={key === 'countryCode' ? 'For example: GM' : label} placeholderTextColor="#bec8d5"
          onChangeText={value => change(key, value)} />
      </View>)}
      <Button title={busy ? 'Please wait...' : 'Search Demo Vehicle Records'} disabled={busy} onPress={() => { void search(); }} />
      <View style={s.spacer} /><Button title="Clear Filters and Results" disabled={busy} onPress={() => clear(true)} />
      {!!error && <Text accessibilityLiveRegion="polite" style={s.warning}>{error}</Text>}
      {detail && <View style={s.card}>
        <Text style={s.title}>Current Demo Record</Text>
        {([
          ['Plate', detail.registration_plate], ['Country code', detail.registration_country_code],
          ['Jurisdiction', detail.registration_jurisdiction], ['Make', detail.make], ['Model', detail.model],
          ['Color', detail.color], ['Stated model year', detail.model_year], ['VIN / chassis', detail.vin_or_chassis_number],
          ['Record created (server timestamp)', detail.created_at]
        ] as Array<[string, string | number | null]>).map(([label, value]) => <View key={label}>
          <Text style={s.label}>{label}</Text><Text selectable style={s.text}>{shown(value)}</Text>
        </View>)}
        <Text style={s.note}>These are stored synthetic claims, not verified vehicle facts. Viewing does not link this record to a traffic stop or person.</Text>
        <Button title="Hide Current Record" disabled={busy} onPress={() => setDetail(null)} />
      </View>}
      {results && <>
        <Text style={s.note}>{results.items.length === 0
          ? 'No matching demo records returned. This does not prove that a real vehicle is unregistered or that no other record exists.'
          : `Showing ${results.items.length} candidates at offset ${results.offset}. This is not a total registry count.`}</Text>
        {results.items.map(item => <View key={item.id} style={s.card}>
          <Text selectable style={s.title}>{item.registration_plate}</Text>
          <Text style={s.text}>Country: {item.registration_country_code}</Text>
          <Text style={s.text}>Jurisdiction: {item.registration_jurisdiction}</Text>
          <Text style={s.text}>Make / model: {shown(item.make)} / {shown(item.model)}</Text>
          <Text style={s.note}>Synthetic candidate only; review the current record separately.</Text>
          <Button title="View Current Demo Record" disabled={busy} onPress={() => { void viewCurrent(item.id); }} />
        </View>)}
        {results.offset > 0 && <><Button title="Previous Page" disabled={busy} onPress={() => { void search(Math.max(0, results.offset - 20), true); }} /><View style={s.spacer} /></>}
        {results.nextOffset !== null && <Button title="Next Page" disabled={busy} onPress={() => { void search(results.nextOffset!, true); }} />}
        {results.refinementRequired && <Text style={s.warning}>Refine the filters; the bounded search window has been reached.</Text>}
        <Text style={s.note}>Pages can shift when records are added. This screen does not save lookup history and clears local fields and results when left or backgrounded.</Text>
      </>}
      <Text style={s.note}>Read-only screen: creation, corrections and traffic-stop vehicle linking are not available here.</Text>
    </>}
  </ScrollView>;
}
const s = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, paddingBottom: 48, backgroundColor: '#202328' },
  heading: { color: '#8ec5ff', fontSize: 25, fontWeight: '700', marginBottom: 12 },
  title: { color: '#f1f4f8', fontSize: 19, fontWeight: '700', marginBottom: 10 },
  label: { color: '#f1f4f8', fontWeight: '600', marginTop: 10, marginBottom: 6 },
  input: { color: '#f7f9fc', backgroundColor: '#383e47', borderColor: '#8b97a7', borderWidth: 1, borderRadius: 8, padding: 12, marginBottom: 12 },
  card: { backgroundColor: '#303640', borderColor: '#78869a', borderWidth: 1, borderRadius: 10, padding: 14, marginVertical: 12 },
  text: { color: '#f1f4f8', lineHeight: 24 },
  note: { color: '#d5dfec', lineHeight: 22, marginVertical: 14 },
  warning: { color: '#ffe0b2', backgroundColor: '#51351f', padding: 12, lineHeight: 22, marginVertical: 14 },
  spacer: { height: 14 }
});
