// NEW FILE: Mobile/src/screens/MyShiftsScreen.tsx
// Requires appTheme.ts and GET /api/v1/roster/my-shifts; register MyShifts.
// Officer identity is server-derived, never a caller-supplied query filter.
// Online/read-only. No roster cache, writes, fake duty/attendance badges.
// Uses each assignment's saved timezone, not implicit device time.
import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import axios from 'axios';
import { appConfig } from '../config/appConfig';
import { appTheme, appStyles } from '../config/appTheme';
import { readSecureSession } from '../services/secureSessionStorage';
const C = appTheme.colors;
const LIMIT = 30;
interface Assignment {
  assignment_id: string; shift_id: string; shift_title: string;
  starts_at: string; ends_at: string; timezone_name: string;
  country_name: string; region_name: string; shift_status: string;
  assigned_at: string; assignment_reason: string; revoked_at: string | null;
  revocation_reason: string | null; division: string | null;
  location_text: string | null; notes: string | null;
}
interface Page { items: Assignment[]; total: number; limit: number; offset: number; hasMore: boolean; }
function rosterTime(value: string, zone: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'Time unavailable';
  try {
    return new Intl.DateTimeFormat('en-GB', { timeZone: zone, year: 'numeric', month: 'short',
      day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date);
  } catch { return `${date.toISOString()} (UTC; regional display unavailable)`; }
}
function Action({ title, disabled = false, onPress }: { title: string; disabled?: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [appStyles.button, pressed && !disabled && appStyles.buttonPressed, disabled && appStyles.disabledButton]}>
    <Text style={[appStyles.buttonText, disabled && appStyles.disabledButtonText]}>{title}</Text>
  </Pressable>;
}
function parsePage(v: any): Page {
  if (!v || !Array.isArray(v.items) || !Number.isSafeInteger(v.total) || v.total < 0 ||
    !Number.isInteger(v.limit) || v.limit < 1 || !Number.isInteger(v.offset) || v.offset < 0 ||
    typeof v.hasMore !== 'boolean' || v.items.length > v.limit ||
    v.hasMore !== (v.offset + v.items.length < v.total)) throw new Error('Invalid roster page.');
  const items: Assignment[] = v.items.map((r: any) => {
    if (!r || ['assignment_id','shift_id','shift_title','timezone_name','country_name','region_name',
      'shift_status','assignment_reason','starts_at','ends_at','assigned_at'].some(k => typeof r[k] !== 'string') ||
      !Number.isFinite(Date.parse(r.starts_at)) || !Number.isFinite(Date.parse(r.ends_at)) ||
      (r.revoked_at !== null && (typeof r.revoked_at !== 'string' || !Number.isFinite(Date.parse(r.revoked_at))))) {
      throw new Error('Invalid assignment response.');
    }
    for (const key of ['revocation_reason','division','location_text','notes']) {
      if (r[key] !== null && typeof r[key] !== 'string') throw new Error('Invalid assignment field.');
    }
    return { assignment_id: r.assignment_id, shift_id: r.shift_id, shift_title: r.shift_title,
      starts_at: r.starts_at, ends_at: r.ends_at, timezone_name: r.timezone_name,
      country_name: r.country_name, region_name: r.region_name, shift_status: r.shift_status,
      assigned_at: r.assigned_at, assignment_reason: r.assignment_reason, revoked_at: r.revoked_at,
      revocation_reason: r.revocation_reason, division: r.division, location_text: r.location_text, notes: r.notes };
  });
  return { items, total: v.total, limit: v.limit, offset: v.offset, hasMore: v.hasMore };
}
export default function MyShiftsScreen({ navigation }: any) {
  const [includeArchived, setIncludeArchived] = useState(false);
  const [data, setData] = useState<Page | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState('');
  const focused = useRef(false);
  const generation = useRef(0);
  const sequence = useRef(0);
  const load = useCallback(async (archived: boolean, offset: number, g: number) => {
    if (!focused.current || generation.current !== g) return;
    const seq = ++sequence.current;
    setLoading(true); setData(null); setErrorText('');
    try {
      const session = await readSecureSession('officer');
      const profile = session?.profile as { id?: string } | undefined;
      if (!session?.token || !profile?.id) throw new Error('Officer login required.');
      const token = session.token; const officerId = profile.id;
      const base = appConfig.apiBaseUrl.replace(/\/+$/, '');
      // Captured token; do not use a mutable current-account interceptor.
      const response = await axios.get(`${base}/roster/my-shifts`, {
        timeout: 15000, headers: { Authorization: `Bearer ${token}` },
        params: { includeRevoked: archived ? 'true' : 'false', limit: LIMIT, offset }
      });
      const page = parsePage(response.data);
      if (!archived && page.items.some(r => r.revoked_at !== null)) throw new Error('Unexpected archived entry in the active result.');
      const latest = await readSecureSession('officer');
      const latestProfile = latest?.profile as { id?: string } | undefined;
      if (latest?.token !== token || latestProfile?.id !== officerId || appConfig.apiBaseUrl.replace(/\/+$/, '') !== base) {
        throw new Error('Officer session or backend changed. Reopen under the correct account.');
      }
      if (!focused.current || generation.current !== g || sequence.current !== seq) return;
      setData(page);
    } catch (error: any) {
      if (!focused.current || generation.current !== g || sequence.current !== seq) return;
      setData(null);
      const status = error?.response?.status;
      setErrorText(status === 401 ? 'Officer session rejected. Sign in again.'
        : status === 403 ? 'Officer access is unavailable.'
        : error?.response?.data?.message || error?.message || 'Could not load your roster.');
    } finally {
      if (focused.current && generation.current === g && sequence.current === seq) setLoading(false);
    }
  }, []);
  useLayoutEffect(() => {
    navigation.setOptions({ title: 'My Shifts', headerStyle: { backgroundColor: C.primary }, headerTintColor: C.onPrimary });
  }, [navigation]);
  useFocusEffect(useCallback(() => {
    focused.current = true;
    const g = ++generation.current;
    setData(null); setIncludeArchived(false); setErrorText('');
    void load(false, 0, g);
    return () => {
      focused.current = false; ++generation.current; ++sequence.current;
      setData(null); setErrorText(''); setIncludeArchived(false);
    };
  }, [load]));

  return (
    <View style={appStyles.screen}>
      <ScrollView contentContainerStyle={appStyles.content}>
        <Text style={appStyles.link}>{appTheme.branding.appName}</Text>
        <Text style={appStyles.title}>My Shifts</Text>
        <Text style={appStyles.muted}>Your assignments only. Times use each record’s saved operational timezone, not your phone timezone.</Text>
        <View style={[appStyles.row, { marginVertical: 16, justifyContent: 'space-between' }]}>
          <Text style={[appStyles.body, { flex: 1 }]}>Include archived assignments</Text>
          <Switch value={includeArchived} disabled={loading} trackColor={{ false: C.disabled, true: C.primary }} thumbColor={C.onPrimary}
            onValueChange={value => { setIncludeArchived(value); void load(value, 0, generation.current); }} />
        </View>
        <Action title={loading ? 'Loading...' : 'Refresh'} disabled={loading}
          onPress={() => { void load(includeArchived, 0, generation.current); }} />
        {loading && <ActivityIndicator color={C.link} style={appStyles.spacer} />}
        {!!errorText && <Text style={appStyles.error}>{errorText}</Text>}
        {data && (
          <>
            <Text style={appStyles.muted}>{includeArchived ? 'All my assignments, including archived' : 'My unrevoked assignments'}</Text>
            <Text style={[appStyles.muted, { marginVertical: 12 }]}>
              {data.items.length ? `Showing ${data.offset + 1}-${data.offset + data.items.length} of ${data.total}` : `0 displayed of ${data.total}`}
            </Text>
            {!data.items.length && <Text style={appStyles.body}>No assignments in this result page.</Text>}
            {data.items.map(r => (
              <View key={r.assignment_id} style={appStyles.card}>
                <Text style={appStyles.cardTitle}>{r.shift_title}</Text>
                <View style={appStyles.badge}><Text style={appStyles.badgeText}>{r.revoked_at ? 'Archived / Revoked' : 'Assigned'}</Text></View>
                <Text style={appStyles.body}>Shift status: {r.shift_status}</Text>
                <Text style={appStyles.muted}>{r.country_name} · {r.region_name}</Text>
                <Text style={appStyles.muted}>Roster timezone: {r.timezone_name}</Text>
                <View style={appStyles.divider} />
                <Text style={appStyles.label}>Start</Text>
                <Text style={appStyles.value}>{rosterTime(r.starts_at, r.timezone_name)}</Text>
                <Text style={appStyles.label}>End</Text>
                <Text style={appStyles.value}>{rosterTime(r.ends_at, r.timezone_name)}</Text>
                <Text style={appStyles.body}>Assignment reason: {r.assignment_reason}</Text>
                {r.revoked_at ? (
                  <>
                    <Text style={appStyles.notice}>Revoked: {rosterTime(r.revoked_at, r.timezone_name)}</Text>
                    <Text style={appStyles.body}>Revocation reason: {r.revocation_reason || 'Not available'}</Text>
                    <Text style={appStyles.muted}>Original title/time retained. Later mutable location/instructions are not shown as historical facts.</Text>
                  </>
                ) : (
                  <>
                    <Text style={appStyles.body}>Division: {r.division || 'Not set'}</Text>
                    <Text style={appStyles.body}>Location: {r.location_text || 'Not set'}</Text>
                    <Text style={appStyles.body}>Instructions: {r.notes || 'None recorded'}</Text>
                  </>
                )}
              </View>
            ))}
            <Action title="Previous Page" disabled={loading || data.offset === 0}
              onPress={() => { void load(includeArchived, Math.max(0, data.offset - data.limit), generation.current); }} />
            <Action title="Next Page" disabled={loading || !data.hasMore}
              onPress={() => { void load(includeArchived, data.offset + data.limit, generation.current); }} />
          </>
        )}
        <Text style={appStyles.notice}>Assignment is not proof of on-duty attendance. This view requires an online connection.</Text>
        <Action title="Back" onPress={() => navigation.goBack()} />
      </ScrollView>
    </View>
  );
}

