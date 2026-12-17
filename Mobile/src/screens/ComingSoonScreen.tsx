import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Button,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { upcomingFeatures, featureStatusInfo, roadmapReviewedAt } from '../config/upcomingFeatures';
import type { FeatureAudience } from '../config/upcomingFeatures';
import { getStoredOfficer } from '../services/sessionService';

export default function ComingSoonScreen({
  route,
  navigation
}: any) {
  const featureId = route?.params?.featureId;

  const audience = route?.params?.audience as
    | FeatureAudience
    | undefined;

  const feature = upcomingFeatures.find(
    (item) => item.id === featureId
  );

  const [loading, setLoading] = useState(true);
  const [allowed, setAllowed] = useState(false);

  useEffect(() => { navigation.setOptions({ title: 'Feature Details' }); }, [navigation]);

  useEffect(() => {
    let active = true;

    async function checkAccess() {
      try {
        let permitted = false;

        if (
          feature &&
          audience &&
          feature.audiences.includes(audience)
        ) {
          if (audience === 'citizen') {
            permitted = true;
          } else if (
            audience === 'police' ||
            audience === 'admin'
          ) {
            const officer = await getStoredOfficer();

            permitted =
              Boolean(officer?.id) &&
              (audience !== 'admin' || officer?.role === 'ADMIN');
          }
        }

        if (active) {
          setAllowed(permitted);
        }
      } catch {
        if (active) {
          setAllowed(false);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    setLoading(true);
    setAllowed(false);
    void checkAccess();

    return () => {
      active = false;
    };
  }, [featureId, audience]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!feature || !allowed) {
    return (
      <View style={styles.container}>
        <Text style={styles.heading}>Feature unavailable</Text>
        <Text style={styles.body}>
          This feature note is unavailable for the current session.
        </Text>
        <Button title="Back" onPress={() => navigation.goBack()} />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={[styles.badge, { color: featureStatusInfo[feature.status ?? 'planned'].color, backgroundColor: featureStatusInfo[feature.status ?? 'planned'].background, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, alignSelf: 'flex-start' }]}>{featureStatusInfo[feature.status ?? 'planned'].label}</Text>
      <Text style={styles.heading}>{feature.title}</Text>
      <Text style={styles.category}>{feature.category}</Text>
      <Text style={styles.disclaimer}>Roadmap reviewed: {roadmapReviewedAt}. This is an editorial review date, not a release date.</Text>

      <Text style={styles.body}>{feature.description}</Text>

      <View style={styles.noteBox}>
        <Text style={styles.noteHeading}>Status and limitations</Text>
        <Text style={styles.body}>{feature.note}</Text>
        {!!feature.nextStep && <Text style={styles.body}>Next: {feature.nextStep}</Text>}
      </View>

      <Text style={styles.disclaimer}>
        This page is informational only. It performs no submission, payment, dispatch, notification or AI-processing action. Status labels do not enable features, verify identity or grant record access. Prototype availability does not mean production readiness.
      </Text>

      <Button title="Back" onPress={() => navigation.goBack()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#f5f8fc",
    padding: 20,
    paddingBottom: 40
  },
  center: {
    backgroundColor: "#f5f8fc",
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  badge: {
    color: '#805500',
    fontWeight: '700',
    marginBottom: 12
  },
  heading: {
    color: "#152c40",
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 12
  },
  category: {
    color: '#666',
    marginBottom: 20
  },
  body: {
    color: "#152c40",
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 16
  },
  noteBox: {
    padding: 16,
    borderRadius: 10,
    backgroundColor: '#FFF3CD',
    marginVertical: 16
  },
  noteHeading: {
    color: "#152c40",
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10
  },
  disclaimer: {
    color: '#666',
    fontSize: 13,
    marginBottom: 24
  }
});