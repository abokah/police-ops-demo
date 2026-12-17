// CITIZEN_REPORT_MESSAGES_MVP_V1
// CITATION_REVIEW_MVP_V1
// SHOWCASE_HOME_POLISH_V1 - presentation only; no new operational capability.
// COMPLETE REPLACEMENT: Mobile/src/screens/AdminHomeScreen.tsx
// Requires Mobile/src/config/appTheme.ts (AppTheme artifact).
// Preserves existing destinations; Back to Login is navigation, not new
// logout logic. Staff entry waits for the StaffManagement registration.
// No fake metrics, activity, biometric controls or duty-status badges.
import React, { useLayoutEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { appTheme, appStyles } from '../config/appTheme';

const C = appTheme.colors;
interface ActionProps {
  title: string; description: string; onPress: () => void;
  secondary?: boolean; disabled?: boolean;
}
function ActionCard({ title, description, onPress, secondary = false, disabled = false }: ActionProps) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${title}. ${description}`}
      accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [appStyles.button, styles.action,
        secondary && appStyles.secondaryButton,
        pressed && !secondary && !disabled && appStyles.buttonPressed,
        pressed && secondary && !disabled && styles.secondaryPressed,
        disabled && appStyles.disabledButton]}>
      <Text style={[styles.actionTitle, disabled && appStyles.disabledButtonText]}>{title}</Text>
      <Text style={[styles.description, disabled && appStyles.disabledButtonText]}>{description}</Text>
    </Pressable>
  );
}
export default function AdminHomeScreen({ navigation }: any) {
  const routeNames: string[] = navigation.getState()?.routeNames || [];
  const staffReady = routeNames.includes('StaffManagement');
  useLayoutEffect(() => {
    navigation.setOptions({ title: 'Admin Console',
      headerStyle: { backgroundColor: C.primary }, headerTintColor: C.onPrimary });
  }, [navigation]);
  return (
    <View style={appStyles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.brandPanel}>
          <Text style={appStyles.headerBrand}>{appTheme.branding.appName}</Text>
          <Text style={appStyles.headerSubtitle}>{appTheme.branding.subtitle}</Text>
        </View>
        <View style={appStyles.content}>
          <Text style={appStyles.title}>Admin / Dispatch Console</Text>
          <Text style={[appStyles.muted, styles.intro]}>SHOWCASE MVP: review citizen help and explore existing incident and staff tools. Demonstration data only.</Text>
          <View style={appStyles.card}>
            <Text style={appStyles.cardTitle}>Demonstrated: request to current outcome</Text>
            <Text style={appStyles.body}>Citizen submits help with a written location. An administrator records simulated response stages. The citizen sees the current result in history.</Text>
            <Text style={appStyles.notice}>Statuses do not assign units, calculate ETAs or track responders. A status-audit timeline is not implemented. Use synthetic records only.</Text>
          </View>
          <ActionCard title="Citizen Help Dispatch" description="DEMO CHECKED: citizen help, written location and manually recorded response stages. No automatic unit dispatch."
            onPress={() => navigation.navigate('DispatchQueue')} />
          <ActionCard title="Citizen Report Messages - Prototype" description="Private citizen-visible follow-up replies. Not emergency/live chat, dispatch or a status change." onPress={() => navigation.navigate('AdminReportMessages')} disabled={!routeNames.includes('AdminReportMessages')}/>
          <ActionCard title="Citation Review Requests" description="PROTOTYPE: record in-review progress and a citizen-visible written response. No fine adjustment, refund or payment hold." onPress={() => navigation.navigate('AdminCitationReviews')} disabled={!routeNames.includes('AdminCitationReviews')}/>
          <ActionCard title="Incident Review" description="PROTOTYPE: existing review controls. The complete incident/person-linking/review showcase walkthrough is pending."
            onPress={() => navigation.navigate('IncidentReview')} />
          <ActionCard title="Backup Requests" description="PROTOTYPE: separate officer-backup workflow, not citizen-help dispatch."
            onPress={() => navigation.navigate('AdminBackupRequests')} />
          <ActionCard title="Staff Management"
            description={staffReady ? 'Browse officer profiles and review profile changes.' : 'Setup pending: the staff screen needs registration.'}
            onPress={() => navigation.navigate('StaffManagement')} disabled={!staffReady} />
          {!staffReady && <Text style={appStyles.notice}>The Staff Management route is not registered in this build. Route availability does not prove backend permission.</Text>}
          <ActionCard  title="Shift Roster"  description="PROTOTYPE: existing shifts, assignments and history. Showcase verification pending."onPress={() => navigation.navigate('AdminRoster')}/>
          <ActionCard
            title="Create Shift"
             description="Review regional times and create a scheduled shift."
             onPress={() => navigation.navigate('AdminShiftCreate')}
              />
          <Text style={appStyles.sectionTitle}>More Options</Text>
          <ActionCard title="Upcoming Admin Features" description="See planned administration functionality." secondary
            onPress={() => navigation.navigate('UpcomingFeatures', { audience: 'admin' })} />
          <ActionCard title="Back to Login" description="Open the existing login screen." secondary
            onPress={() => navigation.navigate('Login')} />
          <Text style={styles.footer}>Showcase prototype. Backend role permissions remain in effect. Real payments, operational dispatch, ID decoding, AI scene assessment and photo uploads are not part of the verified demo. Back to Login is navigation, not sign-out.</Text>
        </View>
      </ScrollView>
    </View>
  );
}
const styles = StyleSheet.create({
  content: { paddingBottom: 20 },
  brandPanel: { backgroundColor: C.primary, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 18 },
  intro: { marginBottom: 20 },
  action: { alignItems: 'flex-start', minHeight: 86, paddingVertical: 16 },
  actionTitle: { color: C.onPrimary, fontSize: 17, fontWeight: '700', marginBottom: 6 },
  description: { color: C.onPrimary, fontSize: 14, lineHeight: 20 },
  secondaryPressed: { backgroundColor: C.border },
  footer: { color: C.muted, fontSize: 12, lineHeight: 18, marginTop: 12 }
});
