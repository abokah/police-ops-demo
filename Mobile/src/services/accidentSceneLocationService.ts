// NEW FILE: Mobile/src/services/accidentSceneLocationService.ts
// Explicit, foreground-only native device-location capture for a scene draft.
// Uses the installed expo-location package. No dependency/install changes.
// ONE accepted sample from a short foreground subscription, then remove it.
// No last-known fallback, background tasks, network/save calls, queues or logging.
// Caller must separately verify officer/session/access before starting AND before
// applying the returned sample. guard must invalidate on blur, account/API change,
// backgrounding, leaving the editable form or changing the reviewed draft.
// Capturing does NOT prepare/send a save or mutate any protected pending body.
// Coordinates/accuracy/device clock are UNVERIFIED provider claims, not proof.
// Reported approximate permission is not silently promoted to precise permission.
// Missing accuracy remains null. No manual fallback is silently labelled GPS.
// Only four capture values map to the existing DEVICE_GPS save contract; permission
// precision and mock-flag availability are transient UI warnings, not stored audit
// provenance. Never add unsupported fields to the strict save request.
// The age check uses the DEVICE clock only, not a trusted server clock. No guarantee
// of physical presence, provider authenticity, medical certainty or legal fault.
// Native permission/subscription creation cannot always be interrupted. A late
// subscription handle is removed without delivering a late result. Serialize
// native setup until it settles; a failed removal blocks further capture safely.
// Permission dialogs that background/inactivate the app cancel this attempt;
// after permission is granted, start a NEW explicit capture from an active form.
// Do not run phone capture/save tests until the editor integration is compiled.

import * as Location from 'expo-location';
import { AppState, Platform } from 'react-native';

export type SceneLocationCaptureGuard = () => boolean;
export type SceneLocationCaptureFailureKind =
  | 'CANCELLED' | 'BUSY' | 'UNSUPPORTED' | 'PERMISSION'
  | 'SERVICES_DISABLED' | 'TIMEOUT' | 'PROVIDER' | 'INVALID_SAMPLE' | 'MOCKED';

export class SceneLocationCaptureFailure extends Error {
  constructor(message: string, public readonly kind: SceneLocationCaptureFailureKind) {
    super(message);
    this.name = 'SceneLocationCaptureFailure';
  }
}

export interface CapturedSceneLocation {
  readonly latitude: number;
  readonly longitude: number;
  readonly accuracyMeters: number | null;
  readonly deviceReportedAt: string;
  readonly permissionPrecision: 'APPROXIMATE' | 'PRECISE' | 'UNSPECIFIED';
  readonly mockFlag: 'NOT_FLAGGED_BY_PROVIDER' | 'NOT_REPORTED';
}

export interface SceneLocationCapture {
  readonly result: Promise<CapturedSceneLocation>;
  cancel: () => void;
}

// Prototype capture limits, NOT official incident/evidence standards.
const CAPTURE_TIMEOUT_MS = 45000;
const MAX_DEVICE_SAMPLE_AGE_MS = 30000;
const MAX_FUTURE_DEVICE_SKEW_MS = 5000;
let nativeCaptureOccupied = false;

export function isSceneLocationCaptureBusy(): boolean {
  return nativeCaptureOccupied;
}

function precision(permission: Location.LocationPermissionResponse): CapturedSceneLocation['permissionPrecision'] {
  if (permission.android?.accuracy === 'coarse' || permission.ios?.accuracy === 'reduced') return 'APPROXIMATE';
  if (permission.android?.accuracy === 'fine' || permission.ios?.accuracy === 'full') return 'PRECISE';
  return 'UNSPECIFIED';
}

function checkedSample(
  sample: Location.LocationObject,
  permissionPrecision: CapturedSceneLocation['permissionPrecision']
): CapturedSceneLocation {
  const c = sample?.coords;
  if (!c || !Number.isFinite(c.latitude) || c.latitude < -90 || c.latitude > 90
    || !Number.isFinite(c.longitude) || c.longitude < -180 || c.longitude > 180
    || (c.accuracy !== null && (!Number.isFinite(c.accuracy) || c.accuracy < 0 || c.accuracy > 100000))) {
    throw new SceneLocationCaptureFailure('Device location fields are unavailable or outside supported ranges. Capture again explicitly or use manual/not-recorded location.', 'INVALID_SAMPLE');
  }
  if (sample.mocked === true) {
    throw new SceneLocationCaptureFailure('The provider flagged this location as simulated. It was not applied as a live capture. Use a clearly labelled manual test location instead.', 'MOCKED');
  }
  if (!Number.isFinite(sample.timestamp)) {
    throw new SceneLocationCaptureFailure('Device location timestamp unavailable. Use a new capture or manual location.', 'INVALID_SAMPLE');
  }
  const date = new Date(sample.timestamp);
  const age = Date.now() - sample.timestamp;
  if (!Number.isFinite(date.getTime()) || age > MAX_DEVICE_SAMPLE_AGE_MS || age < -MAX_FUTURE_DEVICE_SKEW_MS) {
    throw new SceneLocationCaptureFailure('Location timestamp is not recent relative to the phone clock. No timestamp was replaced or invented. Check device settings and capture again, or use manual location.', 'INVALID_SAMPLE');
  }
  return Object.freeze({
    latitude: c.latitude, longitude: c.longitude, accuracyMeters: c.accuracy,
    deviceReportedAt: date.toISOString(), permissionPrecision,
    mockFlag: sample.mocked === false ? 'NOT_FLAGGED_BY_PROVIDER' : 'NOT_REPORTED'
  });
}

// Call only after an explicit capture-button action. No side effects on import.
export function startSceneLocationCapture(guard: SceneLocationCaptureGuard): SceneLocationCapture {
  if (Platform.OS !== 'android' && Platform.OS !== 'ios') {
    throw new SceneLocationCaptureFailure('This prototype capture is for the native Android/iOS app. Manual location remains available.', 'UNSUPPORTED');
  }
  const validContext = () => {
    try { return AppState.currentState === 'active' && guard(); } catch { return false; }
  };
  if (!validContext()) throw new SceneLocationCaptureFailure('Capture requires the same active editable officer form. Refresh before trying again.', 'CANCELLED');
  if (nativeCaptureOccupied) throw new SceneLocationCaptureFailure('An earlier native location operation is still settling. Do not start overlapping captures; manual/not-recorded location remains available.', 'BUSY');
  nativeCaptureOccupied = true;

  let closed = false;
  let checksPending = true;
  let setupPending = false;
  let subscription: Location.LocationSubscription | null = null;
  let appListener: ReturnType<typeof AppState.addEventListener> | null = null;
  let timeout: ReturnType<typeof setTimeout> | null = null;
  let guardTimer: ReturnType<typeof setInterval> | null = null;
  let resolveResult!: (value: CapturedSceneLocation) => void;
  let rejectResult!: (error: SceneLocationCaptureFailure) => void;
  const result = new Promise<CapturedSceneLocation>((resolve, reject) => {
    resolveResult = resolve; rejectResult = reject;
  });
  const releaseIfStopped = () => {
    if (closed && !checksPending && !setupPending && subscription === null) nativeCaptureOccupied = false;
  };
  const removeSubscription = () => {
    if (subscription) {
      try { subscription.remove(); subscription = null; }
      catch { /* Keep the native capture gate closed; do not log sample/errors. */ }
    }
    releaseIfStopped();
  };
  const finish = (value: CapturedSceneLocation | null, failure: SceneLocationCaptureFailure | null) => {
    if (closed) return;
    closed = true;
    if (timeout !== null) clearTimeout(timeout);
    if (guardTimer !== null) clearInterval(guardTimer);
    try { appListener?.remove(); } catch { /* No location data in logs. */ }
    removeSubscription();
    if (failure) rejectResult(failure);
    else if (value) resolveResult(value);
  };
  const cancel = () => finish(null, new SceneLocationCaptureFailure('Location capture cancelled. Nothing was applied or saved. Start a fresh explicit capture only from the active officer form.', 'CANCELLED'));
  const continueCapture = () => {
    if (closed) return false;
    if (!validContext()) { cancel(); return false; }
    return true;
  };
  appListener = AppState.addEventListener('change', state => { if (state !== 'active') cancel(); });
  // This checks lifecycle/context only. It does not poll GPS or the server.
  guardTimer = setInterval(() => { if (!closed && !validContext()) cancel(); }, 200);
  timeout = setTimeout(() => finish(null, new SceneLocationCaptureFailure('No usable location completed within 45 seconds. No sample was applied. Manual/not-recorded location remains available; retry capture only explicitly.', 'TIMEOUT')), CAPTURE_TIMEOUT_MS);

  const initialise = async () => {
    try {
      let permission = await Location.getForegroundPermissionsAsync();
      if (!continueCapture()) return;
      if (!permission.granted) {
        if (!permission.canAskAgain) {
          finish(null, new SceneLocationCaptureFailure('Foreground location permission is denied. You can change the permission in device settings or use manual/not-recorded location. No background permission is required.', 'PERMISSION'));
          return;
        }
        permission = await Location.requestForegroundPermissionsAsync();
        if (!continueCapture()) return;
      }
      if (!permission.granted) {
        finish(null, new SceneLocationCaptureFailure('Foreground location permission was not granted. Your existing location is unchanged. Manual/not-recorded location remains available.', 'PERMISSION'));
        return;
      }
      const enabled = await Location.hasServicesEnabledAsync();
      if (!continueCapture()) return;
      if (!enabled) {
        finish(null, new SceneLocationCaptureFailure('Device location services are off. Turn them on yourself and capture explicitly, or use manual/not-recorded location.', 'SERVICES_DISABLED'));
        return;
      }
      const permissionPrecision = precision(permission);
      setupPending = true;
      // A short foreground watch provides a removable handle; stop at one sample.
      // Do not use a cached last-known sample or a background location task.
      void Location.watchPositionAsync({
        accuracy: Location.Accuracy.High, distanceInterval: 0, timeInterval: 1000,
        mayShowUserSettingsDialog: false
      }, sample => {
        if (!continueCapture()) return;
        try { finish(checkedSample(sample, permissionPrecision), null); }
        catch (e) {
          finish(null, e instanceof SceneLocationCaptureFailure ? e
            : new SceneLocationCaptureFailure('Device sample could not be validated. Existing location is unchanged.', 'INVALID_SAMPLE'));
        }
      }, () => finish(null, new SceneLocationCaptureFailure('Device location provider failed. Existing location is unchanged. Capture again explicitly or use manual/not-recorded location.', 'PROVIDER')))
        .then(handle => {
          setupPending = false; subscription = handle;
          if (closed) removeSubscription();
          else if (!validContext()) cancel();
        }, () => {
          setupPending = false;
          finish(null, new SceneLocationCaptureFailure('Could not start the foreground location provider. Existing location is unchanged. Use manual/not-recorded location or try explicitly again.', 'PROVIDER'));
          releaseIfStopped();
        });
    } catch {
      // Native messages may include sensitive details; return a fixed explanation.
      finish(null, new SceneLocationCaptureFailure('Could not check foreground permission or start location capture. Nothing was applied or saved. Manual/not-recorded location remains available.', 'PROVIDER'));
    } finally {
      checksPending = false;
      releaseIfStopped();
    }
  };
  void initialise();
  return { result, cancel };
}
