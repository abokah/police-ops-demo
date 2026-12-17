import {
  readSecureSession,
  writeSecureSession,
  deleteSecureSession
} from './secureSessionStorage';

// Legacy key names retained for compatibility/documentation.
// Do not use them to read credentials directly.
export const TOKEN_KEY = 'police_app_token';
export const OFFICER_KEY = 'police_app_officer';

export interface StoredOfficer {
  id: string;
  policeId: string;
  role: string;
}

function validOfficer(value: any): value is StoredOfficer {
  return (
    typeof value?.id === 'string' &&
    typeof value?.policeId === 'string' &&
    typeof value?.role === 'string'
  );
}

export async function getStoredToken(): Promise<string | null> {
  const session = await readSecureSession('officer');

  if (!session) return null;

  if (!validOfficer(session.profile)) {
    throw new Error('Stored officer profile is invalid.');
  }

  return session.token;
}

export async function storeSession(
  token: string,
  officer: unknown
): Promise<void> {
  if (!validOfficer(officer)) {
    throw new Error('Cannot store an invalid officer profile.');
  }

  await writeSecureSession('officer', token, {
    id: officer.id,
    policeId: officer.policeId,
    role: officer.role
  });
}

export async function getStoredOfficer(): Promise<StoredOfficer | null> {
  const session = await readSecureSession('officer');

  if (!session) return null;

  if (!validOfficer(session.profile)) {
    throw new Error('Stored officer profile is invalid.');
  }

  return session.profile;
}

export async function clearStoredSession(): Promise<void> {
  await deleteSecureSession('officer');
}