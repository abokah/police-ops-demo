import React, { useEffect, useState } from 'react';
import { Button, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import api from '../services/api';

export default function BackupMapScreen({ route, navigation }: any) {
  const [backupRequest, setBackupRequest] = useState(route?.params?.backupRequest);

  async function loadBackupRequest() {
    try {
      const response = await api.get(`/backup-requests/${backupRequest.id}`);
      setBackupRequest(response.data);
    } catch (error: any) {
      console.log('LOAD BACKUP MAP ERROR', error?.message, error?.response?.data);
    }
  }

  useEffect(() => {
    loadBackupRequest();

    const interval = setInterval(() => {
      loadBackupRequest();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const requestLatitude = Number(backupRequest?.latitude || 0);
  const requestLongitude = Number(backupRequest?.longitude || 0);

  const responderLatitude =
    backupRequest?.responder_latitude != null
      ? Number(backupRequest.responder_latitude)
      : null;

  const responderLongitude =
    backupRequest?.responder_longitude != null
      ? Number(backupRequest.responder_longitude)
      : null;

  const initialRegion = {
    latitude: requestLatitude || 37.78825,
    longitude: requestLongitude || -122.4324,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Backup Map</Text>

      <MapView style={styles.map} initialRegion={initialRegion}>
        <Marker
          coordinate={{
            latitude: requestLatitude,
            longitude: requestLongitude
          }}
          title="Officer Request Location"
          description={backupRequest?.notes || 'Backup request location'}
          pinColor="red"
        />

        {responderLatitude != null && responderLongitude != null && (
          <Marker
            coordinate={{
              latitude: responderLatitude,
              longitude: responderLongitude
            }}
            title="Responder Location"
            description={backupRequest?.assigned_unit || 'Assigned responder'}
            pinColor="blue"
          />
        )}
      </MapView>

      <View style={styles.infoBox}>
        <Text style={styles.label}>Dispatch Status</Text>
        <Text style={styles.value}>{backupRequest?.status || 'OPEN'}</Text>

        <Text style={styles.label}>Assigned Unit</Text>
        <Text style={styles.value}>
          {backupRequest?.assigned_unit || 'Not assigned yet'}
        </Text>

        <Text style={styles.label}>ETA</Text>
        <Text style={styles.value}>
          {backupRequest?.eta_minutes != null
            ? `${backupRequest.eta_minutes} minutes`
            : 'Not assigned yet'}
        </Text>
      </View>

      <View style={styles.buttonRow}>
        <Button title="Refresh Map" onPress={loadBackupRequest} />
      </View>

      <View style={styles.buttonRow}>
        <Button title="Back to Backup Status" onPress={() => navigation.goBack()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  heading: {
    fontSize: 24,
    fontWeight: '700',
    paddingTop: 20,
    paddingHorizontal: 20,
    marginBottom: 10
  },
  map: {
    flex: 1,
    marginHorizontal: 20,
    borderRadius: 12
  },
  infoBox: {
    padding: 20,
    backgroundColor: '#f8f9fa'
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
    color: '#555'
  },
  value: {
    fontSize: 16,
    marginTop: 2
  },
  buttonRow: {
    paddingHorizontal: 20,
    paddingBottom: 10
  }
});