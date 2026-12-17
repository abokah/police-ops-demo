// NEW FILE: Mobile/src/screens/AccidentSceneScreen.tsx
// Viewing/history remain read-only. Guarded navigation opens AccidentSceneEdit.
// Requires registered AccidentSceneEdit and compiled accidentSceneSaveService.
// This screen makes no save, GPS capture, photo upload or AI calls.
// Requires the tested /accident-scenes API, migration 014 and existing appTheme.
// Register AccidentScene in the CURRENT AppNavigator before phone testing.
// Route params: {incidentId}. Do not pass tokens, cached records or actor IDs.
// IncidentDetail gets its ACCIDENT-only navigation action in the next step;
// do not replace that screen with an older artifact or remove its person-link action.
// Reads use a captured officer SecureStore token with standalone axios.
// Access/role/assignment checks remain on the backend, including history pages.
// Parent-version bracket and history parent version must agree; retry READS once
// when they disagree. There are NO write retries or background polling here.
// Clear scene/history on blur, background, refresh failure and session change.
// No scene information is persisted in AsyncStorage, queues or route params.
// No offline cache: this first screen requires a reachable backend.
// NULL counts display Not recorded; explicitly recorded zero displays 0.
// Scene coordinates are separate from original incident-report coordinates.
// GPS accuracy/device time are claims, not trusted presence/time attestation.
// Only NEW scene/audit timestamptz metadata is formatted as UTC. No legacy
// incident occurrence timestamp is read or converted by this screen.
// Condition labels are CURRENT lookup labels, not historical label snapshots.
// Parent version may exceed the scene's last save version after other changes.
// Audit is transactional, not tamper-proof evidence. No automatic fault findings.
// Compile and test on the isolated database before any working-data rollout.

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import axios from 'axios';
import { appConfig } from '../config/appConfig';
import { appStyles as S, appTheme } from '../config/appTheme';
import { readSecureSession } from '../services/secureSessionStorage';

type Row = Record<string, any>;
interface Lookup { code: string; label: string; active: boolean; sort_order: number; }
interface Conditions { weather: Lookup[]; roadConditions: Lookup[]; lighting: Lookup[]; }
interface HistoryPage { incident: Row; items: Row[]; total: number; limit: number; offset: number; hasMore: boolean; }
interface Snapshot { incident: Row; scene: Row | null; canEdit: boolean; conditions: Conditions; history: HistoryPage; officerId: string; }
const PAGE_SIZE = 10;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isRecord = (v: unknown): v is Row => v !== null && typeof v === 'object' && !Array.isArray(v);
const version = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v > 0 && v <= 2147483647;
const show = (v: unknown): string => v === null || v === undefined || v === '' ? 'Not recorded' : String(v);
function utc(v: unknown): string {
  if (v === null || v === undefined) return 'Not recorded';
  const date = new Date(String(v));
  return Number.isFinite(date.getTime()) ? date.toISOString() : 'Timestamp unavailable';
}
function lookupList(v: unknown): Lookup[] {
  if (!Array.isArray(v) || v.some(r => !isRecord(r) || typeof r.code !== 'string'
    || typeof r.label !== 'string' || typeof r.active !== 'boolean' || !Number.isInteger(r.sort_order))) {
    throw new Error('Condition lookup response unavailable. Check the backend and refresh.');
  }
  if (new Set(v.map(r => r.code)).size !== v.length) throw new Error('Duplicate condition codes returned.');
  return v as Lookup[];
}
function conditionLabel(code: unknown, choices: Lookup[]): string {
  if (typeof code !== 'string') return 'Not recorded';
  const row = choices.find(r => r.code === code);
  return row ? row.label + (row.active ? '' : ' (inactive historical selection)') : `Unrecognised condition code: ${code}`;
}
function checkParent(v: unknown, incidentId: string): Row {
  if (!isRecord(v) || v.id !== incidentId || !version(v.row_version)
    || typeof v.status !== 'string' || typeof v.title !== 'string') {
    throw new Error('Incident response invalid. Check the backend and refresh.');
  }
  if (v.incident_type !== 'ACCIDENT') throw new Error('This is not an ACCIDENT incident. Return to Incident Detail.');
  return v;
}
function checkScene(v: unknown, incidentId: string, parentVersion: number): Row | null {
  if (v === null) return null;
  if (!isRecord(v) || v.incident_id !== incidentId || !version(v.incident_version)
    || !version(v.previous_incident_version) || v.incident_version !== v.previous_incident_version + 1
    || v.incident_version > parentVersion || !['MANUAL','DEVICE_GPS','NOT_RECORDED'].includes(v.location_source)) {
    throw new Error('Scene response invalid. Refresh after checking the backend.');
  }
  for (const key of ['vehicle_count','injured_count','fatality_count']) {
    if (v[key] !== null && (!Number.isInteger(v[key]) || v[key] < 0 || v[key] > 10000)) {
      throw new Error('Scene count unavailable. Check the backend response.');
    }
  }
  return v;
}
function checkHistory(v: unknown, incidentId: string, offset: number): HistoryPage {
  if (!isRecord(v) || !Array.isArray(v.items) || !Number.isSafeInteger(v.total) || v.total < 0
    || v.limit !== PAGE_SIZE || v.offset !== offset || typeof v.hasMore !== 'boolean'
    || v.items.length > PAGE_SIZE || offset + v.items.length > Math.max(v.total, offset)
    || v.hasMore !== (offset + v.items.length < v.total)) {
    throw new Error('History page/count response invalid. Check the backend and refresh.');
  }
  checkParent(v.incident, incidentId);
  if (v.items.some((r: unknown) => !isRecord(r) || typeof r.id !== 'string'
    || r.incident_id !== incidentId || !version(r.previous_version) || !version(r.new_version)
    || r.new_version !== r.previous_version + 1 || r.new_version > v.incident.row_version
    || !['ACCIDENT_SCENE_CREATED','ACCIDENT_SCENE_UPDATED'].includes(r.event_type)
    || !isRecord(r.before_data) || !isRecord(r.after_data))) {
    throw new Error('History entry response invalid. Check the backend and refresh.');
  }
  if (new Set(v.items.map((r: Row) => r.id)).size !== v.items.length) throw new Error('Duplicate history entries returned.');
  return v as HistoryPage;
}
function Control({ title, onPress, disabled = false }: { title: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [S.button, pressed && S.buttonPressed, disabled && S.disabledButton]}>
    <Text style={[S.buttonText, disabled && S.disabledButtonText]}>{title}</Text>
  </Pressable>;
}
function Value({ label, value }: { label: string; value: unknown }) {
  return <View><Text style={S.label}>{label}</Text><Text style={S.value}>{show(value)}</Text></View>;
}
function officerLabel(id: unknown, ownId: string): string {
  return id === ownId ? 'Your officer account' : 'Officer identity retained in protected audit';
}
function SceneValues({ scene, conditions }: { scene: Row; conditions: Conditions }) {
  if (!Object.keys(scene).length) return <Text style={S.muted}>No previous scene record.</Text>;
  const source = scene.location_source === 'MANUAL' ? 'Manual location (not a device GPS capture)'
    : scene.location_source === 'DEVICE_GPS' ? 'Device GPS claim (unverified)'
    : scene.location_source === 'NOT_RECORDED' ? 'Not recorded' : 'Source unavailable';
  const values: Array<[string, unknown]> = [
    ['Road name',scene.road_name], ['Weather',conditionLabel(scene.weather_code, conditions.weather)],
    ['Road condition',conditionLabel(scene.road_condition_code, conditions.roadConditions)],
    ['Lighting',conditionLabel(scene.lighting_code, conditions.lighting)],
    ['Vehicles',scene.vehicle_count], ['Injured people (officer observation)',scene.injured_count],
    ['Fatalities (officer observation)',scene.fatality_count], ['Circumstances',scene.circumstances],
    ['Scene notes',scene.scene_notes], ['Scene location source',source], ['Scene location text',scene.scene_location_text],
    ['Scene latitude',scene.scene_latitude], ['Scene longitude',scene.scene_longitude],
    ['Reported GPS accuracy (metres)',scene.scene_accuracy_meters],
    ['Device-reported time claim (UTC, unverified)',utc(scene.device_reported_at)],
    ['Server location receipt time (UTC)',utc(scene.location_recorded_at)]
  ];
  return <>{values.map(([label,value]) => <Value key={label} label={label} value={value} />)}</>;
}

export default function AccidentSceneScreen({ route, navigation }: any) {
  const rawId = route?.params?.incidentId;
  const incidentId = typeof rawId === 'string' && UUID.test(rawId) ? rawId.toLowerCase() : '';
  const [snapshot,setSnapshot] = useState<Snapshot | null>(null);
  const [loading,setLoading] = useState(false);
  const [errorText,setErrorText] = useState('');
  const [expandedId,setExpandedId] = useState<string | null>(null);
  const [entering,setEntering] = useState(false);
  const sessionToken = useRef<string | null>(null);
  const loadedApiBase = useRef<string | null>(null);
  const navigationMarker = useRef<number | null>(null);
  const generation = useRef(0);
  const routeFocused = useRef(false);
  const foreground = useRef(AppState.currentState === null || AppState.currentState === 'active');
  const loadMarker = useRef<number | null>(null);
  const current = useCallback((g: number) => routeFocused.current && foreground.current && generation.current === g, []);

  const load = useCallback(async (offset: number, g: number): Promise<void> => {
    if (!current(g) || loadMarker.current === g) return;
    loadMarker.current = g;
    sessionToken.current = null; loadedApiBase.current = null;
    setLoading(true); setSnapshot(null); setExpandedId(null); setErrorText('');
    try {
      if (!incidentId) throw new Error('Missing or invalid incident reference. Return to Incident Detail.');
      const session = await readSecureSession('officer');
      const profile = session?.profile as { id?: string } | undefined;
      if (!session?.token || !profile?.id || !UUID.test(profile.id)) throw new Error('Officer login required. Return to login.');
      if (!current(g)) return;
      const token = session.token;
      const officerId = profile.id.toLowerCase();
      const apiBase = appConfig.apiBaseUrl.trim().replace(/\/+$/, '');
      const client = axios.create({ baseURL: apiBase, timeout: 15000,
        headers: { Authorization: `Bearer ${token}` } });
      const base = `/accident-scenes/${incidentId}`;
      let result: Snapshot | null = null;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        if (!current(g)) return;
        const first = await client.get(base);
        const firstParent = checkParent(first.data?.incident, incidentId);
        if (!current(g)) return;
        const [lookups,history] = await Promise.all([
          client.get('/accident-scenes/lookups'), client.get(`${base}/history`, { params: { limit: PAGE_SIZE, offset } })
        ]);
        if (!current(g)) return;
        const last = await client.get(base);
        const lastParent = checkParent(last.data?.incident, incidentId);
        const page = checkHistory(history.data, incidentId, offset);
        if (firstParent.row_version !== lastParent.row_version || page.incident.row_version !== lastParent.row_version) continue;
        if (typeof last.data?.canEdit !== 'boolean') throw new Error('Incident editing state unavailable.');
        const conditions: Conditions = { weather: lookupList(lookups.data?.weather),
          roadConditions: lookupList(lookups.data?.roadConditions), lighting: lookupList(lookups.data?.lighting) };
        result = { incident: lastParent, scene: checkScene(last.data.scene, incidentId, lastParent.row_version),
          canEdit: last.data.canEdit, conditions, history: page, officerId };
        break;
      }
      if (!result) throw new Error('Incident changed while loading. Refresh and review it again.');
      const latest = await readSecureSession('officer');
      const latestProfile = latest?.profile as { id?: string } | undefined;
      if (latest?.token !== token || latestProfile?.id?.toLowerCase() !== officerId) {
        throw new Error('Officer session changed. Return to your officer area and refresh.');
      }
      if (apiBase !== appConfig.apiBaseUrl.trim().replace(/\/+$/, '')) throw new Error('API configuration changed. Refresh under the intended officer/database.');
      if (current(g)) { sessionToken.current = token; loadedApiBase.current = apiBase; setSnapshot(result); }
    } catch (e: any) {
      if (!current(g)) return;
      sessionToken.current = null; loadedApiBase.current = null;
      setSnapshot(null);
      const status = e?.response?.status;
      setErrorText(status === 401 ? 'Officer session rejected. Log in again.'
        : status === 403 || status === 404 ? 'Incident not found or current officer access is unavailable.'
        : status === 503 ? 'Accident service unavailable. Check the intended database and migration 014; do not apply it blindly.'
        : e?.response ? 'Could not load accident information. Check connectivity and backend configuration, then refresh.'
        : e?.message || 'Could not load accident information. This screen has no offline cache.');
    } finally {
      if (loadMarker.current === g) loadMarker.current = null;
      if (current(g)) setLoading(false);
    }
  }, [current,incidentId]);

  useFocusEffect(useCallback(() => {
    routeFocused.current = true;
    const g = ++generation.current;
    sessionToken.current = null; loadedApiBase.current = null; navigationMarker.current = null; setEntering(false);
      setSnapshot(null); setExpandedId(null); setErrorText(''); setLoading(false);
    if (foreground.current) void load(0,g);
    return () => {
      routeFocused.current = false; ++generation.current;
      sessionToken.current = null; loadedApiBase.current = null; navigationMarker.current = null; setEntering(false);
      setSnapshot(null); setExpandedId(null); setErrorText(''); setLoading(false);
    };
  }, [load]));
  useEffect(() => {
    const listener = AppState.addEventListener('change', state => {
      const active = state === 'active';
      if (foreground.current === active) return;
      foreground.current = active;
      const g = ++generation.current;
      sessionToken.current = null; loadedApiBase.current = null; navigationMarker.current = null; setEntering(false);
      setSnapshot(null); setExpandedId(null); setErrorText(''); setLoading(false);
      if (active && routeFocused.current) void load(0,g);
    });
    return () => listener.remove();
  }, [load]);

  async function openEditor() {
    const g = generation.current;
    const token = sessionToken.current, apiBase = loadedApiBase.current, officerId = snapshot?.officerId;
    if (!snapshot || loading || navigationMarker.current !== null || loadMarker.current === g
      || !token || !apiBase || !officerId || !current(g)) return;
    navigationMarker.current = g; setEntering(true); setErrorText('');
    try {
      const session = await readSecureSession('officer');
      const profile = session?.profile as { id?: string } | undefined;
      if (!current(g)) return;
      if (session?.token !== token || profile?.id?.toLowerCase() !== officerId
        || sessionToken.current !== token || apiBase !== appConfig.apiBaseUrl.trim().replace(/\/+$/, '')) {
        throw new Error('Officer session or API configuration changed. Refresh before opening the editor.');
      }
      const response = await axios.get(`${apiBase}/accident-scenes/${incidentId}`, {
        timeout: 15000, headers: { Authorization: `Bearer ${token}` }
      });
      checkParent(response.data?.incident,incidentId);
      if (typeof response.data?.canEdit !== 'boolean') throw new Error('Current accident access could not be verified.');
      const latest = await readSecureSession('officer');
      const latestProfile = latest?.profile as { id?: string } | undefined;
      if (!current(g)) return;
      if (latest?.token !== token || latestProfile?.id?.toLowerCase() !== officerId
        || sessionToken.current !== token || apiBase !== appConfig.apiBaseUrl.trim().replace(/\/+$/, '')) {
        throw new Error('Officer session or API configuration changed. Refresh under the correct officer.');
      }
      // Editor loads afresh. No cached body, version, token or actor in params.
      // Readable locked incidents can contain owned recovery; canEdit must NOT
      // block all navigation. New edits stay independently locked by the API.
      navigation.navigate('AccidentSceneEdit',{ incidentId });
    } catch (e: any) {
      if (!current(g)) return;
      sessionToken.current = null; loadedApiBase.current = null;
      setSnapshot(null); setExpandedId(null);
      const status = e?.response?.status;
      setErrorText(status === 401 ? 'Officer session rejected. Log in again.'
        : status === 403 || status === 404 ? 'Incident not found or current officer access is unavailable.'
        : e?.response ? 'Could not verify current access. Check connectivity/configuration and refresh.'
        : e?.message || 'Could not open the editor. Refresh under the correct officer.');
    } finally {
      if (navigationMarker.current === g) navigationMarker.current = null;
      if (current(g)) setEntering(false);
    }
  }
  const refresh = (offset = 0) => {
    if (!loading && navigationMarker.current === null && current(generation.current)) void load(offset,generation.current);
  };
  const page = snapshot?.history;
  const locked = snapshot?.incident.status === 'APPROVED' || snapshot?.incident.status === 'CLOSED';
  return <View style={S.screen}>
    <ScrollView contentContainerStyle={S.content}>
      <Text style={S.title}>Accident Scene</Text>
      <Text style={S.notice}>Online scene viewing/history. Reviewed changes and protected save recovery open in a separate screen. No background retries or queue sync.</Text>
      <Control title={loading ? 'Loading...' : 'Refresh Current Scene'} disabled={loading || entering} onPress={() => refresh(0)} />
      {(loading || entering) && <ActivityIndicator color={appTheme.colors.link} />}
      {!!errorText && <Text style={S.error}>{errorText}</Text>}
      {snapshot && <>
        <View style={S.card}>
          <Value label="Incident" value={snapshot.incident.title} />
          <Value label="Incident number" value={snapshot.incident.incident_number} />
          <Value label="Status" value={snapshot.incident.status} />
          <Value label="Current parent record version" value={snapshot.incident.row_version} />
          <Text style={S.notice}>{locked ? 'Approved/closed: accident scene editing is locked, even for admins.'
            : snapshot.canEdit ? 'Reviewed editing is available in the separate editor; this viewing screen remains read-only.'
            : 'The backend reports scene editing is unavailable.'}</Text>
          <Text style={S.muted}>Edits use the CURRENT parent version, not the last scene-save version. The server checks every request. Original-receipt recovery never implicitly reopens a record.</Text>
          <View style={S.spacer} />
          <Control title={entering ? 'Checking Current Access...' : 'Edit Scene / Recover Save'}
            disabled={loading || entering} onPress={() => { void openEditor(); }} />
          <Text style={S.muted}>New edits stay locked when approved/closed. This entry can still open protected original-request recovery after current access is verified.</Text>
        </View>
        <Control title="View / Add Showcase Photos" disabled={loading || entering} onPress={() => navigation.navigate('AccidentPhotos', { incidentId })} />
        <Text style={S.sectionTitle}>Current Scene Observations</Text>
        {!snapshot.scene ? <Text style={S.body}>No structured scene record has been saved for this accident.</Text> :
          <View style={S.card}>
            <SceneValues scene={snapshot.scene} conditions={snapshot.conditions} />
            <Value label="Last scene save at parent version" value={snapshot.scene.incident_version} />
            <Value label="Original creator" value={officerLabel(snapshot.scene.created_by_officer_id,snapshot.officerId)} />
            <Value label="Last scene editor" value={officerLabel(snapshot.scene.updated_by_officer_id,snapshot.officerId)} />
            <Value label="Last change reason" value={snapshot.scene.last_change_reason} />
            <Value label="Scene created (UTC)" value={utc(snapshot.scene.created_at)} />
            <Value label="Scene updated (UTC)" value={utc(snapshot.scene.updated_at)} />
          </View>}
        <Text style={S.muted}>Scene location is separate from the original incident report. Counts are officer observations, not medical certification. Not recorded is different from zero.</Text>
        <Text style={S.sectionTitle}>Scene History</Text>
        <Text style={S.muted}>Current lookup labels are shown; history preserves condition codes, not historical label wording. Audit storage is not a tamper-proof evidence archive.</Text>
        {page && <>
          <Text style={S.body}>{page.items.length ? `Showing ${page.offset + 1}-${page.offset + page.items.length} of ${page.total}`
            : page.total === 0 ? 'No scene history yet.' : `No entries on this page. Total: ${page.total}. Return to the first page.`}</Text>
          {page.items.map(item => <View key={item.id} style={S.card}>
            <Text style={S.cardTitle}>{item.event_type === 'ACCIDENT_SCENE_CREATED' ? 'Scene created' : 'Scene corrected'}</Text>
            <Value label="Parent version change" value={`${item.previous_version} to ${item.new_version}`} />
            <Value label="Change reason" value={item.change_reason} />
            <Value label="Editor" value={officerLabel(item.edited_by_officer_id,snapshot.officerId)} />
            <Value label="Recorded (UTC)" value={utc(item.created_at)} />
            <Control title={expandedId === item.id ? 'Hide Before / After' : 'Show Before / After'} onPress={() => setExpandedId(expandedId === item.id ? null : item.id)} />
            {expandedId === item.id && <>
              <Text style={S.cardTitle}>Before</Text><SceneValues scene={item.before_data} conditions={snapshot.conditions} />
              <Text style={S.cardTitle}>After</Text><SceneValues scene={item.after_data} conditions={snapshot.conditions} />
            </>}
          </View>)}
          <Control title="Previous History Page" disabled={loading || entering || page.offset === 0} onPress={() => refresh(Math.max(0,page.offset - PAGE_SIZE))} />
          <Control title="Next History Page" disabled={loading || entering || !page.hasMore} onPress={() => refresh(page.offset + PAGE_SIZE)} />
        </>}
        <Text style={S.sectionTitle}>Upcoming Features</Text>
        <Text style={S.muted}>The separate editor supports reviewed observations, manual/not-recorded location and retaining existing GPS claims. Live device GPS capture is next. Offline drafting, secure photos and supervised AI are separate work. No automatic fault determination.</Text>
      </>}
      <View style={S.spacer} /><Control title="Back to Incident" onPress={() => navigation.goBack()} />
    </ScrollView>
  </View>;
}
