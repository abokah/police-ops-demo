// LOGIN_KEYBOARD_MVP_V1: layout only; existing authentication and session navigation retained.
import KeyboardForm from '../components/KeyboardForm';
import React, { useState } from 'react';
import { Alert, Button, StyleSheet, Text, TextInput, View, Keyboard, ScrollView } from 'react-native';
import { login } from '../services/auth';

export default function LoginScreen({ navigation }: any) {
  const [policeId, setPoliceId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    Keyboard.dismiss();
  try {
    console.log('LOGIN START');
    setLoading(true);

    const result = await login(policeId, password);

    console.log('LOGIN SUCCESS');
    navigation.replace('Dashboard');
  } catch (error: any) {
    console.log('LOGIN ERROR', error?.message, error?.response?.data);
    Alert.alert(
      'Login failed',
      `${error?.message || 'Unknown error'} ${JSON.stringify(error?.response?.data || {})}`
    );
  } finally {
    console.log('LOGIN FINALLY');
    setLoading(false);
  }
}

  return (
    <KeyboardForm>
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.heading}>Law Enforcement Login</Text>

      <TextInput
        style={styles.input}
        placeholder="Police ID"
        value={policeId}
        onChangeText={setPoliceId}
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <Button
        title={loading ? 'Signing in...' : 'Log In'}
        onPress={handleLogin}
        disabled={loading}
      />

      <View style={styles.spacer} />

      <Button
        title="Citizen Login"
        onPress={() => navigation.navigate('CitizenLogin')}
        disabled={loading}
      />
    </ScrollView>
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  heading: { fontSize: 24, fontWeight: '700', marginBottom: 20 },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12
  },
  spacer: {
    height: 12
  }
});