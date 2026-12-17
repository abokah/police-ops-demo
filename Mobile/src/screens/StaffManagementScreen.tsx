// NEW FILE: Mobile/src/screens/StaffManagementScreen.tsx
// Requires appTheme.ts, migration 011, /api/v1/staff; register StaffManagement.
// ADMIN checks are server-side. No staff cache, automatic edit retries,
// credential/role edits, shifts, fake duty badges or photographs.
import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import axios from 'axios';
import { appConfig } from '../config/appConfig';
import { appTheme, appStyles, darkInputProps } from '../config/appTheme';
import { readSecureSession } from '../services/secureSessionStorage';

const C = appTheme.colors;
const LIMIT = 30;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FIELDS = [
  { key: 'firstName', column: 'first_name', label: 'First Name', max: 200 },
  { key: 'lastName', column: 'last_name', label: 'Last Name', max: 200 },
  { key: 'badgeNumber', column: 'badge_number', label: 'Badge Number', max: 100 },
  { key: 'rank', column: 'rank', label: 'Rank', max: 100 },
  { key: 'division', column: 'division', label: 'Division', max: 200 }
] as const;
type FieldKey = typeof FIELDS[number]['key'];
interface Officer {
  id: string; police_id: string; role: string; profile_version: number;
  first_name: string | null; last_name: string | null; badge_number: string | null;
  rank: string | null; division: string | null; updated_at: string;
}
interface History {
  id: string; change_reason: string; previous_version: number; new_version: number;
  before_data: Record<string, unknown>; after_data: Record<string, unknown>;
  edited_by_police_id: string; created_at: string;
}
interface Page<T> { items: T[]; total: number; limit: number; offset: number; hasMore: boolean; }
interface Context { token: string; officerId: string; base: string; }
interface Draft {
  original: Officer; context: Context; values: Record<FieldKey, string>;
  reason: string; blocked: boolean;
}
function officerName(o: Officer) { return `${o.first_name || ''} ${o.last_name || ''}`.trim() || 'Name not set'; }
function initials(o: Officer) { return `${o.first_name?.charAt(0) || ''}${o.last_name?.charAt(0) || ''}`.toUpperCase() || 'OP'; }
function pageLabel<T>(p: Page<T>) { return p.items.length ? `${p.offset + 1}-${p.offset + p.items.length} of ${p.total}` : `0 displayed of ${p.total}`; }
function auditText(v: Record<string, unknown>) {
  return FIELDS.filter(f => Object.prototype.hasOwnProperty.call(v, f.column))
    .map(f => `${f.label}: ${v[f.column] == null || v[f.column] === '' ? 'Not set' : String(v[f.column])}`).join('\n') || 'No changed fields';
}
class ScopeError extends Error {}
async function capture(): Promise<Context> {
  const session = await readSecureSession('officer');
  const profile = session?.profile as { id?: string } | undefined;
  if (!session?.token || !profile?.id || !uuid.test(profile.id)) throw new ScopeError('Officer login required.');
  return { token: session.token, officerId: profile.id, base: appConfig.apiBaseUrl.replace(/\/+$/, '') };
}
async function assertScope(c: Context) {
  const now = await capture();
  if (now.token !== c.token || now.officerId !== c.officerId || now.base !== c.base) throw new ScopeError('Officer session or backend changed. Reopen the admin area.');
}
function clientFor(c: Context) {
  return axios.create({ baseURL: c.base, timeout: 15000, headers: { Authorization: `Bearer ${c.token}` } });
}

function parseOfficer(v: any): Officer {
  if (!v || typeof v.id !== 'string' || !uuid.test(v.id) || typeof v.police_id !== 'string' ||
    typeof v.role !== 'string' || typeof v.updated_at !== 'string' || !Number.isInteger(v.profile_version) || v.profile_version < 1 ||
    Object.prototype.hasOwnProperty.call(v, 'password_hash')) throw new Error('Invalid or restricted staff response. Check the backend.');
  const text = (key: string): string | null => {
    if (v[key] === null) return null;
    if (typeof v[key] !== 'string') throw new Error('Invalid profile field response.');
    return v[key];
  };
  return { id: v.id.toLowerCase(), police_id: v.police_id, role: v.role, profile_version: v.profile_version,
    first_name: text('first_name'), last_name: text('last_name'), badge_number: text('badge_number'),
    rank: text('rank'), division: text('division'), updated_at: v.updated_at };
}
function parsePage<T>(v: any, parser: (item: any) => T): Page<T> {
  if (!v || !Array.isArray(v.items) || !Number.isSafeInteger(v.total) || v.total < 0 ||
    !Number.isInteger(v.limit) || v.limit < 1 || !Number.isInteger(v.offset) || v.offset < 0 ||
    typeof v.hasMore !== 'boolean' || v.items.length > v.limit ||
    v.hasMore !== (v.offset + v.items.length < v.total)) throw new Error('Invalid pagination response.');
  return { items: v.items.map(parser), total: v.total, limit: v.limit, offset: v.offset, hasMore: v.hasMore };
}
function parseHistory(v: any): History {
  if (!v || !['string', 'number'].includes(typeof v.id) || typeof v.change_reason !== 'string' ||
    !Number.isInteger(v.previous_version) || v.previous_version < 1 ||
    !Number.isInteger(v.new_version) || v.new_version !== v.previous_version + 1 ||
    typeof v.created_at !== 'string' || !v.before_data || !v.after_data ||
    typeof v.before_data !== 'object' || typeof v.after_data !== 'object' ||
    Array.isArray(v.before_data) || Array.isArray(v.after_data)) throw new Error('Invalid profile history.');
  return { id: String(v.id), change_reason: v.change_reason, previous_version: v.previous_version,
    new_version: v.new_version, before_data: v.before_data || {}, after_data: v.after_data || {},
    edited_by_police_id: v.edited_by_police_id || 'Not available', created_at: v.created_at };
}
function Action({ title, onPress, disabled = false, secondary = false }: {
  title: string; onPress: () => void; disabled?: boolean; secondary?: boolean;
}) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} onPress={onPress} disabled={disabled}
    style={({ pressed }) => [appStyles.button, secondary && appStyles.secondaryButton,
      pressed && !disabled && !secondary && appStyles.buttonPressed, disabled && appStyles.disabledButton]}>
    <Text style={[appStyles.buttonText, disabled && appStyles.disabledButtonText]}>{title}</Text>
  </Pressable>;
}
export default function StaffManagementScreen({ navigation }: any) {
  const [query, setQuery] = useState('');
  const [directory, setDirectory] = useState<Page<Officer> | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [profile, setProfile] = useState<Officer | null>(null);
  const [history, setHistory] = useState<Page<History> | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [notice, setNotice] = useState('');
  const focused = useRef(false);
  const generation = useRef(0);
  const readSequence = useRef(0);
  const savingRef = useRef(false);
  const confirmingRef = useRef(false);
  const scope = useRef<Context | null>(null);
  const directoryRequest = useRef({ q: '', offset: 0 });
  const draftRef = useRef<Draft | null>(null);
  draftRef.current = draft;
  const current = (g: number) => focused.current && generation.current === g;
  const busy = loading || saving;

  function clearData() {
    setDirectory(null); setProfile(null); setHistory(null); setDraft(null); scope.current = null;
  }
  function readError(error: any) {
    clearData();
    const status = error?.response?.status;
    if (error instanceof ScopeError || status === 401 || status === 403) {
      setSelectedId(null); setQuery(''); directoryRequest.current = { q: '', offset: 0 };
    }
    setErrorText(status === 401 ? 'Officer session rejected. Sign in again.'
      : status === 403 ? 'Admin access required.'
      : error?.response?.data?.message || error?.message || 'Could not load staff.');
  }
  const loadDirectory = useCallback(async (q: string, offset: number, g: number) => {
    if (!focused.current || generation.current !== g || savingRef.current) return;
    const seq = ++readSequence.current;
    setLoading(true); setErrorText(''); setNotice('');
    setSelectedId(null); setProfile(null); setHistory(null); setDirectory(null); scope.current = null;
    try {
      const c = await capture();
      const response = await clientFor(c).get('/staff', { params: { q: q.trim(), limit: LIMIT, offset } });
      const page = parsePage(response.data, parseOfficer);
      await assertScope(c);
      if (!focused.current || generation.current !== g || readSequence.current !== seq) return;
      scope.current = c; directoryRequest.current = { q: q.trim(), offset: page.offset };
      setDirectory(page);
    } catch (error: any) {
      if (focused.current && generation.current === g && readSequence.current === seq) readError(error);
    } finally {
      if (focused.current && generation.current === g && readSequence.current === seq) setLoading(false);
    }
  }, []);
  async function loadProfile(id: string, offset: number, g: number): Promise<boolean> {
    if (!current(g)) return false;
    const seq = ++readSequence.current;
    setLoading(true); setErrorText(''); setProfile(null); setHistory(null); setSelectedId(id);
    try {
      const c = scope.current || await capture();
      await assertScope(c);
      const client = clientFor(c);
      let result: { officer: Officer; history: Page<History> } | null = null;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const first = parseOfficer((await client.get(`/staff/${id}`)).data);
        const events = parsePage((await client.get(`/staff/${id}/history`, { params: { limit: LIMIT, offset } })).data, parseHistory);
        const last = parseOfficer((await client.get(`/staff/${id}`)).data);
        if (first.id !== id || last.id !== id) throw new Error('Unexpected officer reference.');
        if (first.profile_version !== last.profile_version) continue;
        result = { officer: last, history: events }; break;
      }
      if (!result) throw new Error('Profile changed while loading. Refresh and review.');
      await assertScope(c);
      if (!current(g) || readSequence.current !== seq) return false;
      scope.current = c; setProfile(result.officer); setHistory(result.history); return true;
    } catch (error: any) {
      if (current(g) && readSequence.current === seq) readError(error);
      return false;
    } finally { if (current(g) && readSequence.current === seq) setLoading(false); }
  }
  useLayoutEffect(() => {
    navigation.setOptions({ title: selectedId ? 'Officer Profile' : 'Staff Management',
      headerStyle: { backgroundColor: C.primary }, headerTintColor: C.onPrimary });
  }, [navigation, selectedId]);
  useFocusEffect(useCallback(() => {
    focused.current = true;
    const g = ++generation.current;
    clearData(); setQuery(''); setSelectedId(null); setErrorText(''); setNotice('');
    confirmingRef.current = false; setSaving(savingRef.current);
    if (!savingRef.current) void loadDirectory('', 0, g);
    else { setLoading(false); setNotice('A previous change is completing. Refresh when ready.'); }
    return () => {
      focused.current = false; ++generation.current; ++readSequence.current;
      clearData(); setQuery(''); setSelectedId(null); setErrorText(''); setNotice(''); confirmingRef.current = false;
    };
  }, [loadDirectory]));

  function openEditor() {
    if (!profile || !scope.current || busy || savingRef.current || draftRef.current) return;
    const values = {} as Record<FieldKey, string>;
    FIELDS.forEach(f => { values[f.key] = profile[f.column] || ''; });
    setDraft({ original: { ...profile }, context: { ...scope.current }, values, reason: '', blocked: false });
    setNotice('');
  }
  function closeEditor() { if (!savingRef.current && !confirmingRef.current) setDraft(null); }
  function payloadFor(d: Draft) {
    const reason = d.reason.trim();
    if (reason.length < 5 || reason.length > 2000) throw new Error('Enter an actual reason of 5-2000 characters.');
    const body: Record<string, unknown> = { expectedVersion: d.original.profile_version, changeReason: reason };
    let changes = 0;
    for (const f of FIELDS) {
      const raw = d.values[f.key];
      // Preserve unchanged legacy fields instead of silently normalizing them.
      if (raw === (d.original[f.column] || '')) continue;
      const next = raw.trim() || null;
      if (next === d.original[f.column]) continue;
      if (next && next.length > f.max) throw new Error(`${f.label} exceeds ${f.max} characters.`);
      body[f.key] = next; changes += 1;
    }
    if (!changes) throw new Error('Change at least one profile field before saving.');
    return body;
  }
  function confirmSave() {
    const d = draftRef.current;
    if (!d || d.blocked || busy || savingRef.current || confirmingRef.current) return;
    let body: Record<string, unknown>;
    try { body = payloadFor(d); }
    catch (error: any) { Alert.alert('Check profile edit', error.message); return; }
    const frozen: Draft = { ...d, original: { ...d.original }, values: { ...d.values }, context: { ...d.context } };
    const g = generation.current;
    confirmingRef.current = true;
    Alert.alert('Save officer profile?', 'Profile fields and your reason will be recorded using the displayed version. Police ID, role and password stay unchanged.', [
      { text: 'Cancel', style: 'cancel', onPress: () => { confirmingRef.current = false; } },
      { text: 'Save Profile', onPress: () => {
        confirmingRef.current = false;
        if (current(g) && draftRef.current) void saveProfile(frozen, body, g);
      } }
    ], { cancelable: false });
  }
  async function saveProfile(d: Draft, body: Record<string, unknown>, g: number) {
    if (!current(g) || savingRef.current) return;
    savingRef.current = true; setSaving(true); setNotice('');
    try {
      await assertScope(d.context);
      if (!current(g)) return;
      const response = await clientFor(d.context).patch(`/staff/${d.original.id}`, body);
      const saved = parseOfficer(response.data);
      if (saved.id !== d.original.id || saved.profile_version !== d.original.profile_version + 1) throw new Error('Unexpected save response. Refresh profile/history before retrying.');
      await assertScope(d.context);
      if (!current(g)) return;
      setDraft(null);
      const refreshed = await loadProfile(saved.id, 0, g);
      if (current(g)) setNotice(refreshed ? 'Profile saved. Current values and history refreshed.'
        : 'Server confirmed the save, but refresh failed. Refresh before another change.');
    } catch (error: any) {
      if (!current(g)) return;
      let sameScope = true;
      try { await assertScope(d.context); } catch { sameScope = false; }
      if (!current(g)) return;
      const status = error?.response?.status;
      if (!sameScope || status === 401 || status === 403 || status === 404) {
        clearData(); setSelectedId(null); setQuery('');
        setErrorText(!sameScope ? 'Officer session changed. The old draft was not reused under another account.'
          : status === 401 ? 'Officer session rejected. Sign in again.'
          : error?.response?.data?.message || 'Staff access unavailable.');
      } else if (status === 400) {
        Alert.alert('Check profile fields', error?.response?.data?.message || 'Check fields and reason.');
      } else {
        setDraft(previous => previous ? { ...previous, blocked: true } : previous);
        Alert.alert(status === 409 ? 'Profile changed or update blocked' : 'Save not confirmed',
          (error?.response?.data?.message || error?.message || 'No successful save was confirmed.') +
          '\nCancel, refresh profile/history, and review before a new attempt.');
      }
    } finally { savingRef.current = false; if (focused.current) setSaving(false); }
  }
  function refresh() {
    if (busy || savingRef.current || draftRef.current || confirmingRef.current) return;
    setNotice('');
    if (selectedId) void loadProfile(selectedId, 0, generation.current);
    else void loadDirectory(directoryRequest.current.q, directoryRequest.current.offset, generation.current);
  }
  return (
    <View style={appStyles.screen}>
      <ScrollView contentContainerStyle={appStyles.content} keyboardShouldPersistTaps="handled">
        <Text style={appStyles.link}>{appTheme.branding.appName}</Text>
        <Text style={appStyles.title}>{selectedId ? 'Officer Profile' : 'Staff Management'}</Text>
        {busy && <ActivityIndicator color={C.link} style={appStyles.spacer} />}
        {!!errorText && <Text style={appStyles.error}>{errorText}</Text>}
        {!!notice && <Text style={appStyles.notice}>{notice}</Text>}
        <Action title={loading ? 'Loading...' : 'Refresh'} onPress={refresh} disabled={busy || draft !== null} secondary />
        {!selectedId && (
          <>
            <Text style={appStyles.label}>Name, Police ID, Badge, Rank or Division</Text>
            <TextInput {...darkInputProps} style={appStyles.input} value={query} maxLength={200}
              onChangeText={setQuery} editable={!busy && draft === null} placeholder="Search staff" />
            <Action title="Search Staff" disabled={busy || draft !== null}
              onPress={() => { void loadDirectory(query, 0, generation.current); }} />
            {directory && (
              <>
                <Text style={appStyles.muted}>Applied search: {directoryRequest.current.q || 'All staff'}</Text>
                <Text style={styles.pageLabel}>Showing {pageLabel(directory)}</Text>
                {!directory.items.length && <Text style={appStyles.muted}>No officers in this result page. Adjust the search or return to the first page.</Text>}
                {directory.items.map(o => (
                  <View key={o.id} style={appStyles.card}>
                    <View style={styles.personRow}>
                      <View style={styles.smallAvatar}><Text style={styles.avatarText}>{initials(o)}</Text></View>
                      <View style={styles.personText}>
                        <Text style={appStyles.cardTitle}>{officerName(o)}</Text>
                        <Text style={appStyles.muted}>Police ID: {o.police_id}</Text>
                        <Text style={appStyles.muted}>Role: {o.role.replace(/_/g, ' ')}</Text>
                      </View>
                    </View>
                    <Text style={appStyles.body}>Rank: {o.rank || 'Not set'}</Text>
                    <Text style={appStyles.body}>Division: {o.division || 'Not set'}</Text>
                    <View style={appStyles.spacer} />
                    <Action title="Open Profile" disabled={busy || draft !== null}
                      onPress={() => { setNotice(''); void loadProfile(o.id, 0, generation.current); }} />
                  </View>
                ))}
                <Action title="Previous Staff Page" secondary disabled={busy || directory.offset === 0}
                  onPress={() => { void loadDirectory(directoryRequest.current.q, Math.max(0, directory.offset - directory.limit), generation.current); }} />
                <Action title="Next Staff Page" secondary disabled={busy || !directory.hasMore}
                  onPress={() => { void loadDirectory(directoryRequest.current.q, directory.offset + directory.limit, generation.current); }} />
              </>
            )}
          </>
        )}
        {selectedId && (
          <Action title="Back to Staff Directory" secondary disabled={busy || draft !== null}
            onPress={() => { setNotice(''); void loadDirectory(directoryRequest.current.q, directoryRequest.current.offset, generation.current); }} />
        )}
        {profile && (
          <>
            <View style={styles.profileHero}>
              <View style={styles.largeAvatar}><Text style={styles.largeInitials}>{initials(profile)}</Text></View>
              <Text style={styles.officerName}>{officerName(profile)}</Text>
              <Text style={appStyles.muted}>Police ID: {profile.police_id}</Text>
              <View style={appStyles.badge}><Text style={appStyles.badgeText}>{profile.role.replace(/_/g, ' ')}</Text></View>
              <Text style={appStyles.muted}>Profile version: {profile.profile_version}</Text>
            </View>
            <View style={appStyles.card}>
              <Text style={appStyles.cardTitle}>Officer Information</Text>
              {FIELDS.map(f => (
                <View key={f.key} style={styles.fieldRow}>
                  <Text style={appStyles.label}>{f.label}</Text>
                  <Text style={appStyles.body}>{profile[f.column] || 'Not set'}</Text>
                </View>
              ))}
              <Text style={appStyles.muted}>Updated: {profile.updated_at}</Text>
            </View>
            <Text style={appStyles.muted}>Police ID and account role are read-only. This editor does not change login credentials.</Text>
            <View style={appStyles.spacer} />
            <Action title="Edit Profile" onPress={openEditor} disabled={busy || draft !== null || !scope.current} />
            <Text style={appStyles.sectionTitle}>Profile Edit History</Text>
            {history && (
              <>
                <Text style={styles.pageLabel}>Showing {pageLabel(history)}</Text>
                {!history.items.length && <Text style={appStyles.muted}>No profile edits in this history page.</Text>}
                {history.items.map(h => (
                  <View key={h.id} style={appStyles.card}>
                    <Text style={appStyles.cardTitle}>Version {h.previous_version} → {h.new_version}</Text>
                    <Text style={appStyles.body}>Reason: {h.change_reason}</Text>
                    <Text style={appStyles.muted}>Edited by police ID: {h.edited_by_police_id}</Text>
                    <Text style={appStyles.muted}>Recorded: {h.created_at}</Text>
                    <View style={appStyles.divider} />
                    <Text style={appStyles.label}>Before</Text>
                    <Text style={appStyles.body}>{auditText(h.before_data)}</Text>
                    <View style={appStyles.spacer} />
                    <Text style={appStyles.label}>After</Text>
                    <Text style={appStyles.body}>{auditText(h.after_data)}</Text>
                  </View>
                ))}
                <Action title="Previous History Page" secondary disabled={busy || history.offset === 0 || draft !== null}
                  onPress={() => { void loadProfile(profile.id, Math.max(0, history.offset - history.limit), generation.current); }} />
                <Action title="Next History Page" secondary disabled={busy || !history.hasMore || draft !== null}
                  onPress={() => { void loadProfile(profile.id, history.offset + history.limit, generation.current); }} />
              </>
            )}
          </>
        )}
        <Text style={appStyles.notice}>Profile management only. Account/security changes, shift scheduling and shift assignments are separate work.</Text>
        <Action title="Back to Admin Console" secondary disabled={saving}
          onPress={() => { if (!confirmingRef.current) navigation.goBack(); }} />
      </ScrollView>
      <Modal visible={draft !== null} transparent animationType="fade" onRequestClose={closeEditor}>
        <View style={appStyles.modalBackdrop}>
          <View style={appStyles.modalCard}>
            {draft && (
              <ScrollView keyboardShouldPersistTaps="handled">
                <Text style={appStyles.title}>Edit Officer Profile</Text>
                <Text style={appStyles.body}>{officerName(draft.original)}</Text>
                <Text style={appStyles.muted}>Police ID: {draft.original.police_id} (read-only)</Text>
                <Text style={appStyles.muted}>Role: {draft.original.role} (read-only)</Text>
                <Text style={appStyles.notice}>Reviewed profile version: {draft.original.profile_version}</Text>
                {draft.blocked && <Text style={appStyles.error}>This draft is blocked. Cancel, refresh profile/history, and review a new draft. Its version will not be silently replaced.</Text>}
                {FIELDS.map(f => (
                  <View key={f.key}>
                    <Text style={appStyles.label}>{f.label}</Text>
                    <TextInput {...darkInputProps} style={appStyles.input} value={draft.values[f.key]}
                      maxLength={f.max} editable={!busy && !draft.blocked}
                      onChangeText={value => setDraft(previous => previous ? {
                        ...previous, values: { ...previous.values, [f.key]: value }
                      } : previous)} />
                  </View>
                ))}
                <Text style={appStyles.label}>Actual Change Reason (5-2000 characters)</Text>
                <TextInput {...darkInputProps} style={[appStyles.input, appStyles.inputMultiline]}
                  value={draft.reason} maxLength={2000} multiline editable={!busy && !draft.blocked}
                  placeholder="Explain this profile change"
                  onChangeText={value => setDraft(previous => previous ? { ...previous, reason: value } : previous)} />
                <Text style={appStyles.muted}>Blank editable fields become not set. Only changed fields are submitted. No account/security settings are changed.</Text>
                <View style={appStyles.spacer} />
                <Action title={saving ? 'Saving...' : 'Review and Save Profile'} onPress={confirmSave} disabled={busy || draft.blocked} />
                <Action title="Cancel / Discard Draft" onPress={closeEditor} disabled={saving} secondary />
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}
const styles = StyleSheet.create({
  pageLabel: { color: C.muted, marginVertical: 12, fontSize: 14 },
  personRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  personText: { flex: 1, marginLeft: 12 },
  smallAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.input,
    borderWidth: 1, borderColor: C.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: C.text, fontSize: 17, fontWeight: '700' },
  profileHero: { alignItems: 'center', paddingVertical: 20 },
  largeAvatar: { width: 88, height: 88, borderRadius: 44, backgroundColor: C.input,
    borderWidth: 2, borderColor: C.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  largeInitials: { color: C.text, fontSize: 28, fontWeight: '700' },
  officerName: { color: C.text, fontSize: 21, fontWeight: '700', marginBottom: 8 },
  fieldRow: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.border, marginBottom: 8 }
});

