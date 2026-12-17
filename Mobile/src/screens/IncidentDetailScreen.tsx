// Complete replacement: Mobile/src/screens/IncidentDetailScreen.tsx
// Requires latest incidentRoutes.ts and migrations 008/009.
// Uses existing navigation registration; no App.tsx change is needed here.
// No five-second polling: refresh on focus or explicitly, never rebase drafts.
// Title/description/location text editing; staged linked-person role/notes
// editing/removal; admin assignment/revocation; status and edit histories.
// Preserves Add Linked Person navigation from the current user-supplied file.
// Adds ACCIDENT-only AccidentScene navigation; register that route first.
// Scene viewing is read-only and remains available for approved/closed records
// when the backend authorizes access. The scene API additionally requires 014.
// Captured SecureStore token is used with standalone axios, not a mutable
// interceptor. Blur clears displayed data and invalidates pending UI results.
// Local session checks are defensive UI checks, not backend authorization.

import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, Button, Modal, ScrollView,
  StyleSheet, Text, TextInput, View
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { useFocusEffect } from '@react-navigation/native';
import axios from 'axios';
import { appConfig } from '../config/appConfig';
import { readSecureSession } from '../services/secureSessionStorage';

const ROLE_OPTIONS = ['REPORTER', 'WITNESS', 'VICTIM', 'SUSPECT', 'DRIVER', 'OTHER'];
type Action = 'details' | 'party' | 'remove' | 'assign' | 'revoke';
interface Snapshot {
  incident: any;
  history: any[];
  parties: any[];
  assignments: any[];
  edits: any[];
  officers: any[];
  isAdmin: boolean;
}
interface Editor {
  action: Action;
  version: number;
  targetId: string;
  label: string;
  title: string;
  description: string;
  locationText: string;
  role: string;
  notes: string;
  officerId: string;
  reason: string;
  blocked: boolean;
}
function officerName(row: any): string {
  return `${row.first_name || ''} ${row.last_name || ''}`.trim() || 'Unnamed officer';
}
function actorName(row: any, prefix: string): string {
  return `${row[`${prefix}_first_name`] || ''} ${row[`${prefix}_last_name`] || ''}`.trim() || 'Unknown officer';
}
function arrayData(value: unknown): any[] {
  if (!Array.isArray(value)) throw new Error('The server returned an invalid list.');
  return value;
}
function validVersion(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}
function clientFor(token: string) {
  return axios.create({
    baseURL: appConfig.apiBaseUrl.replace(/\/$/, ''), timeout: 15000,
    headers: { Authorization: `Bearer ${token}` }
  });
}

export default function IncidentDetailScreen({ route, navigation }: any) {
  const incidentId = typeof route?.params?.incidentId === 'string' ? route.params.incidentId : '';
  const [data, setData] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [notice, setNotice] = useState('');
  const [editor, setEditor] = useState<Editor | null>(null);
  const generation = useRef(0);
  const focused = useRef(false);
  const loadGeneration = useRef<number | null>(null);
  const savingRef = useRef(false);
  const confirmingRef = useRef(false);
  const sessionToken = useRef<string | null>(null);
  const editorToken = useRef<string | null>(null);
  const editorRef = useRef<Editor | null>(null);
  editorRef.current = editor;
  const current = (g: number) => focused.current && generation.current === g;

  const loadAll = useCallback(async (g: number): Promise<boolean> => {
    if (!focused.current || generation.current !== g || loadGeneration.current === g) return false;
    loadGeneration.current = g;
    setLoading(true);
    setErrorText('');
    // Remove old records while refreshing. A failed refresh cannot leave
    // stale records enabled for editing.
    setData(null);
    try {
      if (!incidentId) throw new Error('Missing incident reference. Go back and open the incident again.');
      const session = await readSecureSession('officer');
      if (!session?.token) throw new Error('Officer login required. Return to login and sign in.');
      const token = session.token;
      const client = clientFor(token);
      const base = `/incidents/${incidentId}`;
      let snapshot: Snapshot | null = null;
      // Bracket the section reads with version reads. If any coordinated
      // write happened during loading, retry READS once, never retry writes.
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const first = await client.get(base);
        if (first.data?.id !== incidentId || !validVersion(first.data?.row_version)) {
          throw new Error('Incident version unavailable. Check the backend and migration 008.');
        }
        const [history, parties, assignments, edits, officers] = await Promise.all([
          client.get(`${base}/history`), client.get(`${base}/parties`),
          client.get(`${base}/assignments`), client.get(`${base}/edit-history`),
          client.get('/incidents/assignment-officers').catch((error: any) => {
            // This admin-only endpoint also verifies whether assignment
            // controls may be shown. Backend still checks every mutation.
            if (error?.response?.status === 403) return null;
            throw error;
          })
        ]);
        const last = await client.get(base);
        if (last.data?.id !== incidentId || !validVersion(last.data?.row_version)) {
          throw new Error('Invalid incident response. Refresh after checking the backend.');
        }
        if (first.data.row_version !== last.data.row_version) continue;
        snapshot = {
          incident: last.data,
          history: arrayData(history.data), parties: arrayData(parties.data),
          assignments: arrayData(assignments.data), edits: arrayData(edits.data),
          officers: officers ? arrayData(officers.data) : [], isAdmin: officers !== null
        };
        break;
      }
      if (!snapshot) throw new Error('Incident changed while loading. Refresh and review it again.');
      const latest = await readSecureSession('officer');
      if (latest?.token !== token) throw new Error('Officer session changed. Return to your officer area and refresh.');
      if (!focused.current || generation.current !== g) return false;
      sessionToken.current = token;
      setData(snapshot);
      return true;
    } catch (error: any) {
      if (!focused.current || generation.current !== g) return false;
      sessionToken.current = null;
      setData(null);
      const status = error?.response?.status;
      setErrorText(status === 401 ? 'Officer session rejected. Log in again.'
        : status === 404 ? 'Incident not found or access is no longer available.'
        : error?.response?.data?.message || error?.message || 'Could not load incident information.');
      return false;
    } finally {
      if (loadGeneration.current === g) loadGeneration.current = null;
      if (focused.current && generation.current === g) setLoading(false);
    }
  }, [incidentId]);

  useFocusEffect(useCallback(() => {
    focused.current = true;
    const g = ++generation.current;
    setData(null); setEditor(null); setNotice(''); setErrorText('');
    sessionToken.current = null; editorToken.current = null;
    confirmingRef.current = false;
    setSaving(savingRef.current);
    void loadAll(g);
    return () => {
      focused.current = false;
      ++generation.current;
      sessionToken.current = null; editorToken.current = null;
      confirmingRef.current = false;
      setData(null); setEditor(null); setNotice(''); setErrorText('');
    };
  }, [loadAll]));

  const busy = loading || saving;
  const locked = data?.incident.status === 'APPROVED' || data?.incident.status === 'CLOSED';
  const mayEdit = !!data && !locked && data.incident.can_edit === true && validVersion(data.incident.row_version);

  // Shared navigation guard: prevent concurrent person-link/scene navigation.
  const linkNavigationRef = useRef(false);

  // Existing Add Linked Person action retained from the supplied current file.
  async function openPersonLink() {
    if (
      !data || !mayEdit || busy || savingRef.current ||
      editorRef.current || confirmingRef.current ||
      linkNavigationRef.current
    ) return;

    const g = generation.current;
    const reviewedVersion = data.incident.row_version;
    linkNavigationRef.current = true;

    try {
      const session = await readSecureSession('officer');
      if (!current(g)) return;

      const profile = session?.profile as
        { id?: string } | undefined;

      if (
        !session || session.token !== sessionToken.current ||
        !profile?.id
      ) {
        Alert.alert(
          'Session changed',
          'Refresh under the correct officer before linking a person.'
        );
        return;
      }

      navigation.navigate('IncidentPersonLink', {
        incidentId,
        expectedVersion: reviewedVersion,
        officerId: profile.id
      });
    } catch {
      Alert.alert(
        'Could not open lookup',
        'Check your officer session and protected device storage.'
      );
    } finally {
      linkNavigationRef.current = false;
    }
  }

  async function openAccidentScene() {
    if (
      !data || data.incident.incident_type !== 'ACCIDENT' ||
      !validVersion(data.incident.row_version) || busy || savingRef.current ||
      loadGeneration.current === generation.current || editorRef.current ||
      confirmingRef.current || linkNavigationRef.current
    ) return;

    const g = generation.current;
    linkNavigationRef.current = true;
    try {
      const session = await readSecureSession('officer');
      if (!current(g) || loadGeneration.current === g || savingRef.current ||
        editorRef.current || confirmingRef.current) return;
      const profile = session?.profile as { id?: string } | undefined;
      if (!session || session.token !== sessionToken.current || !profile?.id) {
        setData(null); sessionToken.current = null; editorToken.current = null;
        setErrorText('Officer session changed. Refresh under the correct officer before opening the accident scene.');
        return;
      }
      // Pass only the record reference. The scene screen fetches its own
      // authorized current parent, scene and history; no cached data/token.
      navigation.navigate('AccidentScene', { incidentId });
    } catch {
      if (current(g)) Alert.alert('Could not open accident scene',
        'Check your officer session and protected device storage.');
    } finally {
      linkNavigationRef.current = false;
    }
  }

  function refresh() {
    if (savingRef.current || editorRef.current || confirmingRef.current) return;
    setNotice('');
    void loadAll(generation.current);
  }
  function closeEditor() {
    if (savingRef.current || confirmingRef.current) return;
    setEditor(null); editorToken.current = null;
  }
  function openEditor(action: Action, target?: any) {
    if (!data || busy || savingRef.current || loadGeneration.current === generation.current || editorRef.current) return;
    if (!validVersion(data.incident.row_version) || !sessionToken.current) return;
    if (['details', 'party', 'remove'].includes(action) && !mayEdit) {
      Alert.alert('Locked', 'An admin must reopen this incident before it can be edited.'); return;
    }
    if (['assign', 'revoke'].includes(action) && !data.isAdmin) return;
    editorToken.current = sessionToken.current;
    setEditor({
      action, version: data.incident.row_version,
      targetId: target?.id || '',
      label: action === 'revoke'
        ? `${target?.assigned_officer_first_name || ''} ${target?.assigned_officer_last_name || ''}`.trim()
        : target ? `${target.first_name || ''} ${target.last_name || ''}`.trim() : data.incident.title,
      title: data.incident.title || '', description: data.incident.description || '',
      locationText: data.incident.location_text || '', role: target?.role || 'OTHER',
      notes: target?.notes || '', officerId: '', reason: '', blocked: false
    });
  }
  function field(key: 'title' | 'description' | 'locationText' | 'role' | 'notes' | 'officerId' | 'reason', value: string) {
    setEditor(previous => previous ? { ...previous, [key]: value } : previous);
  }
  function confirmSave() {
    const draft = editorRef.current;
    if (!draft || draft.blocked || busy || savingRef.current || confirmingRef.current) return;
    const reason = draft.reason.trim();
    if (reason.length < 5 || reason.length > 2000) {
      Alert.alert('Reason required', 'Enter an actual reason of 5-2000 characters.'); return;
    }
    if (draft.action === 'details' && (
      draft.title.trim().length < 3 || draft.title.trim().length > 200 ||
      draft.description.trim().length < 5 || draft.description.trim().length > 10000 ||
      draft.locationText.trim().length < 3 || draft.locationText.trim().length > 500)) {
      Alert.alert('Check details', 'Title: 3-200 characters. Description: 5-10000. Location: 3-500.'); return;
    }
    if (draft.action === 'assign' && !draft.officerId) {
      Alert.alert('Officer required', 'Select an officer.'); return;
    }
    if (draft.action === 'party' && (!draft.role || draft.notes.length > 2000)) {
      Alert.alert('Check linked person', 'Select a role and keep notes within 2000 characters.'); return;
    }
    const frozen = { ...draft, reason };
    const token = editorToken.current;
    const g = generation.current;
    confirmingRef.current = true;
    Alert.alert('Confirm incident change',
      draft.action === 'remove'
        ? 'Remove this person’s link to the incident? Their person record will remain, and the removal reason will be recorded.'
        : draft.action === 'revoke'
        ? 'Revoke this assignment? Assignment-based access will end. Original reporting officers and admins keep their independent access.'
        : 'Save this change and its reason using the displayed incident version?',
      [
        { text: 'Cancel', style: 'cancel', onPress: () => { confirmingRef.current = false; } },
        { text: 'Confirm', style: draft.action === 'remove' || draft.action === 'revoke' ? 'destructive' : 'default',
          onPress: () => {
            confirmingRef.current = false;
            if (current(g) && editorRef.current && token) void save(frozen, token, g);
          } }
      ], { cancelable: false });
  }
  async function save(draft: Editor, token: string, g: number) {
    if (!current(g) || savingRef.current) return;
    savingRef.current = true; setSaving(true); setNotice('');
    try {
      const session = await readSecureSession('officer');
      if (!current(g)) return;
      if (session?.token !== token || sessionToken.current !== token) {
        setData(null); setEditor(null); sessionToken.current = null;
        setErrorText('Officer session changed. Refresh under the correct officer before editing.'); return;
      }
      const client = clientFor(token);
      const common = { expectedVersion: draft.version, changeReason: draft.reason };
      const base = `/incidents/${incidentId}`;
      if (draft.action === 'details') {
        await client.patch(`${base}/details`, { ...common, title: draft.title.trim(),
          description: draft.description.trim(), locationText: draft.locationText.trim() });
      } else if (draft.action === 'party') {
        await client.patch(`/incidents/parties/${draft.targetId}`, { ...common, role: draft.role, notes: draft.notes.trim() || null });
      } else if (draft.action === 'remove') {
        // axios DELETE sends JSON only through the data option.
        await client.delete(`/incidents/parties/${draft.targetId}`, { data: common });
      } else if (draft.action === 'assign') {
        await client.post(`${base}/assignments`, { officerId: draft.officerId,
          expectedVersion: draft.version, assignmentReason: draft.reason });
      } else {
        await client.post(`${base}/assignments/${draft.targetId}/revoke`, {
          expectedVersion: draft.version, revocationReason: draft.reason });
      }
      if (!current(g)) return;
      setEditor(null); editorToken.current = null;
      const refreshed = await loadAll(g);
      if (current(g)) setNotice(refreshed
        ? 'Change saved. The incident and histories have been refreshed.'
        : 'The server confirmed the change, but refresh failed. Refresh before making another change.');
    } catch (error: any) {
      if (!current(g)) return;
      const status = error?.response?.status;
      if (status === 401 || status === 403 || status === 404) {
        setData(null); setEditor(null); sessionToken.current = null; editorToken.current = null;
        setErrorText(status === 401 ? 'Officer session rejected. Log in again.'
          : error?.response?.data?.message || 'Access is unavailable. Refresh or return to your officer area.');
      } else if (status === 400) {
        Alert.alert('Check the form', error?.response?.data?.message || 'Check the fields and reason.');
      } else {
        // Preserve original draft/version; block retry after conflict or
        // uncertain delivery. Cancel, refresh, inspect history, then review
        // a NEW draft. Never refresh the version and resend automatically.
        setEditor(previous => previous ? { ...previous, blocked: true } : previous);
        Alert.alert(status === 409 ? 'Change blocked' : 'Change not confirmed',
          (error?.response?.data?.message || 'No successful response was confirmed.') +
          '\nCancel this form, refresh, and check current details/history before trying again.');
      }
    } finally {
      savingRef.current = false;
      if (focused.current) setSaving(false);
    }
  }

  const actionTitles: Record<Action, string> = {
    details: 'Edit Incident Details', party: 'Edit Linked Person',
    remove: 'Remove Linked Person', assign: 'Assign Officer', revoke: 'Revoke Assignment'
  };
  const inputDisabled = busy || !!editor?.blocked;
  const activeOfficerIds = new Set(data?.assignments.filter(a => !a.revoked_at).map(a => a.officer_id) || []);
  const availableOfficers = data?.officers.filter(o => !activeOfficerIds.has(o.id)) || [];
  const roleChoices = Array.from(new Set([editor?.role || 'OTHER', ...ROLE_OPTIONS]));

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.heading}>Incident Detail</Text>
        {busy && <ActivityIndicator style={styles.spacer} />}
        {!!errorText && <Text style={styles.error}>{errorText}</Text>}
        {!!notice && <Text style={styles.notice}>{notice}</Text>}
        <Button title={loading ? 'Refreshing...' : 'Refresh Now'} onPress={refresh}
          disabled={busy || editor !== null} />
        {!data && !loading && !errorText && <Text style={styles.value}>Open or refresh the incident to load its details.</Text>}
        {data && (
          <>
            {[
              ['Title', data.incident.title], ['Status', data.incident.status],
              ['Type', data.incident.incident_type], ['Description', data.incident.description],
              ['Location', data.incident.location_text], ['Occurred At', data.incident.occurred_at],
              ['Review Notes', data.incident.review_notes || 'No review notes yet'],
              ['Rejection Reason', data.incident.rejection_reason || 'N/A'],
              ['Last Updated By', actorName(data.incident, 'updated_by')],
              ['Updater Police ID', data.incident.updated_by_police_id || 'N/A'],
              ['Record Version', String(data.incident.row_version)]
            ].map(([label, value]) => (
              <View key={label}>
                <Text style={styles.label}>{label}</Text>
                <Text style={styles.value}>{value == null ? 'N/A' : String(value)}</Text>
              </View>
            ))}
            <Text style={styles.notice}>
              {locked
                ? 'Read-only: approved or closed. An admin must reopen this incident in Incident Review before details or linked people can be edited.'
                : 'Edits require a reason and the displayed record version. The server verifies your access for each change.'}
            </Text>
            <Button title="Edit Incident Details" onPress={() => openEditor('details')}
              disabled={busy || !mayEdit} />

            {data.incident.incident_type === 'ACCIDENT' && (
              <>
                <Text style={styles.sectionHeading}>Accident Scene</Text>
                <Button title="View Accident Scene / History"
                  onPress={() => { void openAccidentScene(); }}
                  disabled={busy || editor !== null} />
                <Text style={styles.helper}>
                  Read-only scene observations and history. Authorized viewing remains available while approved or closed; editing stays locked.
                </Text>
              </>
            )}

            <Text style={styles.sectionHeading}>Linked People</Text>
            <Button
              title="Add Linked Person"
              onPress={() => { void openPersonLink(); }}
              disabled={busy || !mayEdit}
            />
            <View style={styles.spacer} />
            {!data.parties.length && <Text>No linked people</Text>}
            {data.parties.map(party => (
              <View key={party.id} style={styles.card}>
                <Text style={styles.cardTitle}>{`${party.first_name || ''} ${party.last_name || ''}`.trim() || 'Linked person'}</Text>
                <Text>National ID: {party.national_id_number || 'N/A'}</Text>
                <Text>Driver License: {party.driver_license_number || 'N/A'}</Text>
                <Text>Phone: {party.primary_phone || 'N/A'}</Text>
                <Text>City: {party.city || 'N/A'}</Text>
                <Text>Role: {party.role}</Text>
                <Text>Notes: {party.notes || 'None'}</Text>
                <View style={styles.spacer} />
                <Button title="Edit Role / Notes" onPress={() => openEditor('party', party)} disabled={busy || !mayEdit} />
                <View style={styles.spacer} />
                <Button title="Remove Linked Person" onPress={() => openEditor('remove', party)}
                  disabled={busy || !mayEdit} color="#B00020" />
              </View>
            ))}

            <Text style={styles.sectionHeading}>Officer Assignments</Text>
            {data.isAdmin && (
              <>
                <Button title="Assign Officer" onPress={() => openEditor('assign')}
                  disabled={busy || !availableOfficers.length} />
                <Text style={styles.helper}>
                  Assignment is access management, not narrative editing. Admins may assign or revoke even while a record is locked; editing remains locked.
                </Text>
              </>
            )}
            {!data.assignments.length && <Text>No assignments recorded</Text>}
            {data.assignments.map(assignment => (
              <View key={assignment.id} style={styles.card}>
                <Text style={styles.cardTitle}>
                  {`${assignment.assigned_officer_first_name || ''} ${assignment.assigned_officer_last_name || ''}`.trim() || 'Assigned officer'}
                </Text>
                <Text>Police ID: {assignment.assigned_officer_police_id || 'N/A'}</Text>
                <Text>Status: {assignment.revoked_at ? 'Revoked' : 'Active'}</Text>
                <Text>Assigned By: {assignment.assigned_by_police_id || 'N/A'}</Text>
                <Text>Assignment Reason: {assignment.assignment_reason}</Text>
                <Text>Assigned At: {assignment.assigned_at}</Text>
                {assignment.revoked_at && (
                  <>
                    <Text>Revoked By: {assignment.revoked_by_police_id || 'N/A'}</Text>
                    <Text>Revocation Reason: {assignment.revocation_reason}</Text>
                    <Text>Revoked At: {assignment.revoked_at}</Text>
                  </>
                )}
                {data.isAdmin && !assignment.revoked_at && (
                  <>
                    <View style={styles.spacer} />
                    <Button title="Revoke Assignment" onPress={() => openEditor('revoke', assignment)}
                      disabled={busy} color="#B00020" />
                  </>
                )}
              </View>
            ))}

            <Text style={styles.sectionHeading}>Status History</Text>
            {!data.history.length && <Text>No status history yet</Text>}
            {data.history.map(item => (
              <View key={item.id} style={styles.card}>
                <Text style={styles.cardTitle}>{item.status}</Text>
                <Text>Updated By: {actorName(item, 'updated_by')}</Text>
                <Text>Police ID: {item.updated_by_police_id || 'N/A'}</Text>
                <Text>Review Notes: {item.review_notes || 'None'}</Text>
                <Text>Rejection Reason: {item.rejection_reason || 'None'}</Text>
                <Text>At: {item.created_at}</Text>
              </View>
            ))}

            <Text style={styles.sectionHeading}>Detail / Linked-Person Edit History</Text>
            {!data.edits.length && <Text>No edits recorded by the new editing routes yet.</Text>}
            {data.edits.map(item => (
              <View key={String(item.id)} style={styles.card}>
                <Text style={styles.cardTitle}>{changeLabel(item.change_type)}</Text>
                <Text>Edited By: {actorName(item, 'edited_by')}</Text>
                <Text>Police ID: {item.edited_by_police_id || 'N/A'}</Text>
                <Text>Reason: {item.change_reason}</Text>
                <Text>Version: {item.previous_version} → {item.new_version}</Text>
                <Text>Before: {auditSummary(item.before_data)}</Text>
                <Text>After: {auditSummary(item.after_data)}</Text>
                <Text>At: {item.created_at}</Text>
              </View>
            ))}
          </>
        )}
        <View style={styles.spacer} />
        <Button title="Back" onPress={() => navigation.goBack()} disabled={saving} />
      </ScrollView>

      <Modal visible={editor !== null} transparent animationType="fade" onRequestClose={closeEditor}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            {editor && (
              <ScrollView keyboardShouldPersistTaps="handled">
                <Text style={styles.cardTitle}>{actionTitles[editor.action]}</Text>
                {!!editor.label && <Text>{editor.label}</Text>}
                <Text>Reviewed incident version: {editor.version}</Text>
                {editor.blocked && (
                  <Text style={styles.error}>This draft cannot be retried. Cancel, refresh, check the current record and history, then open a new form.</Text>
                )}
                {editor.action === 'details' && (
                  <>
                    <Text style={styles.label}>Title</Text>
                    <TextInput style={styles.input} value={editor.title} onChangeText={v => field('title', v)}
                      maxLength={200} editable={!inputDisabled} />
                    <Text style={styles.label}>Description</Text>
                    <TextInput style={[styles.input, styles.multiline]} value={editor.description}
                      onChangeText={v => field('description', v)} maxLength={10000} multiline editable={!inputDisabled} />
                    <Text style={styles.label}>Location Text</Text>
                    <TextInput style={styles.input} value={editor.locationText} onChangeText={v => field('locationText', v)}
                      maxLength={500} editable={!inputDisabled} />
                    <Text style={styles.helper}>This form does not alter original GPS, occurrence time, incident type, reporter, or status.</Text>
                  </>
                )}
                {editor.action === 'party' && (
                  <>
                    <Text style={styles.label}>Role</Text>
                    <View style={styles.pickerWrapper}>
                      <Picker selectedValue={editor.role} enabled={!inputDisabled}
                        onValueChange={v => field('role', String(v))}>
                        {roleChoices.map(role => <Picker.Item key={role} label={role} value={role} />)}
                      </Picker>
                    </View>
                    <Text style={styles.label}>Notes</Text>
                    <TextInput style={[styles.input, styles.multiline]} value={editor.notes}
                      onChangeText={v => field('notes', v)} maxLength={2000} multiline editable={!inputDisabled} />
                    <Text style={styles.helper}>Choosing a role does not save it. Confirm the form to submit. The server checks that the selected role is active.</Text>
                  </>
                )}
                {editor.action === 'assign' && (
                  <>
                    <Text style={styles.label}>Officer</Text>
                    <View style={styles.pickerWrapper}>
                      <Picker selectedValue={editor.officerId} enabled={!inputDisabled}
                        onValueChange={v => field('officerId', String(v))}>
                        <Picker.Item label="Select an officer" value="" />
                        {availableOfficers.map(officer => (
                          <Picker.Item key={officer.id} label={`${officerName(officer)} — ${officer.police_id || 'No police ID'}`}
                            value={officer.id} />
                        ))}
                      </Picker>
                    </View>
                  </>
                )}
                {editor.action === 'remove' && <Text style={styles.notice}>Only the relationship will be removed. The person’s record remains.</Text>}
                {editor.action === 'revoke' && <Text style={styles.notice}>Revocation removes assignment-based access. It does not remove independent admin or original-reporter access.</Text>}
                <Text style={styles.label}>Actual Reason (5–2000 characters)</Text>
                <TextInput style={[styles.input, styles.multiline]} value={editor.reason}
                  onChangeText={v => field('reason', v)} placeholder="Explain this change"
                  maxLength={2000} multiline editable={!inputDisabled} />
                <Button title={saving ? 'Saving...' : 'Review and Confirm'} onPress={confirmSave} disabled={inputDisabled} />
                <View style={styles.spacer} />
                <Button title="Cancel / Discard Form" onPress={closeEditor} disabled={saving} />
                <Text style={styles.helper}>The app will not automatically retry a conflicting or unconfirmed change.</Text>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

function changeLabel(type: string): string {
  const labels: Record<string, string> = {
    DETAILS_UPDATED: 'Incident details updated', PARTY_ADDED: 'Person linked',
    PARTY_UPDATED: 'Linked person updated', PARTY_REMOVED: 'Person link removed'
  };
  return labels[type] || 'Incident edit';
}
function auditSummary(value: any): string {
  if (!value || typeof value !== 'object') return 'No values';
  const labels: Record<string, string> = {
    title: 'Title', description: 'Description', location_text: 'Location', role: 'Role', notes: 'Notes'
  };
  const parts = Object.keys(labels).filter(key => Object.prototype.hasOwnProperty.call(value, key))
    .map(key => `${labels[key]}: ${value[key] == null || value[key] === '' ? 'None' : String(value[key])}`);
  // Do not expose raw person references as names, or invent names for links
  // that were removed. The reference is retained in backend history.
  if (Object.prototype.hasOwnProperty.call(value, 'person_id')) parts.unshift('Person reference retained in audit');
  return parts.length ? parts.join('\n') : 'No values / relationship absent';
}
const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: { padding: 20, paddingBottom: 40 },
  heading: { fontSize: 24, fontWeight: '700', marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', marginTop: 12, color: '#555' },
  value: { fontSize: 17, marginTop: 4 },
  sectionHeading: { fontSize: 20, fontWeight: '700', marginTop: 24, marginBottom: 12 },
  card: { borderWidth: 1, borderColor: '#DDD', borderRadius: 10, padding: 12, marginTop: 12, backgroundColor: '#F8F9FA' },
  cardTitle: { fontSize: 18, fontWeight: '700', marginBottom: 8 },
  spacer: { height: 16 },
  notice: { color: '#805500', marginVertical: 12 },
  error: { color: '#B00020', marginVertical: 12 },
  helper: { color: '#666', fontSize: 13, marginVertical: 12 },
  input: { borderWidth: 1, borderColor: '#CCC', borderRadius: 8, padding: 12, marginTop: 6, marginBottom: 12 },
  multiline: { minHeight: 100, textAlignVertical: 'top' },
  pickerWrapper: { borderWidth: 1, borderColor: '#CCC', borderRadius: 8, marginTop: 6, backgroundColor: '#FFF' },
  modalBackdrop: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: 'rgba(0,0,0,0.5)' },
  modalCard: { maxHeight: '85%', backgroundColor: '#FFF', borderRadius: 12, padding: 20 }
});
