// NEW FILE: Mobile/src/config/appTheme.ts
// SAVE AS appTheme.ts in Mobile/src/config (not screens or services).
// Approximate visual palette/layout from the supplied LERMA PDF mockup.
// These are design choices, not measured official police brand values.
// Styling only: no changes to permissions, login, queues or API calls.
// Existing screens must import/use the theme before their appearance changes.
// For colored filled buttons, use Pressable with these styles, not native
// Button alone (its color behavior differs between Android and iOS).

import { StyleSheet } from 'react-native';

export const appTheme = {
  branding: {
    appName: 'LERMA',
    subtitle: 'Law Enforcement Records Management'
  },
  colors: {
    background: '#191919',
    surface: '#141414',
    card: '#202020',
    input: '#2B2B2B',
    border: '#414141',
    primary: '#064FB6',
    primaryPressed: '#043B89',
    onPrimary: '#FFFFFF',
    text: '#F2F2F2',
    muted: '#B8BBC2',
    link: '#80B9FF',
    danger: '#D93434',
    dangerPressed: '#AC2525',
    errorText: '#FFB4AB',
    successText: '#8ADDB0',
    warningText: '#F3C15C',
    disabled: '#3C424A',
    disabledText: '#CBD0D7',
    overlay: 'rgba(0,0,0,0.72)'
  },
  spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 },
  radius: { sm: 6, md: 10, lg: 14 },
  minimumButtonHeight: 48
} as const;

const C = appTheme.colors;
export const appStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.background },
  content: { padding: 20, paddingBottom: 36 },
  header: { backgroundColor: C.primary, paddingHorizontal: 20, paddingVertical: 16 },
  headerBrand: { color: C.onPrimary, fontSize: 15, fontWeight: '700' },
  headerTitle: { color: C.onPrimary, fontSize: 22, fontWeight: '700', marginTop: 6 },
  headerSubtitle: { color: C.onPrimary, fontSize: 13, marginTop: 4 },
  title: { color: C.text, fontSize: 24, fontWeight: '700', marginBottom: 12 },
  sectionTitle: { color: C.text, fontSize: 18, fontWeight: '700', marginTop: 24, marginBottom: 12 },
  body: { color: C.text, fontSize: 16, lineHeight: 23 },
  muted: { color: C.muted, fontSize: 14, lineHeight: 20 },
  label: { color: C.muted, fontSize: 13, fontWeight: '600', marginBottom: 6 },
  value: { color: C.text, fontSize: 16, marginBottom: 12 },
  card: { backgroundColor: C.card, borderRadius: 10, borderWidth: 1, borderColor: C.border, padding: 16, marginBottom: 12 },
  cardTitle: { color: C.text, fontSize: 17, fontWeight: '700', marginBottom: 8 },
  divider: { borderBottomWidth: 1, borderBottomColor: C.border, marginVertical: 14 },
  input: { backgroundColor: C.input, borderColor: C.border, borderWidth: 1, borderRadius: 6,
    color: C.text, paddingHorizontal: 12, paddingVertical: 12, fontSize: 16, marginBottom: 14 },
  inputMultiline: { minHeight: 96, textAlignVertical: 'top' },
  readOnly: { backgroundColor: C.surface, borderColor: C.border, borderWidth: 1, borderRadius: 6, padding: 12, marginBottom: 14 },
  button: { minHeight: 48, backgroundColor: C.primary, borderRadius: 6, paddingHorizontal: 16,
    paddingVertical: 13, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  buttonPressed: { backgroundColor: C.primaryPressed },
  buttonText: { color: C.onPrimary, fontWeight: '700', fontSize: 16, textAlign: 'center' },
  secondaryButton: { backgroundColor: C.input, borderWidth: 1, borderColor: C.border },
  dangerButton: { backgroundColor: C.danger },
  dangerButtonPressed: { backgroundColor: C.dangerPressed },
  disabledButton: { backgroundColor: C.disabled },
  disabledButtonText: { color: C.disabledText },
  badge: { alignSelf: 'flex-start', backgroundColor: C.input, borderRadius: 6,
    paddingHorizontal: 10, paddingVertical: 5, marginVertical: 6 },
  badgeText: { color: C.text, fontWeight: '600', fontSize: 13 },
  notice: { color: C.warningText, fontSize: 14, lineHeight: 20, marginVertical: 12 },
  error: { color: C.errorText, fontSize: 14, lineHeight: 20, marginVertical: 12 },
  success: { color: C.successText, fontSize: 14, lineHeight: 20, marginVertical: 12 },
  link: { color: C.link, fontSize: 14, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center' },
  spacer: { height: 12 },
  modalBackdrop: { flex: 1, backgroundColor: C.overlay, padding: 20, justifyContent: 'center' },
  modalCard: { backgroundColor: C.card, borderRadius: 14, borderWidth: 1,
    borderColor: C.border, padding: 20, maxHeight: '90%' }
});

// Common TextInput props for dark inputs. Screens must still supply their
// own value/onChangeText/editable props and keep existing validation.
export const darkInputProps = {
  placeholderTextColor: appTheme.colors.muted,
  selectionColor: appTheme.colors.link,
  keyboardAppearance: 'dark' as const
};

// Do not render mockup labels such as Active Duty, biometrics, assigned
// case counts or advanced security as facts unless supported by real data
// and implemented functionality. Use an approved logo asset separately;
// the small PDF badge image is not bundled by this theme.
