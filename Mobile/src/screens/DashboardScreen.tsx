import AppFrame from '../components/AppFrame';
// COMPLETE REPLACEMENT: Mobile/src/screens/DashboardScreen.tsx
// VEHICLE_DEMO_REGISTER_MVP_V1: read-only demo lookup under More Tools.
// Based on the latest user-supplied dashboard, including shifts/availability.
// UI ONLY: all destinations retained; AppNavigator supplies the shared frame.
// Native Modal menu: no drawer package or installation required.
// Local officer role controls shortcut visibility ONLY; backend authorizes access.
// No API calls, submissions, automatic sync, logout or protected-storage clearing.
import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import {
  AppState, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { getOfficer } from '../services/auth';
import { appTheme, appStyles } from '../config/appTheme';

const C = appTheme.colors;
// Drawn Gambian flag, not an official police badge or endorsement.
// Flag bands: red / white / blue / white / green, in 6:1:4:1:6 proportions.
const ACCENT = { red: '#CE1126', white: '#FFFFFF', blue: '#3F8CFF', flagBlue: '#0C1C8C', green: '#3A7728' };
const ACTION_BORDERS: Record<string, string> = {
  Incident: ACCENT.blue, IncidentHistory: ACCENT.white,
  AssignedIncidents: ACCENT.blue, TrafficStop: ACCENT.red
};
interface DashboardAction {
  title: string;
  description: string;
  screen: string;
  label?: string;
  params?: { audience: 'police' };
}
const PRIMARY: readonly DashboardAction[] = [
  { title: 'New Incident', description: 'Open the incident reporting form.', label: 'REPORT', screen: 'Incident' },
  { title: 'My Incidents', description: 'Review your submitted incident records.', label: 'MY RECORDS', screen: 'IncidentHistory' },
  { title: 'Assigned Incidents', description: 'Open incidents assigned to you.', label: 'ASSIGNMENTS', screen: 'AssignedIncidents' },
  { title: 'Traffic Stop', description: 'Open the traffic-stop workflow.', label: 'TRAFFIC', screen: 'TrafficStop' }
];
const SECONDARY: readonly DashboardAction[] = [
  { title: 'Demo Vehicle Lookup', description: 'Search and view synthetic vehicle records only. Not an official registry or proof of ownership.', screen: 'VehicleLookup' },
  { title: 'My Shifts', description: 'Open your existing shift view.', screen: 'MyShifts' },
  { title: 'My Extra Shift Availability', description: 'Open your availability preferences.', screen: 'MyAvailability' },
  { title: 'Sync Center', description: 'Review sync tools. Opening does not start sync from this dashboard.', screen: 'SyncCenter' },
  { title: 'Officer Profile', description: 'Open your officer profile.', screen: 'Profile' },
  { title: 'Upcoming Police Features', description: 'View the roadmap and placeholders.', screen: 'UpcomingFeatures', params: { audience: 'police' } }
];
const BACKUP: DashboardAction = {
  title: 'Emergency Backup', description: 'Open the officer backup form. This button does not send a request.', screen: 'BackupRequest'
};

export default function DashboardScreen({ navigation }: any) {
  const { width, fontScale } = useWindowDimensions();
  const focused = useIsFocused();
  const [menuVisible, setMenuVisible] = useState(false);
  const [officer, setOfficer] = useState<{ role: string } | null>(null);
  // Preserve the original compact two-column breakpoint; decorative borders
  // must not switch a previously supported phone to full-width action buttons.
  // Keep the original single-column fallback for narrow screens or larger text.
  const twoColumns = width >= 380 && fontScale < 1.3;
  const openMenu = useCallback(() => setMenuVisible(true), []);
  const closeMenu = useCallback(() => setMenuVisible(false), []);
  const registered: readonly string[] = navigation.getState()?.routeNames || [];
  const available = (screen: string) => registered.includes(screen);

  useEffect(() => {
    let mounted = true;
    let serial = 0;
    async function loadOfficer() {
      const current = ++serial;
      try {
        const stored: unknown = await getOfficer();
        if (!mounted || !focused || current !== serial) return;
        if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
          const role = (stored as Record<string, unknown>).role;
          setOfficer(typeof role === 'string' ? { role } : null);
        } else setOfficer(null);
      } catch {
        // No credential logging, queue clearing, session repair or auto-logout.
        if (mounted && current === serial) setOfficer(null);
      }
    }
    if (focused) { setOfficer(null); void loadOfficer(); }
    else { setOfficer(null); closeMenu(); }
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'background') { serial += 1; closeMenu(); setOfficer(null); }
      else if (state === 'active' && focused) { void loadOfficer(); }
    });
    return () => { mounted = false; serial += 1; subscription.remove(); };
  }, [focused, closeMenu]);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: 'Police Dashboard',
      headerStyle: { backgroundColor: C.primary },
      headerTintColor: C.onPrimary,
      headerRight: () => (
        <Pressable accessibilityRole="button" accessibilityLabel="Open dashboard navigation menu"
          accessibilityHint="Shows demo vehicle lookup, shifts, sync tools, profile and other options"
          accessibilityState={{ expanded: menuVisible }} onPress={openMenu}
          hitSlop={8} style={({ pressed }) => [styles.menuTrigger, pressed && styles.triggerPressed]}>
          <View accessible={false} style={styles.hamburger}>
            <View style={styles.hamburgerLine} /><View style={styles.hamburgerLine} /><View style={styles.hamburgerLine} />
          </View>
          <Text style={styles.menuTriggerText}>Menu</Text>
        </Pressable>
      )
    });
  }, [navigation, menuVisible, openMenu]);

  function go(action: DashboardAction) {
    if (!available(action.screen)) return;
    closeMenu();
    if (action.params) navigation.navigate(action.screen, action.params);
    else navigation.navigate(action.screen);
  }
  const menuActions: readonly DashboardAction[] = officer?.role === 'ADMIN'
    ? [...SECONDARY, { title: 'Admin Console', description: 'Open admin tools. Backend permissions still apply.', screen: 'AdminHome' }]
    : SECONDARY;

  return <>
    <View style={appStyles.screen} accessibilityElementsHidden={menuVisible}
      importantForAccessibility={menuVisible ? 'no-hide-descendants' : 'auto'}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.brandPanel}>
          <View style={styles.ribbonRow}>
            <View style={styles.ribbonBrand}>
              <Text style={appStyles.headerBrand}>{appTheme.branding.appName}</Text>
              <Text style={appStyles.headerSubtitle}>{appTheme.branding.subtitle}</Text>
            </View>
          </View>
          <Text style={styles.workspaceTitle}>Officer Workspace</Text>
          <Text style={styles.workspaceSubtitle}>Your main actions, without the long menu.</Text>
        </View>
        <View style={styles.body}>
          <Pressable accessibilityRole="button" accessibilityLabel="Emergency Backup. Open officer backup form; does not submit a request."
            accessibilityState={{ disabled: !available(BACKUP.screen) }} disabled={!available(BACKUP.screen)}
            onPress={() => go(BACKUP)} style={({ pressed }) => [styles.backup, pressed && styles.backupPressed,
              !available(BACKUP.screen) && styles.disabled]}>
            <Text style={styles.backupTitle}>Emergency Backup</Text>
            <Text style={styles.backupDescription}>Open backup form - review before sending</Text>
          </Pressable>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.grid}>
            {PRIMARY.map(action => <Pressable key={action.screen} accessibilityRole="button"
              accessibilityLabel={action.title + '. ' + action.description}
              accessibilityState={{ disabled: !available(action.screen) }} disabled={!available(action.screen)}
              onPress={() => go(action)} style={({ pressed }) => [styles.tile,
                { width: twoColumns ? '48%' : '100%', borderColor: ACTION_BORDERS[action.screen] || ACCENT.blue }, pressed && styles.tilePressed,
                !available(action.screen) && styles.disabled]}>
              <Text style={styles.tileLabel}>{action.label}</Text>
              <Text style={styles.tileTitle}>{action.title}</Text>
              <Text style={styles.tileDescription}>{available(action.screen) ? action.description : 'Route unavailable in this build.'}</Text>
            </Pressable>)}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="More tools. Open navigation menu" onPress={openMenu}
            style={({ pressed }) => [styles.moreButton, pressed && styles.tilePressed]}>
            <Text style={styles.moreTitle}>More Tools</Text>
            <Text style={styles.moreDescription}>Demo vehicle lookup, shifts, availability, sync, profile and roadmap</Text>
          </Pressable>
          <Text style={styles.footer}>Showcase prototype - use demonstration data only. Opening a form does not submit it. Sync remains a separate action.</Text>
        </View>
      </ScrollView>
    </View>
    <Modal visible={menuVisible && focused} transparent animationType="fade" onRequestClose={closeMenu}
      onDismiss={closeMenu} presentationStyle="overFullScreen">
      <AppFrame transparentBody>
      <View style={styles.modalRoot}>
        <Pressable style={styles.backdrop} accessibilityRole="button" accessibilityLabel="Close navigation menu" onPress={closeMenu} />
        <View style={[styles.drawer, { width: Math.min(width * 0.88, 390) }]} accessibilityViewIsModal>
          <View style={styles.drawerHeader}>
            <View style={styles.drawerHeading}><Text style={styles.drawerTitle}>Navigation</Text><Text style={styles.drawerSubtitle}>Police workspace tools</Text></View>
            <Pressable accessibilityRole="button" accessibilityLabel="Close navigation menu" onPress={closeMenu}
              style={({ pressed }) => [styles.closeButton, pressed && styles.tilePressed]}><Text style={styles.closeText}>Close</Text></Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.drawerContent}>
            <Text style={styles.menuSection}>WORK & ACCOUNT</Text>
            {menuActions.map(action => <Pressable key={action.screen} accessibilityRole="button"
              accessibilityLabel={action.title + '. ' + action.description}
              accessibilityState={{ disabled: !available(action.screen) }} disabled={!available(action.screen)}
              onPress={() => go(action)} style={({ pressed }) => [styles.menuItem, pressed && styles.tilePressed,
                !available(action.screen) && styles.disabled]}>
              <Text style={styles.menuItemTitle}>{action.title}</Text>
              <Text style={styles.menuItemDescription}>{available(action.screen) ? action.description : 'Route unavailable in this build.'}</Text>
            </Pressable>)}
            <Text style={styles.footer}>Admin shortcut visibility follows the saved officer profile only. Backend authorization remains the authority. This menu does not start sync, clear queues or sign you out.</Text>
          </ScrollView>
        </View>
      </View>
      </AppFrame>
    </Modal>
  </>;
}

const styles = StyleSheet.create({
  frameRed: { borderWidth: 3, borderColor: ACCENT.red },
  frameWhite: { flex: 1, borderWidth: 2, borderColor: ACCENT.white },
  frameBlue: { flex: 1, borderWidth: 3, borderColor: ACCENT.blue, backgroundColor: C.background },
  ribbonRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ribbonBrand: { flex: 1, paddingRight: 12 }, countryBadge: { alignItems: 'center' },
  flagFrame: { padding: 2, backgroundColor: ACCENT.white, borderRadius: 3 },
  flag: { width: 54, height: 36, overflow: 'hidden' },
  countryName: { color: C.onPrimary, fontSize: 10, fontWeight: '700', marginTop: 5, letterSpacing: 0.5 },
  content: { paddingBottom: 28 }, brandPanel: { backgroundColor: C.primary, paddingHorizontal: 18, paddingTop: 14, paddingBottom: 22 },
  workspaceTitle: { color: C.onPrimary, fontSize: 27, fontWeight: '700', marginTop: 18 },
  workspaceSubtitle: { color: C.onPrimary, fontSize: 14, lineHeight: 21, marginTop: 7 },
  body: { padding: 20 }, sectionTitle: { color: C.text, fontSize: 18, fontWeight: '700', marginBottom: 14, marginTop: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  tile: { backgroundColor: C.card, borderWidth: 2, borderLeftWidth: 5, borderColor: ACCENT.blue, borderRadius: 16, minHeight: 132,
    padding: 16, marginBottom: 14, justifyContent: 'center', elevation: 2 },
  tilePressed: { backgroundColor: C.input }, tileLabel: { color: C.link, fontWeight: '700', fontSize: 11, letterSpacing: 0.6, marginBottom: 10 },
  tileTitle: { color: C.text, fontWeight: '700', fontSize: 18, lineHeight: 24, marginBottom: 7 },
  tileDescription: { color: C.muted, fontSize: 13, lineHeight: 19 }, disabled: { opacity: 0.5 },
  backup: { backgroundColor: C.danger, borderRadius: 28, borderWidth: 2, borderColor: ACCENT.white,
    minHeight: 96, paddingVertical: 20, paddingHorizontal: 18, marginBottom: 22,
    justifyContent: 'center', alignItems: 'center', elevation: 7,
    shadowColor: '#000000', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.35, shadowRadius: 7 },
  backupPressed: { backgroundColor: C.dangerPressed, elevation: 2, transform: [{ translateY: 2 }] },
  backupTitle: { color: C.onPrimary, fontSize: 21, fontWeight: '700', textAlign: 'center' },
  backupDescription: { color: C.onPrimary, fontSize: 13, lineHeight: 19, marginTop: 7, textAlign: 'center' },
  moreButton: { backgroundColor: C.card, borderWidth: 2, borderColor: ACCENT.blue, borderRadius: 16, padding: 16, minHeight: 74, justifyContent: 'center' },
  moreTitle: { color: C.text, fontSize: 16, fontWeight: '700' }, moreDescription: { color: C.muted, fontSize: 13, lineHeight: 19, marginTop: 5 },
  footer: { color: C.muted, fontSize: 12, lineHeight: 19, marginTop: 18 },
  menuTrigger: { minWidth: 82, minHeight: 44, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: 10,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.65)' },
  triggerPressed: { backgroundColor: C.primaryPressed }, hamburger: { width: 22, marginRight: 8 },
  hamburgerLine: { backgroundColor: C.onPrimary, height: 2, width: 22, marginVertical: 2 },
  menuTriggerText: { color: C.onPrimary, fontSize: 14, fontWeight: '700' },
  modalRoot: { flex: 1, alignItems: 'flex-end', backgroundColor: C.overlay },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  drawer: { height: '100%', backgroundColor: C.surface, borderLeftWidth: 1, borderLeftColor: C.border },
  drawerHeader: { paddingHorizontal: 18, paddingTop: 24, paddingBottom: 18, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: C.border },
  drawerHeading: { flex: 1 }, drawerTitle: { color: C.text, fontSize: 24, fontWeight: '700' },
  drawerSubtitle: { color: C.muted, fontSize: 13, marginTop: 5 },
  closeButton: { minWidth: 60, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  closeText: { color: C.link, fontWeight: '700', fontSize: 14 }, drawerContent: { padding: 18, paddingBottom: 40 },
  menuSection: { color: C.muted, fontSize: 11, fontWeight: '700', letterSpacing: 1, marginBottom: 14 },
  menuItem: { backgroundColor: C.card, borderRadius: 12, borderWidth: 2, borderColor: ACCENT.blue, padding: 15, marginBottom: 12, minHeight: 74, justifyContent: 'center' },
  menuItemTitle: { color: C.text, fontSize: 16, fontWeight: '600', marginBottom: 5 },
  menuItemDescription: { color: C.muted, fontSize: 12, lineHeight: 18 }
});
