// CITIZEN_PASSWORD_MVP_V1
import * as CitizenBindingCrypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { appConfig } from '../config/appConfig';

type SessionKind = 'officer' | 'citizen';

interface SessionEnvelope {
  version: 1;
  backend: string;
  token: string;
  profile: unknown;
}

const keys = {
  officer: 'police_secure_officer_session_v1',
  citizen: 'police_secure_citizen_session_v1'
};

const legacyKeys = {
  officer: ['police_app_token', 'police_app_officer'],
  citizen: ['police_app_citizen_token', 'police_app_citizen_profile']
};

const options: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY
};

let citizenLoginEpoch=0;
let storageLock: Promise<unknown> = Promise.resolve();

function serialized<T>(operation: () => Promise<T>): Promise<T> {
  const next = storageLock.then(operation);

  storageLock = next.then(
    () => undefined,
    () => undefined
  );

  return next;
}

async function ensureAvailable() {
  if (!(await SecureStore.isAvailableAsync())) {
    throw new Error(
      'Protected session storage is unavailable on this platform.'
    );
  }
}

export async function readSecureSession(
  kind: SessionKind
): Promise<SessionEnvelope | null> {
  return serialized(async () => {
    await ensureAvailable();

    // Remove old credentials only. Never clear all AsyncStorage.
    await AsyncStorage.multiRemove(legacyKeys[kind]);

    const raw = await SecureStore.getItemAsync(keys[kind], options);

    if (!raw) return null;

    const parsed = JSON.parse(raw);

    if (
      parsed?.version !== 1 ||
      typeof parsed.backend !== 'string' ||
      typeof parsed.token !== 'string' ||
      !parsed.token ||
      !parsed.profile ||
      typeof parsed.profile !== 'object'
    ) {
      throw new Error('Stored session has an invalid format.');
    }

    // Never automatically use credentials against another configured URL.
    if (parsed.backend !== appConfig.apiBaseUrl) {
      return null;
    }

    return parsed;
  });
}

export async function writeSecureSession(
  kind: SessionKind,
  token: string,
  profile: unknown
): Promise<void> {
  if (typeof token !== 'string' || !token) {
    throw new Error('Cannot store an empty session token.');
  }

  await serialized(async () => {
    if (kind === 'citizen') citizenLoginEpoch++;

    await ensureAvailable();
    await AsyncStorage.multiRemove(legacyKeys[kind]);

    const value: SessionEnvelope = {
      version: 1,
      backend: appConfig.apiBaseUrl,
      token,
      profile
    };

    await SecureStore.setItemAsync(
      keys[kind],
      JSON.stringify(value),
      options
    );
  });
}

export async function deleteSecureSession(
  kind: SessionKind
): Promise<void> {
  await serialized(async () => {
    if (kind === 'citizen') citizenLoginEpoch++;

    await ensureAvailable();

    // Fail visibly if deletion cannot complete.
    await SecureStore.deleteItemAsync(keys[kind], options);
    await AsyncStorage.multiRemove(legacyKeys[kind]);
  });
}

// CITIZEN_PASSWORD_MVP_V1: compare AND write/delete inside the SAME serialization.
export type CitizenSessionBinding={backend:string;token:string|null;fingerprint:string;epoch:number};
async function boundCitizenSnapshot():Promise<CitizenSessionBinding>{await ensureAvailable();const backend=appConfig.apiBaseUrl,raw=await SecureStore.getItemAsync(keys.citizen,options);let token:string|null=null;if(raw!==null){try{const p=JSON.parse(raw);if(p?.version===1&&p.backend===backend&&typeof p.token==='string'&&p.token&&p.profile&&typeof p.profile==='object')token=p.token;}catch{/* Explicit login can replace this one corrupt credential envelope after CAS. */}}return {backend,token,fingerprint:await CitizenBindingCrypto.digestStringAsync(CitizenBindingCrypto.CryptoDigestAlgorithm.SHA256,JSON.stringify([backend,raw])),epoch:citizenLoginEpoch};}
function bindingEqual(a:CitizenSessionBinding,b:CitizenSessionBinding){return a.backend===b.backend&&a.token===b.token&&a.fingerprint===b.fingerprint&&a.epoch===b.epoch;}
export const captureCitizenBinding=()=>serialized(()=>boundCitizenSnapshot());
export const reserveCitizenLogin=()=>serialized(async()=>{citizenLoginEpoch++;return boundCitizenSnapshot();});
export function conditionalCitizenSave(expected:CitizenSessionBinding,token:string,profile:unknown,allowed:()=>boolean=()=>true):Promise<boolean>{return serialized(async()=>{const now=await boundCitizenSnapshot();if(!bindingEqual(now,expected)||!allowed())return false;if(typeof token!=='string'||!token||!profile||typeof profile!=='object')throw new Error('INVALID_CITIZEN_SESSION');await AsyncStorage.multiRemove(legacyKeys.citizen);if(appConfig.apiBaseUrl!==expected.backend||citizenLoginEpoch!==expected.epoch||!allowed())return false;await SecureStore.setItemAsync(keys.citizen,JSON.stringify({version:1,backend:expected.backend,token,profile}),options);citizenLoginEpoch++;return true;});}
export function conditionalCitizenDelete(expected:CitizenSessionBinding,onDeleted:()=>void=()=>{}):Promise<boolean>{return serialized(async()=>{const now=await boundCitizenSnapshot();if(!expected.token||!bindingEqual(now,expected))return false;await SecureStore.deleteItemAsync(keys.citizen,options);citizenLoginEpoch++;await AsyncStorage.multiRemove(legacyKeys.citizen);onDeleted();return true;});}
