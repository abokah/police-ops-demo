// NEW FILE: Mobile/src/screens/AssignedIncidentsScreen.tsx
// Requires latest incidentRoutes.ts and existing IncidentDetail route.
// Online only. Focus refreshes; blur clears records. No cached access grants.
import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Button, FlatList, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import axios from 'axios';
import { appConfig } from '../config/appConfig';
import { readSecureSession } from '../services/secureSessionStorage';

interface IncidentItem {
  id: string; title: string; status: string;
  incident_type: string; location_text: string; occurred_at: string | null;
}
function clientFor(token: string) {
  return axios.create({
    baseURL: appConfig.apiBaseUrl.replace(/\/$/, ''), timeout: 15000,
    headers: { Authorization: `Bearer ${token}` }
  });
}
export default function AssignedIncidentsScreen({ navigation }: any) {
  const [items, setItems] = useState<IncidentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [opening, setOpening] = useState<string | null>(null);
  const [errorText, setErrorText] = useState('');
  const focused = useRef(false);
  const generation = useRef(0);
  const loadingGeneration = useRef<number | null>(null);
  const openingRef = useRef(false);
  const listToken = useRef<string | null>(null);

  const load = useCallback(async (g: number) => {
    if (!focused.current || generation.current !== g || loadingGeneration.current === g) return;
    loadingGeneration.current = g;
    setLoading(true); setLoaded(false); setItems([]); setErrorText(''); listToken.current = null;
    try {
      const session = await readSecureSession('officer');
      if (!session?.token) throw new Error('Officer login required. Return to login.');
      const token = session.token;
      const response = await clientFor(token).get('/incidents/assigned');
      if (!Array.isArray(response.data) || response.data.some((item: any) =>
        !item || typeof item.id !== 'string' || typeof item.title !== 'string' || typeof item.status !== 'string')) {
        throw new Error('Invalid assigned-incidents response. Check the backend.');
      }
      const latest = await readSecureSession('officer');
      if (latest?.token !== token) throw new Error('Officer session changed. Refresh under the correct officer.');
      if (!focused.current || generation.current !== g) return;
      listToken.current = token; setItems(response.data); setLoaded(true);
    } catch (error: any) {
      if (!focused.current || generation.current !== g) return;
      setItems([]); setLoaded(false); listToken.current = null;
      setErrorText(error?.response?.status === 401 ? 'Officer session rejected. Log in again.'
        : error?.response?.data?.message || error?.message || 'Could not load assigned incidents.');
    } finally {
      if (loadingGeneration.current === g) loadingGeneration.current = null;
      if (focused.current && generation.current === g) setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    focused.current = true;
    const g = ++generation.current;
    setItems([]); setLoaded(false); setErrorText(''); setOpening(null); listToken.current = null;
    void load(g);
    return () => {
      focused.current = false; ++generation.current; listToken.current = null;
      setItems([]); setLoaded(false); setErrorText('');
    };
  }, [load]));

  async function open(item: IncidentItem) {
    if (!focused.current || loading || loadingGeneration.current === generation.current || openingRef.current || !listToken.current) return;
    const token = listToken.current;
    const g = generation.current;
    openingRef.current = true; setOpening(item.id); setErrorText('');
    try {
      const session = await readSecureSession('officer');
      if (!focused.current || generation.current !== g) return;
      if (session?.token !== token) throw new Error('Officer session changed. Refresh the list.');
      // A former list row does not authorize access after revocation.
      const response = await clientFor(token).get(`/incidents/${item.id}`);
      if (response.data?.id !== item.id) throw new Error('Invalid incident response. Refresh the list.');
      const latest = await readSecureSession('officer');
      if (latest?.token !== token) throw new Error('Officer session changed. Refresh the list.');
      if (!focused.current || generation.current !== g) return;
      // Detail screen independently reloads and checks server authorization.
      navigation.navigate('IncidentDetail', { incidentId: item.id });
    } catch (error: any) {
      if (!focused.current || generation.current !== g) return;
      setItems([]); setLoaded(false); listToken.current = null;
      setErrorText(error?.response?.status === 404 ? 'Incident unavailable or access removed. Refresh your assigned list.'
        : error?.response?.status === 401 ? 'Officer session rejected. Log in again.'
        : error?.response?.data?.message || error?.message || 'Could not open this incident.');
    } finally {
      openingRef.current = false;
      if (focused.current) setOpening(null);
    }
  }
  const busy = loading || opening !== null;
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Assigned Incidents</Text>
      <Text style={styles.helper}>Active assignments for your officer account. Your submitted incidents remain in My Incidents. An online connection is required.</Text>
      <Button title={loading ? 'Loading...' : 'Refresh'} disabled={busy}
        onPress={() => { if (!openingRef.current) void load(generation.current); }} />
      {busy && <ActivityIndicator style={styles.indicator} />}
      {!!errorText && <Text style={styles.error}>{errorText}</Text>}
      <FlatList data={items} keyExtractor={item => item.id} contentContainerStyle={styles.list}
        ListEmptyComponent={loaded && !loading && !errorText ? <Text>No active incident assignments for your officer account.</Text> : undefined}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.title}>{item.title}</Text>
            <Text>Status: {item.status}</Text>
            <Text>Type: {item.incident_type || 'N/A'}</Text>
            <Text>Location: {item.location_text || 'N/A'}</Text>
            <Text>Occurred At: {item.occurred_at || 'N/A'}</Text>
            {(item.status === 'APPROVED' || item.status === 'CLOSED') &&
              <Text style={styles.lock}>Read-only until an admin reopens the incident.</Text>}
            <View style={{ height: 12 }} />
            <Button title={opening === item.id ? 'Checking access...' : 'Open Incident'} disabled={busy}
              onPress={() => { void open(item); }} />
          </View>
        )} />
      <Button title="Back" onPress={() => navigation.goBack()} disabled={opening !== null} />
    </View>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  heading: { fontSize: 24, fontWeight: '700', marginBottom: 12 },
  helper: { color: '#666', marginBottom: 16 },
  indicator: { marginVertical: 12 },
  error: { color: '#B00020', marginVertical: 12 },
  list: { paddingTop: 16, paddingBottom: 24 },
  card: { borderWidth: 1, borderColor: '#DDD', borderRadius: 10, padding: 12, marginBottom: 12, backgroundColor: '#F8F9FA' },
  title: { fontSize: 18, fontWeight: '700', marginBottom: 8 },
  lock: { color: '#805500', marginTop: 8 }
});
