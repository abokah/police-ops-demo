import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Button,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  getLocalBackupReviews
} from '../services/offlineQueue';
import type {
  BackupQueueReview
} from '../services/offlineQueue';

export default function LocalReviewHistoryScreen() {
  const [reviews, setReviews] = useState<BackupQueueReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const focusedRef = useRef(false);
  const requestVersion = useRef(0);

  async function loadReviews() {
    const version = ++requestVersion.current;

    setReviews([]);
    setLoading(true);
    setErrorMessage('');

    try {
      const data = await getLocalBackupReviews();

      if (
        focusedRef.current &&
        version === requestVersion.current
      ) {
        setReviews(data);
      }
    } catch {
      if (
        focusedRef.current &&
        version === requestVersion.current
      ) {
        setErrorMessage(
          'Could not load your local reviews. Confirm your officer session.'
        );
      }
    } finally {
      if (
        focusedRef.current &&
        version === requestVersion.current
      ) {
        setLoading(false);
      }
    }
  }

  useFocusEffect(
    useCallback(() => {
      focusedRef.current = true;
      void loadReviews();

      return () => {
        focusedRef.current = false;
        requestVersion.current += 1;
        setReviews([]);
        setErrorMessage('');
      };
    }, [])
  );

  function formatDate(value: string): string {
    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? 'Invalid recorded time'
      : date.toLocaleString();
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.heading}>My Local Review History</Text>

      <Text style={styles.notice}>
        These are local device reviews only. They do not prove
        server cancellation or dispatch acknowledgment.
      </Text>

      <Button
        title={loading ? 'Loading...' : 'Refresh'}
        onPress={loadReviews}
        disabled={loading}
      />

      {loading && (
        <ActivityIndicator style={styles.indicator} />
      )}

      {!!errorMessage && (
        <Text style={styles.notice}>{errorMessage}</Text>
      )}

      {!loading && !errorMessage && reviews.length === 0 && (
        <Text style={styles.notice}>
          No local backup reviews found for your officer account.
        </Text>
      )}

      {reviews.map((review) => (
        <View
          key={`${review.queueItemId}:${review.submissionId}`}
          style={styles.card}
        >
          <Text style={styles.title}>
            Assistance no longer needed locally
          </Text>

          <Text>Reviewed: {formatDate(review.reviewedAt)}</Text>
          <Text>Reason: {review.reason}</Text>

          <Text>
            Original severity:{' '}
            {review.originalItem?.payload?.severity || 'Not recorded'}
          </Text>

          <Text style={styles.notice}>
            Only the local queued copy was resolved. Any server-side
            request must be handled separately.
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 40
  },
  heading: {
    fontSize: 23,
    fontWeight: '700',
    marginBottom: 12
  },
  notice: {
    color: '#805500',
    marginVertical: 16
  },
  indicator: {
    marginVertical: 16
  },
  card: {
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 10,
    padding: 14,
    marginTop: 16
  },
  title: {
    fontSize: 17,
    fontWeight: '600',
    marginBottom: 10
  }
});