import api from './api';
import {
  clearStoredSession,
  getStoredOfficer,
  getStoredToken,
  storeSession
} from './sessionService';

export interface OfficerSession {
  id: string;
  policeId: string;
  role: string;
}

export interface LoginResponse {
  token: string;
  officer: OfficerSession;
}

export async function login(policeId: string, password: string): Promise<LoginResponse> {
  const response = await api.post('/auth/login', { policeId, password });
  const data: LoginResponse = response.data;

  await storeSession(data.token, data.officer);

  return data;
}

export async function getToken(): Promise<string | null> {
  return getStoredToken();
}

export async function getOfficer(): Promise<OfficerSession | null> {
  return getStoredOfficer();
}

export async function isLoggedIn(): Promise<boolean> {
  const token = await getStoredToken();
  return !!token;
}

export async function logout(): Promise<void> {
  await clearStoredSession();
}

export async function clearSession(): Promise<void> {
  await clearStoredSession();
}