// CITIZEN_PASSWORD_MVP_V1
import { captureCitizenBinding as storageCaptureCitizenBinding,reserveCitizenLogin as storageReserveCitizenLogin,conditionalCitizenSave as storageConditionalCitizenSave,conditionalCitizenDelete as storageConditionalCitizenDelete } from './secureSessionStorage';
import type { CitizenSessionBinding } from './secureSessionStorage';
import {
  readSecureSession,
  writeSecureSession,
  deleteSecureSession
} from './secureSessionStorage';

export interface CitizenProfile {
  id: string;
  email: string;
  displayName: string;
}

function validCitizen(value: any): value is CitizenProfile {
  return (
    typeof value?.id === 'string' &&
    typeof value?.email === 'string' &&
    typeof value?.displayName === 'string'
  );
}

export async function getCitizenToken(): Promise<string | null> {
  const session = await readSecureSession('citizen');

  if (!session) return null;

  if (!validCitizen(session.profile)) {
    throw new Error('Stored citizen profile is invalid.');
  }

  return session.token;
}

export async function getCitizenProfile(): Promise<CitizenProfile | null> {
  const session = await readSecureSession('citizen');

  if (!session) return null;

  if (!validCitizen(session.profile)) {
    throw new Error('Stored citizen profile is invalid.');
  }

  return session.profile;
}

export async function saveCitizenSession(
  token: string,
  profile: CitizenProfile
): Promise<void> {
  if (!validCitizen(profile)) {
    throw new Error('Cannot store an invalid citizen profile.');
  }

  await writeSecureSession('citizen', token, {
    id: profile.id,
    email: profile.email,
    displayName: profile.displayName
  });
}

export async function clearCitizenSession(): Promise<void> {
  await deleteSecureSession('citizen');
}

// CITIZEN_PASSWORD_MVP_V1. Do not expose bindings to logs/files/route parameters.
export type { CitizenSessionBinding } from './secureSessionStorage';
export const captureCitizenSessionBinding=storageCaptureCitizenBinding;
export const beginCitizenLoginAttempt=storageReserveCitizenLogin;
export async function saveCitizenSessionIfMatches(expected:CitizenSessionBinding,token:string,profile:CitizenProfile,allowed:()=>boolean=()=>true){if(!validCitizen(profile))throw new Error('INVALID_CITIZEN_PROFILE');return storageConditionalCitizenSave(expected,token,{id:profile.id,email:profile.email,displayName:profile.displayName},allowed);}
export const clearCitizenSessionIfMatches=storageConditionalCitizenDelete;
