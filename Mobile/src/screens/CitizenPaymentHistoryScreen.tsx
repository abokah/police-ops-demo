import React, { useEffect, useState } from 'react';
import {
  Button,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';
import api from '../services/citizenApi';

export default function CitizenPaymentHistoryScreen({
  navigation
}: any) {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function loadPayments() {
    setLoading(true);
    setErrorMessage('');

    try {
      const response = await api.get('/citizen/payments');

      if (!Array.isArray(response.data)) {
        throw new Error('Invalid history response.');
      }

      setPayments(response.data);
    } catch {
      setErrorMessage(
        'Could not load your demonstration payments.'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadPayments();
  }, []);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.heading}>My Demonstration Payments</Text>

      <Text style={styles.notice}>
        Simulations only — not proof of real fine collection.
        This list shows up to 20 of your most recent entries.
      </Text>

      <Button
        title={loading ? 'Loading...' : 'Refresh'}
        onPress={loadPayments}
        disabled={loading}
      />

      {!!errorMessage && (
        <Text style={styles.notice}>{errorMessage}</Text>
      )}

      {!loading && !errorMessage && payments.length === 0 && (
        <Text style={styles.notice}>
          No demonstration payments found.
        </Text>
      )}

      {payments.map((payment) => (
        <View key={payment.id} style={styles.card}>
          <Text style={styles.title}>
            {payment.citation_number}
          </Text>
          <Text>Status: {payment.status}</Text>
          <Text>Method: {payment.payment_method}</Text>
          <Text>
            Amount: {payment.currency} {payment.amount}
          </Text>
          <Text>
            Recorded: {payment.paid_at || 'Not recorded'}
          </Text>

          <View style={styles.spacer} />

          <Button
            title="View Demonstration Receipt"
            onPress={() =>
              navigation.navigate('CitizenPaymentReceipt', {
                paymentId: payment.id
              })
            }
          />
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 40 },
  heading: { fontSize: 23, fontWeight: '700', marginBottom: 12 },
  notice: { color: '#805500', marginVertical: 16 },
  card: {
    borderWidth: 1,
    borderColor: '#DDD',
    padding: 14,
    borderRadius: 10,
    marginTop: 16
  },
  title: { fontSize: 17, fontWeight: '600', marginBottom: 8 },
  spacer: { height: 12 }
});