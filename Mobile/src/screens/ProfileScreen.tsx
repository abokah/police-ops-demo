import React, { useEffect, useState } from 'react';
import { Button, StyleSheet, Text, View } from 'react-native';
import { getOfficer, logout } from '../services/auth';

export default function ProfileScreen({ navigation }: any) {
  const [officer, setOfficer] = useState<any>(null);

  useEffect(() => {
    async function loadOfficer() {
      const storedOfficer = await getOfficer();
      setOfficer(storedOfficer);
    }

    loadOfficer();
  }, []);

  async function handleLogout() {
    await logout();
    navigation.replace('Login');
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Officer Profile</Text>

      <Text style={styles.label}>Police ID</Text>
      <Text style={styles.value}>{officer?.policeId || 'Unknown'}</Text>

      <Text style={styles.label}>Role</Text>
      <Text style={styles.value}>{officer?.role || 'Unknown'}</Text>

      <View style={styles.spacer} />
      <Button title="Log Out" onPress={handleLogout} color="red" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  heading: { fontSize: 24, fontWeight: '700', marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', marginTop: 10, color: '#555' },
  value: { fontSize: 18, marginTop: 4 },
  spacer: { height: 30 }
});