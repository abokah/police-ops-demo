// CITIZEN_REPORT_MESSAGES_MVP_V1
import CitizenReportMessagesScreen from '../screens/CitizenReportMessagesScreen';
import AdminReportMessagesScreen from '../screens/AdminReportMessagesScreen';
// CITIZEN_DEMO_REGISTRATION_MVP_V1
import CitizenRegistrationScreen from '../screens/CitizenRegistrationScreen';
// CITIZEN_PASSWORD_MVP_V1
import CitizenPasswordScreen from '../screens/CitizenPasswordScreen';
// CITIZEN_PROFILE_MVP_V1
import CitizenAccountScreen from '../screens/CitizenAccountScreen';
// CITIZEN_UPDATES_INBOX_MVP_V1
import CitizenUpdatesScreen from '../screens/CitizenUpdatesScreen';
// CITATION_REVIEW_MVP_V1
import CitizenCitationReviewsScreen from '../screens/CitizenCitationReviewsScreen';
import AdminCitationReviewsScreen from '../screens/AdminCitationReviewsScreen';
import AppFrame from '../components/AppFrame';
import { appTheme } from '../config/appTheme';
// Complete replacement: Mobile/src/navigation/AppNavigator.tsx
// Baseline: current navigator supplied by the user, including shared AppFrame,
// themed headers, citizen/admin additions and the existing session branches.
// VEHICLE_DEMO_REGISTER_MVP_V1: adds VehicleLookup import/route only.
// A dashboard entry is a separate change; no traffic-stop linking is added.

import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Button,
  Text,
  View
} from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { restoreSessions } from '../services/restoreSessions';

// Upcoming Features
import UpcomingFeaturesScreen from '../screens/UpcomingFeaturesScreen';
import ComingSoonScreen from '../screens/ComingSoonScreen';

// Police screens
import LoginScreen from '../screens/LoginScreen';
import DashboardScreen from '../screens/DashboardScreen';
import IncidentScreen from '../screens/IncidentScreen';
import IncidentHistoryScreen from '../screens/IncidentHistoryScreen';
import IncidentDetailScreen from '../screens/IncidentDetailScreen';
import AccidentSceneScreen from '../screens/AccidentSceneScreen';
import AccidentSceneEditScreen from '../screens/AccidentSceneEditScreen';
import AccidentPhotosScreen from '../screens/AccidentPhotosScreen';
import TrafficStopScreen from '../screens/TrafficStopScreen';
import PersonLookupScreen from '../screens/PersonLookupScreen';
import VehicleLookupScreen from '../screens/VehicleLookupScreen';
import IncidentPersonLinkScreen from '../screens/IncidentPersonLinkScreen';
import PersonCreateScreen from '../screens/PersonCreateScreen';
import BackupRequestScreen from '../screens/BackupRequestScreen';
import BackupStatusScreen from '../screens/BackupStatusScreen';
import BackupMessagesScreen from '../screens/BackupMessagesScreen';
import BackupMapScreen from '../screens/BackupMapScreen';
import SyncCenterScreen from '../screens/SyncCenterScreen';
import ProfileScreen from '../screens/ProfileScreen';
import LocalReviewHistoryScreen from '../screens/LocalReviewHistoryScreen';
import AssignedIncidentsScreen from '../screens/AssignedIncidentsScreen';
import MyShiftsScreen from '../screens/MyShiftsScreen';
import MyAvailabilityScreen from '../screens/MyAvailabilityScreen';

// Citizen screens
import CitizenLoginScreen from '../screens/CitizenLoginScreen';
import CitizenHomeScreen from '../screens/CitizenHomeScreen';
import CitizenHelpScreen from '../screens/CitizenHelpScreen';
import CitizenReportScreen from '../screens/CitizenReportScreen';
import CitizenHistoryScreen from '../screens/CitizenHistoryScreen';
import CitizenHelpHistoryScreen from '../screens/CitizenHelpHistoryScreen';
import CitizenReportHistoryScreen from '../screens/CitizenReportHistoryScreen';
import CitizenHelpDetailScreen from '../screens/CitizenHelpDetailScreen';
import CitizenReportDetailScreen from '../screens/CitizenReportDetailScreen';
import CitizenCitationLookupScreen from '../screens/CitizenCitationLookupScreen';
import CitizenFinePaymentScreen from '../screens/CitizenFinePaymentScreen';
import CitizenPaymentReceiptScreen from '../screens/CitizenPaymentReceiptScreen';
import CitizenPaymentHistoryScreen from '../screens/CitizenPaymentHistoryScreen';

// Admin screens
import AdminHomeScreen from '../screens/AdminHomeScreen';
import DispatchQueueScreen from '../screens/DispatchQueueScreen';
import IncidentReviewScreen from '../screens/IncidentReviewScreen';
import AdminBackupRequestsScreen from '../screens/AdminBackupRequestsScreen';
import StaffManagementScreen from '../screens/StaffManagementScreen';
import AdminRosterScreen from '../screens/AdminRosterScreen';
import AdminShiftCreateScreen from '../screens/AdminShiftCreateScreen';

const Stack = createNativeStackNavigator();

const screenOptions = {
  headerBackTitle: 'Back',
  headerStyle: { backgroundColor: appTheme.colors.primary },
  headerTintColor: appTheme.colors.onPrimary
};

function AppNavigatorContent() {
  const [initialRoute, setInitialRoute] =
    useState<string | null>(null);
  const [checking, setChecking] = useState(true);
  const [startupError, setStartupError] = useState('');
  const [chooseSession, setChooseSession] = useState(false);

  const checkingRef = useRef(false);

  async function checkSessions() {
    if (checkingRef.current) return;

    checkingRef.current = true;
    setChecking(true);
    setStartupError('');
    setChooseSession(false);

    try {
      const sessions = await restoreSessions();

      if (sessions.officer && sessions.citizen) {
        setChooseSession(true);
      } else if (sessions.officer) {
        setInitialRoute('Dashboard');
      } else if (sessions.citizen) {
        setInitialRoute('CitizenHome');
      } else {
        setInitialRoute('Login');
      }
    } catch {
      setStartupError(
        'Could not validate saved sessions. Check the backend connection or protected device storage, then retry. Queued records have not been cleared.'
      );
    } finally {
      checkingRef.current = false;
      setChecking(false);
    }
  }

  useEffect(() => {
    void checkSessions();
  }, []);

  if (checking) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" />
        <Text style={{ marginTop: 12 }}>
          Checking saved sessions...
        </Text>
      </View>
    );
  }

  if (startupError) {
    return (
      <View style={[styles.loaderContainer, { padding: 20 }]}>
        <Text style={{ marginBottom: 20 }}>
          {startupError}
        </Text>

        <Button title="Retry" onPress={checkSessions} />

        <View style={{ height: 12 }} />

        <Button
          title="Open Login Instead"
          onPress={() => {
            setStartupError('');
            setInitialRoute('Login');
          }}
        />

        <Text style={{ marginTop: 16 }}>
          Opening Login does not clear saved credentials or queues.
        </Text>
      </View>
    );
  }

  if (chooseSession) {
    return (
      <View style={[styles.loaderContainer, { padding: 20 }]}>
        <Text style={{ marginBottom: 20 }}>
          Both saved sessions were validated. Choose which area to open.
        </Text>

        <Button
          title="Officer Area"
          onPress={() => {
            setChooseSession(false);
            setInitialRoute('Dashboard');
          }}
        />

        <View style={{ height: 12 }} />

        <Button
          title="Citizen Area"
          onPress={() => {
            setChooseSession(false);
            setInitialRoute('CitizenHome');
          }}
        />
      </View>
    );
  }

  if (!initialRoute) {
    return (
      <View style={styles.loaderContainer}>
        <Button
          title="Retry Session Check"
          onPress={checkSessions}
        />
      </View>
    );
  }

  return (
    <Stack.Navigator initialRouteName={initialRoute} screenOptions={screenOptions}>
      {/* Police */}
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Dashboard" component={DashboardScreen} />
      <Stack.Screen name="Incident" component={IncidentScreen} />
      <Stack.Screen name="IncidentHistory" component={IncidentHistoryScreen} />
      <Stack.Screen name="IncidentDetail" component={IncidentDetailScreen} />
      <Stack.Screen
        name="AccidentScene"
        component={AccidentSceneScreen}
        options={{ title: 'Accident Scene' }}
      />
      <Stack.Screen
        name="AccidentSceneEdit"
        component={AccidentSceneEditScreen}
        options={{ title: 'Review Accident Scene Change' }}
      />
      <Stack.Screen name="AccidentPhotos" component={AccidentPhotosScreen} options={{ title: 'Accident Photos' }} />
      <Stack.Screen name="TrafficStop" component={TrafficStopScreen} />
      <Stack.Screen name="PersonLookup" component={PersonLookupScreen} />
      <Stack.Screen name="VehicleLookup" component={VehicleLookupScreen} options={{ title: 'Demo Vehicle Lookup' }} />
      <Stack.Screen
        name="IncidentPersonLink"
        component={IncidentPersonLinkScreen}
        options={{ title: 'Add Linked Person' }}
      />
      <Stack.Screen name="PersonCreate" component={PersonCreateScreen} />
      <Stack.Screen name="BackupRequest" component={BackupRequestScreen} />
      <Stack.Screen name="BackupStatus" component={BackupStatusScreen} />
      <Stack.Screen name="BackupMessages" component={BackupMessagesScreen} />
      <Stack.Screen name="BackupMap" component={BackupMapScreen} />
      <Stack.Screen name="SyncCenter" component={SyncCenterScreen} />
      <Stack.Screen name="LocalReviewHistory" component={LocalReviewHistoryScreen} options={{ title: 'Local Review History' }} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen
        name="AssignedIncidents"
        component={AssignedIncidentsScreen}
        options={{ title: 'Assigned Incidents' }}
      />
      <Stack.Screen name="MyShifts" component={MyShiftsScreen} />
      <Stack.Screen name="MyAvailability" component={MyAvailabilityScreen} options={{ title: 'My Extra Shift Availability' }} />

      {/* Citizen */}
      <Stack.Screen
        name="CitizenLogin"
        component={CitizenLoginScreen}
        options={{ title: 'Citizen Login' }}
      />
      <Stack.Screen name="CitizenHome" component={CitizenHomeScreen} />
      <Stack.Screen name="CitizenReportMessages" component={CitizenReportMessagesScreen} options={{ title: 'Report Follow-up Messages' }}/>

      <Stack.Screen name="CitizenRegistration" component={CitizenRegistrationScreen} options={{ title: 'Citizen Demo Registration' }}/>

      <Stack.Screen name="CitizenPassword" component={CitizenPasswordScreen} options={{ title: 'Citizen Password' }}/>

      <Stack.Screen name="CitizenAccount" component={CitizenAccountScreen} options={{ title: 'My Citizen Account' }}/>

      <Stack.Screen name="CitizenUpdates" component={CitizenUpdatesScreen} options={{ title: 'My Updates' }}/>

      <Stack.Screen name="CitizenCitationReviews" component={CitizenCitationReviewsScreen} options={{ title: 'Citation Review Requests' }}/>

      <Stack.Screen name="CitizenHelp" component={CitizenHelpScreen} />
      <Stack.Screen name="CitizenReport" component={CitizenReportScreen} />
      <Stack.Screen name="CitizenHistory" component={CitizenHistoryScreen} />
      <Stack.Screen name="CitizenHelpHistory" component={CitizenHelpHistoryScreen} />
      <Stack.Screen name="CitizenReportHistory" component={CitizenReportHistoryScreen} />
      <Stack.Screen name="CitizenHelpDetail" component={CitizenHelpDetailScreen} />
      <Stack.Screen name="CitizenReportDetail" component={CitizenReportDetailScreen} />
      <Stack.Screen name="CitizenCitationLookup" component={CitizenCitationLookupScreen} />
      <Stack.Screen name="CitizenFinePayment" component={CitizenFinePaymentScreen} />
      <Stack.Screen name="CitizenPaymentReceipt" component={CitizenPaymentReceiptScreen} />
      <Stack.Screen name="CitizenPaymentHistory" component={CitizenPaymentHistoryScreen} />

      {/* Admin */}
      <Stack.Screen name="AdminHome" component={AdminHomeScreen} />
      <Stack.Screen name="AdminReportMessages" component={AdminReportMessagesScreen} options={{ title: 'Citizen Report Messages' }}/>

      <Stack.Screen name="AdminCitationReviews" component={AdminCitationReviewsScreen} options={{ title: 'Citation Review Administration' }}/>

      <Stack.Screen name="DispatchQueue" component={DispatchQueueScreen} />
      <Stack.Screen name="IncidentReview" component={IncidentReviewScreen} />
      <Stack.Screen name="AdminBackupRequests" component={AdminBackupRequestsScreen} />
      <Stack.Screen name="StaffManagement" component={StaffManagementScreen} options={{ title: 'Staff Management' }} />
      <Stack.Screen name="AdminRoster" component={AdminRosterScreen} />
      <Stack.Screen
        name="AdminShiftCreate"
        component={AdminShiftCreateScreen}
        options={{ title: 'Create Shift' }}
      />
      {/* Upcoming Features */}
      <Stack.Screen
        name="UpcomingFeatures"
        component={UpcomingFeaturesScreen}
        options={{ title: 'Upcoming Features' }}
      />
      <Stack.Screen
        name="ComingSoon"
        component={ComingSoonScreen}
        options={{ title: 'Coming Soon' }}
      />
    </Stack.Navigator>
  );
}

const styles = {
  loaderContainer: {
    flex: 1,
    justifyContent: 'center' as const,
    alignItems: 'center' as const
  }
};

// Existing session branches/routes inside the shared visual frame.
export default function AppNavigator() {
  return <AppFrame><AppNavigatorContent /></AppFrame>;
}
