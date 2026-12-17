import React, { useEffect, useState } from 'react';
import { Alert, Button, ScrollView, StyleSheet, Text, View } from 'react-native';
import api from '../services/api';

export default function IncidentHistoryScreen({ navigation }: any) {
  const [incidents, setIncidents] = useState<any[]>([]);

  async function loadIncidents() {
    try {
      const response = await api.get('/incidents');
      setIncidents(response.data);
    } catch (error: any) {
      console.log('INCIDENT HISTORY ERROR', error?.message, error?.response?.data);
      Alert.alert('Error', 'Could not load incident history');
    }
  }

  useEffect(() => {
    loadIncidents();
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>My Incidents</Text>

      <Button title="Refresh" onPress={loadIncidents} />

      <ScrollView style={styles.list}>
        {incidents.length === 0 ? (
          <Text style={styles.empty}>No incidents found</Text>
        ) : (
          incidents.map((incident) => (
            <View key={incident.id} style={styles.card}>
              <Text style={styles.title}>{incident.title}</Text>
              <Text>Status: {incident.status}</Text>
              <Text>Type: {incident.incident_type}</Text>
              <Text>Location: {incident.location_text}</Text>

              <View style={styles.spacer} />
              <Button
                title="View Incident"
                onPress={() =>
                  navigation.navigate('IncidentDetail', {
                    incidentId: incident.id
                  })
                }
              />
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  heading: { fontSize: 24, fontWeight: '700', marginBottom: 16 },
  list: { marginTop: 12 },
  empty: { marginTop: 16, color: '#666' },
  card: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    backgroundColor: '#f8f9fa'
  },
  title: { fontSize: 18, fontWeight: '700', marginBottom: 6 },
  spacer: { height: 10 }
});