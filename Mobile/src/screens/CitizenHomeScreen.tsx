// CITIZEN_HELP_FLOW_MVP_V1
// CITIZEN_REPORT_FLOW_MVP_V1
// CITIZEN_REPORT_MESSAGES_MVP_V1
// CITIZEN_DEMO_REGISTRATION_MVP_V1
// CITIZEN_PASSWORD_MVP_V1
// CITIZEN_PROFILE_MVP_V1
// CITIZEN_UPDATES_INBOX_MVP_V1
import CitizenUpdatesEntry from '../components/CitizenUpdatesEntry';
// CITATION_REVIEW_MVP_V1
// SHOWCASE_HOME_POLISH_V1 - presentation only; existing session/navigation behavior retained.
import { appTheme } from '../config/appTheme';
import React, { useRef, useState } from 'react';
import {
  Alert,
  Button,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { logoutCitizen } from '../services/citizenAuth';

const C = appTheme.colors;

export default function CitizenHomeScreen({ navigation }: any) {
  const [flowReportToolsOpen,setFlowReportToolsOpen]=useState(false),[flowFinesOpen,setFlowFinesOpen]=useState(false),[flowAccountOpen,setFlowAccountOpen]=useState(false),[flowAboutOpen,setFlowAboutOpen]=useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const logoutInProgress = useRef(false);

  async function handleCitizenLogout() {
    if (logoutInProgress.current) return;

    logoutInProgress.current = true;
    setLoggingOut(true);

    try {
      await logoutCitizen();

      navigation.reset({
        index: 0,
        routes: [{ name: 'CitizenLogin' }]
      });
    } catch {
      Alert.alert(
        'Logout could not finish',
        'Could not clear the citizen session. Please try again.'
      );
    } finally {
      logoutInProgress.current = false;
      setLoggingOut(false);
    }
  }

  return (
 <ScrollView contentContainerStyle={styles.container}>
  <View style={styles.hero}>
   <Text style={styles.brand}>{appTheme.branding.appName}</Text>
   <Text style={styles.brandSubtitle}>{appTheme.branding.subtitle}</Text>
   <Text style={styles.heading}>Citizen Services</Text>
   <Text style={styles.heroSubtitle}>Choose a service, then follow your saved activity.</Text>
  </View>
  <Text style={styles.notice}>Demonstration prototype only. Not an operational emergency service or guaranteed police dispatch. Use established emergency channels. Payments are simulated and collect no money. Identity and privacy safeguards are not production-complete; use demonstration data only.</Text>
  <Text style={styles.sectionHeading}>Your updates</Text>
  <CitizenUpdatesEntry navigation={navigation} disabled={loggingOut}/>
  <View style={styles.card}>
   <Text style={styles.cardTitle}>Reports</Text>
   <Text style={styles.text}>1. Write and review. 2. Submit once. 3. Open the saved report for progress, optional photos and messages.</Text>
   <View style={styles.action}><Button title="Start or Resume a Report" onPress={()=>navigation.navigate('CitizenReport')} disabled={loggingOut}/></View>
   <Text style={styles.helperText}>Resume opens any retained submission state. It does not send automatically or replace an uncertain attempt.</Text>
   <View style={styles.action}><Button title="My Reports and Progress" onPress={()=>navigation.navigate('CitizenReportHistory')} disabled={loggingOut}/></View>
   <Text style={styles.helperText}>Choose your report there. Its photos and messages stay linked to that report; no copying tracking IDs.</Text>
   <Button title={flowReportToolsOpen?'Hide Other Report Tools':'Other Report Tools'} onPress={()=>setFlowReportToolsOpen(v=>!v)} disabled={loggingOut}/>
   {flowReportToolsOpen&&<View style={styles.inner}><Text style={styles.helperText}>The conversation browser is still available. For a guided path, open a report from My Reports and Progress instead.</Text><Button title="Browse My Report Conversations" onPress={()=>navigation.navigate('CitizenReportMessages',{entry:undefined,reportId:undefined,sourceMessageId:undefined})} disabled={loggingOut}/></View>}
  </View>
  <View style={styles.card}>
   <Text style={styles.cardTitle}>Help requests</Text>
   <Text style={styles.text}>Request help, then use your history to follow recorded response information. Response and ETA entries are not live tracking or guaranteed arrival.</Text>
   <View style={styles.action}><Button title="Request Help" onPress={()=>navigation.navigate('CitizenHelp')} disabled={loggingOut}/></View>
   <Button title="My Help Requests" onPress={()=>navigation.navigate('CitizenHelpHistory')} disabled={loggingOut}/>
  </View>
  <View style={styles.card}>
   <Text style={styles.cardTitle}>Citations, fines and reviews</Text>
   <Text style={styles.text}>Look up authorized citations, inspect simulated payment records or follow a citation review. No real payments or official appeal outcome is provided.</Text>
   <Button title={flowFinesOpen?'Hide Citation and Payment Options':'Show Citation and Payment Options'} onPress={()=>setFlowFinesOpen(v=>!v)} disabled={loggingOut}/>
   {flowFinesOpen&&<View style={styles.inner}>
    <View style={styles.action}><Button title="Find Citation / Pay Fine - Simulated" onPress={()=>navigation.navigate('CitizenCitationLookup')} disabled={loggingOut}/></View>
    <View style={styles.action}><Button title="Payment History - Simulated" onPress={()=>navigation.navigate('CitizenPaymentHistory')} disabled={loggingOut}/></View>
    <Button title="Citation Review Requests - Prototype" onPress={()=>navigation.navigate('CitizenCitationReviews')} disabled={loggingOut}/>
   </View>}
  </View>
  <View style={styles.card}>
   <Text style={styles.cardTitle}>Account and security</Text>
   <Text style={styles.helperText}>Profile, password and retained demonstration-registration details.</Text>
   <Button title={flowAccountOpen?'Hide Account Options':'Show Account Options'} onPress={()=>setFlowAccountOpen(v=>!v)} disabled={loggingOut}/>
   {flowAccountOpen&&<View style={styles.inner}>
    <View style={styles.action}><Button title="My Citizen Account - Prototype" onPress={()=>navigation.navigate('CitizenAccount')} disabled={loggingOut}/></View>
    <View style={styles.action}><Button title="Password and Security - HTTPS Required" onPress={()=>navigation.navigate('CitizenPassword')} disabled={loggingOut}/></View>
    <Button title="Registration Reference - Prototype" onPress={()=>navigation.navigate('CitizenRegistration')} disabled={loggingOut}/>
   </View>}
  </View>
  <View style={styles.card}>
   <Button title={flowAboutOpen?'Hide Prototype Information':'About This Prototype and Roadmap'} onPress={()=>setFlowAboutOpen(v=>!v)} disabled={loggingOut}/>
   {flowAboutOpen&&<View style={styles.inner}><Text style={styles.helperText}>Upcoming features are placeholders, not operational services. Opening them does not submit a request, collect money or provide emergency assistance.</Text><Button title="Upcoming Citizen Features" onPress={()=>navigation.navigate('UpcomingFeatures',{audience:'citizen'})} disabled={loggingOut}/></View>}
  </View>
  <View style={styles.action}><Button title="Back to Main Login" onPress={()=>navigation.navigate('Login')} disabled={loggingOut}/></View>
  <Text style={styles.helperText}>Main Login does not sign you out. Use Log Out below to clear only the citizen session; retained work is not cleared.</Text>
  <View style={styles.action}><Button title={loggingOut?'Logging Out...':'Log Out of Citizen Account'} onPress={handleCitizenLogout} disabled={loggingOut} color="#B00020"/></View>
 </ScrollView>
);
}

const styles=StyleSheet.create({
 container:{flexGrow:1,padding:20,paddingBottom:40,backgroundColor:C.background},
 hero:{padding:20,backgroundColor:C.primary,borderRadius:14,marginBottom:16},
 brand:{color:C.onPrimary,fontSize:15,fontWeight:'700'},
 brandSubtitle:{color:C.onPrimary,fontSize:12,lineHeight:18,marginTop:4},
 heading:{color:C.onPrimary,fontSize:28,fontWeight:'700',marginTop:16,marginBottom:8},
 heroSubtitle:{color:C.onPrimary,fontSize:16,lineHeight:23},
 card:{padding:16,borderRadius:12,borderWidth:1,borderColor:C.border,backgroundColor:C.card,marginBottom:16},
 cardTitle:{fontSize:21,fontWeight:'700',color:C.text,marginBottom:8},
 text:{fontSize:15,lineHeight:23,color:C.muted,marginBottom:14},
 notice:{fontSize:13,lineHeight:20,color:C.warningText,marginBottom:16},
 helperText:{fontSize:13,lineHeight:20,color:C.muted,marginBottom:12},
 sectionHeading:{fontSize:19,fontWeight:'700',color:C.text,marginBottom:12},
 action:{marginBottom:12},inner:{paddingTop:14}
});
