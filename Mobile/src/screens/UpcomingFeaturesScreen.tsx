import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Button,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { upcomingFeatures, featureStatusInfo, roadmapReviewedAt, featureStatusOrder } from '../config/upcomingFeatures';
import type { FeatureAudience } from '../config/upcomingFeatures';
import { getStoredOfficer } from '../services/sessionService';

export default function UpcomingFeaturesScreen({
  navigation,
  route
}: any) {
  const audience = route?.params?.audience as
    | FeatureAudience
    | undefined;

  const [loading, setLoading] = useState(true);
  const [allowed, setAllowed] = useState(false);
  const [statusFilter, setStatusFilter] = useState<keyof typeof featureStatusInfo | 'all'>('all');

  useEffect(() => { navigation.setOptions({ title: 'Feature Roadmap' }); }, [navigation]);
  useEffect(() => { setStatusFilter('all'); }, [audience]);

  useEffect(() => {
    let active = true;

    async function checkAccess() {
      try {
        let permitted = false;

        if (audience === 'citizen') {
          permitted = true;
        } else if (audience === 'police' || audience === 'admin') {
          const officer = await getStoredOfficer();

          permitted =
            Boolean(officer?.id) &&
            (audience !== 'admin' || officer?.role === 'ADMIN');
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
  }, [audience]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!allowed || !audience) {
    return (
      <View style={styles.container}>
        <Text style={styles.heading}>Feature Roadmap</Text>
        <Text style={styles.intro}>
          This roadmap is unavailable for the current session.
        </Text>
        <Button title="Back" onPress={() => navigation.goBack()} />
      </View>
    );
  }

  const features = upcomingFeatures.filter((feature) => feature.audiences.includes(audience)).sort((a, b) => featureStatusOrder.indexOf(a.status ?? 'planned') - featureStatusOrder.indexOf(b.status ?? 'planned'));
  const visibleFeatures = features.filter(feature => statusFilter === 'all' || (feature.status ?? 'planned') === statusFilter);

  const categories = Array.from(
    new Set(visibleFeatures.map((feature) => feature.category))
  );

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.heading}>Feature Roadmap</Text>

      <Text style={styles.intro}>
        Prototype means a scoped demonstration, not operational readiness. Permissions and server flags may limit access. Roadmap reviewed: {roadmapReviewedAt}. No release dates are promised.
      </Text>

      <View style={{ gap: 8, marginBottom: 16 }}>
        <Button title={'All (' + features.length + ')'} onPress={() => setStatusFilter('all')} color={statusFilter === 'all' ? '#164a78' : '#526477'} />
        {featureStatusOrder.map(status => <Button key={status} title={featureStatusInfo[status].shortLabel + ' (' + features.filter(feature => (feature.status ?? 'planned') === status).length + ')'} onPress={() => setStatusFilter(status)} color={statusFilter === status ? '#164a78' : '#526477'} />)}
        <Text style={styles.description}>These counts describe this audience's reviewed catalog, not live service availability. Cards open information only.</Text>
      </View>
      {visibleFeatures.length === 0 && <Text style={styles.description}>No features in this status for the current audience.</Text>}

      {categories.map((category) => (
        <View key={category}>
          <Text style={styles.category}>{category}</Text>

          {visibleFeatures.filter((feature) => feature.category === category)
            .map((feature) => (
              <Pressable
                key={feature.id}
                style={styles.card}
                accessibilityRole="button"
                accessibilityLabel={`${feature.title}, ${featureStatusInfo[feature.status ?? 'planned'].label}`}
                onPress={() =>
                  navigation.navigate('ComingSoon', {
                    featureId: feature.id,
                    audience
                  })
                }
              >
                <Text style={styles.title}>{feature.title}</Text>
                <Text style={[styles.badge, { color: featureStatusInfo[feature.status ?? 'planned'].color, backgroundColor: featureStatusInfo[feature.status ?? 'planned'].background, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, alignSelf: 'flex-start' }]}>{featureStatusInfo[feature.status ?? 'planned'].label}</Text>
                <Text style={styles.description}>
                  {feature.description}
                </Text>
                <Text style={styles.link}>View status and next steps</Text>
              </Pressable>
            ))}
        </View>
      ))}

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
  heading: {
    color: "#152c40",
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 12
  },
  intro: {
    fontSize: 15,
    color: '#555',
    marginBottom: 20
  },
  category: {
    color: "#152c40",
    fontSize: 19,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 10
  },
  card: {
    padding: 16,
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 10,
    marginBottom: 12,
    backgroundColor: '#F8F9FA'
  },
  title: {
    color: "#152c40",
    fontSize: 17,
    fontWeight: '600'
  },
  badge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#805500',
    marginVertical: 8
  },
  description: {
    fontSize: 14,
    color: '#555'
  },
  link: {
    color: '#0B5ED7',
    marginTop: 12,
    fontWeight: '600'
  }
});