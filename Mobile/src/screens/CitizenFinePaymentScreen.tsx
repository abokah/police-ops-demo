import { returnToExistingOrNavigate } from '../services/navigationReturnCompatService';
// TRAFFIC_CITATION_SHOWCASE_V1 - explicit simulation confirmation; original reference retained.
import React, { useRef, useState } from 'react';
import * as Crypto from 'expo-crypto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Alert,
  AppState,
  Button,
  StyleSheet,
  Text,
  View
} from 'react-native';
import axios from 'axios';
import { getCitizenToken } from '../services/citizenSessionService';
import { useIsFocused } from '@react-navigation/native';
import { appConfig } from '../config/appConfig';
import {
  getCitizenProfile
} from '../services/citizenSessionService';

export default function CitizenFinePaymentScreen({
  route,
  navigation
}: any) {
  const focused = useIsFocused(), focusRef = useRef(focused); focusRef.current = focused;
  const citation = route?.params?.citation;
  const [loading, setLoading] = useState(false);
  const submittingRef = useRef(false);

  function confirmDemoPayment() {
    if (submittingRef.current || !focusRef.current || AppState.currentState !== 'active') return;
    if (!citation?.id || !citation?.citation_number) { Alert.alert('Citation unavailable', 'Lookup the citation again.'); return; }
    submittingRef.current = true; setLoading(true);
    const cancel = () => { submittingRef.current = false; setLoading(false); };
    Alert.alert('Confirm simulated payment', 'Citation: ' + String(citation.citation_number) + '\nDisplayed balance: ' + String(citation.currency) + ' ' + String(citation.amount_outstanding)
      + '\n\nNo money is collected. This records a simulated receipt and settles this test citation using the server balance. Use approved demo citations only.',
      [{ text: 'Cancel', style: 'cancel', onPress: cancel }, { text: 'Simulate Payment Once', onPress: () => { cancel(); void payFine(); } }], { cancelable: false });
  }
  async function payFine() {
    if (submittingRef.current) return;

    if (!citation?.id || !citation?.citation_number) {
      Alert.alert('Citation unavailable', 'Look up the citation again.');
      return;
    }

    submittingRef.current = true;
    setLoading(true);

    try {
      const citizen = await getCitizenProfile();
      const token = await getCitizenToken();
      const base = appConfig.apiBaseUrl.trim().replace(/\/+$/, '');

      if (!citizen?.id || !token || !focusRef.current || AppState.currentState !== 'active') {
        Alert.alert('Login required', 'Sign in as a citizen.');
        return;
      }

      const key =
        `demo_payment_submission_v1:${appConfig.apiBaseUrl}:` +
        `${citizen.id}:${citation.id}`;

      let submissionId = await AsyncStorage.getItem(key);

      if (!submissionId) {
        submissionId = Crypto.randomUUID();
        await AsyncStorage.setItem(key, submissionId);
      }

      const current = await getCitizenProfile();
      const currentToken = await getCitizenToken();
      if (current?.id !== citizen.id || currentToken !== token || !focusRef.current || AppState.currentState !== 'active'
        || base !== appConfig.apiBaseUrl.trim().replace(/\/+$/, '')) throw new Error('SESSION_CHANGED_BEFORE_PAYMENT');
      const response = await axios.post(base + '/citizen/payments', {
        citationNumber: citation.citation_number, submissionId, paymentMethod: 'SIMULATED'
      }, { timeout: 15000, headers: { Authorization: 'Bearer ' + token } });

      if (
        !response.data?.id ||
        response.data?.is_simulated !== true
      ) {
        throw new Error('Unexpected demonstration payment response.');
      }

      const latest = await getCitizenProfile();
      const latestToken = await getCitizenToken();
      if (latest?.id !== citizen.id || latestToken !== token || !focusRef.current || AppState.currentState !== 'active') {
        Alert.alert('Check payment history', 'The result may already be recorded. Return to the original citizen account and check history; do not replace the saved reference.'); return;
      }
      navigation.replace('CitizenPaymentReceipt', {
        paymentId: response.data.id
      });
    } catch (error: any) {
      console.log('DEMO PAYMENT ERROR');

      Alert.alert(
        'Demonstration payment not confirmed',
        error?.response?.data?.message ||
          'No successful response was confirmed. Check your payment history before trying again. A retry will reuse the saved submission reference.'
      );
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  }

  if (!citation?.id) {
    return (
      <View style={styles.container}>
        <Text style={styles.heading}>Citation unavailable</Text>
        <Button title="Back" onPress={() => navigation.goBack()} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Demonstration Fine Payment</Text>

      <Text style={styles.warning}>
        Simulation only — no money is collected. Use demonstration
        citations only. The test citation balance will be settled.
      </Text>

      <Text style={styles.label}>Citation</Text>
      <Text>{citation.citation_number}</Text>

      <Text style={styles.label}>Violation</Text>
      <Text>{citation.violation_code}</Text>

      <Text style={styles.label}>Displayed balance</Text>
      <Text>
        {citation.currency} {citation.amount_outstanding}
      </Text>

      <Text style={styles.warning}>
        The backend checks authorization and the current balance.
        This displayed balance may be outdated.
      </Text>

      <Button
        title={loading ? 'Processing Demo...' : 'Simulate Fine Payment'}
        onPress={confirmDemoPayment}
        disabled={loading}
      />

      <View style={styles.spacer} />

      <Button
        title="View My Demonstration Payments"
        onPress={() => returnToExistingOrNavigate(navigation, 'CitizenPaymentHistory')}
        disabled={loading}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  heading: { fontSize: 23, fontWeight: '700', marginBottom: 16 },
  label: { fontWeight: '600', marginTop: 12, marginBottom: 4 },
  warning: { color: '#805500', marginVertical: 16 },
  spacer: { height: 12 }
});