import React, { useEffect, useState } from 'react';
import { Alert, Button, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import api from '../services/api';

export default function BackupMessagesScreen({ route }: any) {
  const backupRequest = route?.params?.backupRequest;
  const [messages, setMessages] = useState<any[]>([]);
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(false);

  async function loadMessages() {
    try {
      const response = await api.get(`/backup-messages/${backupRequest.id}`);
      setMessages(response.data);
    } catch (error: any) {
      console.log('LOAD MESSAGES ERROR', error?.message, error?.response?.data);
    }
  }

  async function sendMessage() {
    if (!messageText.trim()) {
      Alert.alert('Missing message', 'Please enter a message');
      return;
    }

    try {
      setLoading(true);

      await api.post('/backup-messages', {
        backupRequestId: backupRequest.id,
        messageText: messageText.trim()
      });

      setMessageText('');
      await loadMessages();
    } catch (error: any) {
      console.log('SEND MESSAGE ERROR', error?.message, error?.response?.data);
      Alert.alert('Error', 'Could not send message');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMessages();

    const interval = setInterval(() => {
      loadMessages();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Backup Messages</Text>

      <Text style={styles.subheading}>
        Request ID: {backupRequest?.id}
      </Text>

      <ScrollView style={styles.messageList}>
        {messages.length === 0 ? (
          <Text style={styles.emptyText}>No messages yet</Text>
        ) : (
          messages.map((msg) => (
            <View key={msg.id} style={styles.messageBubble}>
              <Text style={styles.messageText}>{msg.message_text}</Text>
              <Text style={styles.messageMeta}>{msg.sent_at}</Text>
            </View>
          ))
        )}
      </ScrollView>

      <TextInput
        style={styles.input}
        placeholder="Type a message"
        value={messageText}
        onChangeText={setMessageText}
      />

      <Button
        title={loading ? 'Sending...' : 'Send Message'}
        onPress={sendMessage}
        disabled={loading}
      />

      <View style={styles.spacer} />
      <Button title="Refresh Now" onPress={loadMessages} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  heading: { fontSize: 24, fontWeight: '700', marginBottom: 8 },
  subheading: { fontSize: 12, marginBottom: 12, color: '#666' },
  messageList: {
    flex: 1,
    marginBottom: 12
  },
  emptyText: {
    fontSize: 16,
    color: '#666'
  },
  messageBubble: {
    backgroundColor: '#f1f3f5',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10
  },
  messageText: {
    fontSize: 16
  },
  messageMeta: {
    fontSize: 11,
    color: '#666',
    marginTop: 6
  },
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