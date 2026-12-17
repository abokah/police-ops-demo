// CITIZEN_HELP_FLOW_MVP_V1
import { returnToExistingOrNavigate } from '../services/navigationReturnCompatService';
// FORM_KEYBOARD_MVP_V1 - layout only; existing submission safeguards preserved.
import KeyboardForm from '../components/KeyboardForm';
import { Keyboard } from 'react-native';
// Explicit foreground GPS or written location. No fake 0/0 or automatic retries.
// Showcase prototype, not guaranteed dispatch or durable offline delivery.
import React, { useEffect, useRef, useState } from 'react';
import { Alert, AppState, Button, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import * as Location from 'expo-location';
import api from '../services/citizenApi';
import { getCitizenToken } from '../services/citizenSessionService';
type Fix = { latitude: number; longitude: number; accuracy: number | null; capturedAt: number };
type Payload = { requestType: string; description: string; urgencyLevel: 'HIGH'; latitude: number | null; longitude: number | null; locationText: string };
const MAX_AGE = 300000;
async function getFix(): Promise<Location.LocationObject> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try { return await Promise.race([Location.getCurrentPositionAsync({}), new Promise<never>((_r, reject) => {
    timer = setTimeout(() => reject(new Error('LOCATION_TIMEOUT')), 15000);
  })]); } finally { if (timer) clearTimeout(timer); }
}
export default function CitizenHelpScreen({navigation}:any) {
  const focused = useIsFocused();
  const [requestType, setType] = useState(''), [description, setDescription] = useState(''), [place, setPlace] = useState('');
  const [fix, setFix] = useState<Fix | null>(null);
  const [busy, setBusy] = useState(false), [uncertain, setUncertain] = useState(false), [notice, setNotice] = useState('');
  const alive = useRef(true), active = useRef(focused), revision = useRef(0), locked = useRef(false), unknown = useRef(false);
  const owner = useRef<string | null>(null);
  active.current = focused;
  function clearDraft() {
    revision.current += 1; owner.current = null;
    if (alive.current) { setType(''); setDescription(''); setPlace(''); setFix(null); }
  }
  useEffect(() => {
    alive.current = true;
    const sub = AppState.addEventListener('change', state => { if (state === 'background') clearDraft(); });
    return () => { alive.current = false; revision.current += 1; sub.remove(); };
  }, []);
  useEffect(() => { if (!focused) clearDraft(); }, [focused]);
  function finish() { locked.current = false; if (alive.current) setBusy(false); }
  async function capture() {
    if (locked.current || unknown.current) return;
    locked.current = true; setBusy(true); setFix(null); setNotice(''); const run = ++revision.current;
    try {
      const token = await getCitizenToken();
      if (!token) throw new Error('SESSION_REQUIRED');
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!alive.current || !active.current || run !== revision.current) return;
      if (permission.status !== 'granted') { Alert.alert('Location not captured', 'Describe your place or landmark instead. No coordinates will be invented.'); return; }
      const result = await getFix(); const current = await getCitizenToken();
      if (!alive.current || !active.current || AppState.currentState !== 'active' || run !== revision.current || current !== token) return;
      const { latitude, longitude, accuracy } = result.coords;
      if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180
        || !Number.isFinite(result.timestamp) || Math.abs(Date.now() - result.timestamp) > MAX_AGE) throw new Error('INVALID_FIX');
      owner.current = token;
      setFix({ latitude, longitude, capturedAt: result.timestamp, accuracy: typeof accuracy === 'number' && Number.isFinite(accuracy) && accuracy >= 0 ? accuracy : null });
      setNotice('Device-reported location captured. Review before sending; accuracy is not guaranteed.');
    } catch { if (alive.current && active.current && run === revision.current) Alert.alert('Location unavailable', 'Capture did not complete. Try capture again or enter a place or landmark. Nothing was submitted.'); }
    finally { finish(); }
  }
  async function send(payload: Payload, run: number, token: string) {
    let dispatched = false;
    try {
      if (!alive.current || !active.current || AppState.currentState !== 'active' || run !== revision.current || await getCitizenToken() !== token) {
        Alert.alert('Review again', 'Screen, session or location changed. Start a fresh review.'); return;
      }
      dispatched = true;
      const response = await api.post('/citizen/help-requests', payload);
      if (response.status !== 201) throw new Error('UNEXPECTED_RESPONSE');
      if (!alive.current || await getCitizenToken() !== token) return;
      clearDraft();
      const ref = typeof response.data?.request_number === 'string' ? response.data.request_number : '';
      setNotice('Submitted' + (ref ? ': ' + ref : '.'));
      Alert.alert('Submitted', ref ? 'Request reference: ' + ref : 'Help request sent successfully.');
    } catch (error: unknown) {
      // Never log raw Axios errors, tokens, request text or coordinates.
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (dispatched && !(typeof status === 'number' && [400, 401, 403, 404, 422].includes(status))) {
        unknown.current = true;
        if (alive.current) { setUncertain(true); setNotice('Outcome unknown. Do not send again; check My History or ask an operator to confirm.'); }
        Alert.alert('Check before sending again', 'This request may already be recorded. Do not retry automatically. Check My History. Duplicate-safe resubmission is not implemented in this MVP.');
      } else if (alive.current && active.current) Alert.alert('Not submitted', 'Check the fields and citizen session. The request was not accepted.');
    } finally { finish(); }
  }
  async function review() {
    Keyboard.dismiss();
    if (locked.current || unknown.current) return;
    const type = requestType.trim(), details = description.trim(), landmark = place.trim();
    if (type.length < 2 || details.length < 5) { Alert.alert('Check the fields', 'Enter a help type of at least 2 characters and a description of at least 5.'); return; }
    if (!fix && landmark.length < 3) { Alert.alert('Location required', 'Capture GPS or enter a place or landmark of at least 3 characters.'); return; }
    if (fix && Date.now() - fix.capturedAt > MAX_AGE) { revision.current += 1; setFix(null); Alert.alert('Location expired', 'Capture a fresh location or use a written description.'); return; }
    locked.current = true; setBusy(true); const run = revision.current;
    try {
      const token = await getCitizenToken();
      if (!alive.current || !active.current || AppState.currentState !== 'active' || run !== revision.current) { finish(); return; }
      if (!token || (fix && owner.current !== token)) { clearDraft(); finish(); Alert.alert('Session changed', 'Start again in the current citizen session.'); return; }
      const label = fix ? 'Device-reported GPS; estimated accuracy ' + (fix.accuracy === null ? 'unknown' : Math.round(fix.accuracy) + ' m') : 'Written location only; GPS not supplied';
      const payload: Payload = { requestType: type, description: details, urgencyLevel: 'HIGH', latitude: fix?.latitude ?? null, longitude: fix?.longitude ?? null,
        locationText: label + (landmark ? ' - ' + landmark : '') };
      const coordinates = fix ? '\n' + fix.latitude.toFixed(6) + ', ' + fix.longitude.toFixed(6) : '';
      Alert.alert('Review help request', 'Type: ' + type + '\n\n' + details + '\n\nLocation: ' + (landmark || 'Captured coordinates') + '\n' + label + coordinates + '\n\nSend? Submission does not confirm police dispatch.',
        [{ text: 'Cancel', style: 'cancel', onPress: finish }, { text: 'Send Request', onPress: () => { void send(payload, run, token); } }], { cancelable: false });
    } catch { finish(); Alert.alert('Unable to review', 'Check your citizen session. Nothing was submitted.'); }
  }
  const disabled = busy || uncertain;
  const [flowForeground,setFlowForeground]=useState(AppState.currentState==='active');
 useEffect(()=>{const sub=AppState.addEventListener('change',state=>{setFlowForeground(state==='active');if(state!=='active')setNotice('');});return()=>sub.remove();},[]);
 useEffect(()=>{if(!focused)setNotice('');},[focused]);
 function flowOpen(target:'CitizenHelpHistory'|'CitizenHome'){
  if(locked.current||busy)return;
  const go=()=>{if(alive.current&&!locked.current){Keyboard.dismiss();returnToExistingOrNavigate(navigation,target);}};
  if(unknown.current||uncertain){Alert.alert('Check the existing request first','The earlier request may already exist or may still finish. Opening history sends nothing and does not resolve uncertainty. Do not start a replacement request or clear app data.',[{text:'Stay Here',style:'cancel'},{text:target==='CitizenHelpHistory'?'Open My Help Requests':'Open Citizen Home',onPress:go}],{cancelable:false});}
  else if(requestType.trim()||description.trim()||place.trim()||fix){Alert.alert('Leave this unsent form?','Unsent text and captured GPS clear when this form loses focus. Nothing will be submitted by opening another screen.',[{text:'Keep Editing',style:'cancel'},{text:target==='CitizenHelpHistory'?'Open My Help Requests':'Open Citizen Home',onPress:go}],{cancelable:false});}
  else go();
 }
 return <KeyboardForm><ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
 <Text style={styles.heading}>Request Help</Text>
 <Text style={styles.note}>Demonstration prototype, not an operational emergency service. Submission does not confirm police dispatch or arrival. Use established emergency channels.</Text>
 {!focused||!flowForeground?<Text style={styles.notice}>The private help form is hidden while this screen is inactive. Return to the current citizen session before continuing.</Text>:<>
  {!!notice&&<View style={styles.card}><Text accessibilityLiveRegion="polite" style={styles.notice}>{notice}</Text><Text style={styles.note}>Next: open My Help Requests to check the current recorded request. Opening history does not send another request.</Text><Button title="My Help Requests" disabled={busy} onPress={()=>flowOpen('CitizenHelpHistory')}/></View>}
  {uncertain&&<View style={styles.card}><Text style={styles.section}>Outcome needs checking — do not send again</Text><Text style={styles.note}>The request may already be recorded or may still finish. Sending stays blocked in this form. Empty history is not proof of failure. This MVP is not a durable offline queue or a duplicate-safe resubmission service.</Text><Button title="Check My Help Requests — No Resend" disabled={busy} onPress={()=>flowOpen('CitizenHelpHistory')}/></View>}
  <View style={styles.card}>
   <Text style={styles.section}>1. Explain the help needed</Text>
   <Text style={styles.label}>Type of help</Text><TextInput style={styles.input} value={requestType} onChangeText={setType} editable={!disabled} maxLength={100} placeholder="For example: accident assistance"/>
   <Text style={styles.label}>Describe the issue</Text><TextInput style={[styles.input,styles.multiline]} value={description} onChangeText={setDescription} editable={!disabled} maxLength={5000} multiline placeholder="What happened and what help is needed?"/>
  </View>
  <View style={styles.card}>
   <Text style={styles.section}>2. Describe where help is needed</Text>
   <Text style={styles.note}>A written place or landmark is enough when GPS is not supplied. Capture location only if you choose; there is no background tracking.</Text>
   <Text style={styles.label}>Place, address or nearby landmark</Text><TextInput style={[styles.input,styles.multiline]} value={place} onChangeText={setPlace} editable={!disabled} maxLength={350} multiline placeholder="Describe where help is needed"/>
   <Button title="Use Current Location" onPress={()=>{void capture();}} disabled={disabled}/>
   {fix?<><Text selectable style={styles.label}>{fix.latitude.toFixed(6)}, {fix.longitude.toFixed(6)}</Text><Text style={styles.note}>Estimated accuracy: {fix.accuracy===null?'unknown':Math.round(fix.accuracy)+' m'}. Device-reported, not independently verified.</Text><Button title="Remove Captured Location" disabled={disabled} onPress={()=>{revision.current+=1;owner.current=null;setFix(null);}}/></>:<Text style={styles.note}>No GPS captured. Enter a written location to send without coordinates; no fake coordinates are supplied.</Text>}
  </View>
  <View style={styles.card}>
   <Text style={styles.section}>3. Review before sending</Text>
   <Text style={styles.note}>Review opens the existing confirmation; it does not send until you choose Send Request there. This prototype submits its existing fixed HIGH urgency value, not a promise of dispatch priority.</Text>
   <Button title={busy?'Please wait...':'Review Help Request'} disabled={disabled} onPress={()=>{void review();}}/>
   <Text style={styles.note}>Stay signed in while sending. Unsent text and GPS clear when leaving this screen or backgrounding the app. Transient notices are not durable submission receipts.</Text>
  </View>
  <View style={styles.card}><Text style={styles.section}>Already sent a request?</Text><Text style={styles.note}>Open your saved requests rather than filling out another form to check progress. If a send was uncertain, do not submit a replacement.</Text><Button title="My Help Requests" disabled={busy} onPress={()=>flowOpen('CitizenHelpHistory')}/></View>
  <Button title="Citizen Home" disabled={busy} onPress={()=>flowOpen('CitizenHome')}/>
 </>}
 </ScrollView></KeyboardForm>;
}
const styles = StyleSheet.create({ container: { padding: 20, paddingBottom: 40 },
  heading: { fontSize: 26, fontWeight: '700', color: '#12304a', marginBottom: 10 },
  section: { fontSize: 20, fontWeight: '700', color: '#12304a' },
  label: { fontSize: 15, fontWeight: '600', marginVertical: 8 },
  note: { color: '#455766', lineHeight: 20, marginVertical: 10 },
  input: { borderWidth: 1, borderColor: '#aab8c2', borderRadius: 8, padding: 12, marginBottom: 10, backgroundColor: '#fff' },
  multiline: { minHeight: 85, textAlignVertical: 'top' },
  card: { padding: 14, borderWidth: 1, borderColor: '#c5d3df', borderRadius: 12, backgroundColor: '#f3f7fa', marginVertical: 12 },
  notice: { padding: 12, backgroundColor: '#e9f2fa', marginVertical: 12, lineHeight: 21 }
});
