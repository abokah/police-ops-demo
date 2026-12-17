// CITIZEN_PASSWORD_MVP_V1: officer restoration branch unchanged.
import axios from 'axios';
import { appConfig } from '../config/appConfig';
import {
  getStoredToken,
  storeSession,
  clearStoredSession
} from './sessionService';
import { captureCitizenSessionBinding,saveCitizenSessionIfMatches,clearCitizenSessionIfMatches } from './citizenSessionService';

const sessionCheckApi = axios.create({
  baseURL: appConfig.apiBaseUrl,
  timeout: 10000
});

export interface RestoredSessions {
  officer: boolean;
  citizen: boolean;
}

async function restoreOfficer(): Promise<boolean> {
  const token = await getStoredToken();

  if (!token) return false;

  let response;

  try {
    response = await sessionCheckApi.get('/sessions/officer', {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
  } catch (error: any) {
    if (error?.response?.status === 401) {
      await clearStoredSession();
      return false;
    }

    throw error;
  }

  const officer = response.data?.officer;

  if (
    typeof officer?.id !== 'string' ||
    typeof officer?.policeId !== 'string' ||
    typeof officer?.role !== 'string'
  ) {
    throw new Error('Invalid officer session response.');
  }

  await storeSession(token, officer);
  return true;
}

async function restoreCitizen():Promise<boolean>{const binding=await captureCitizenSessionBinding();if(!binding.token)return false;let response;try{const api=axios.create({baseURL:binding.backend,timeout:10000});response=await api.get('/sessions/citizen',{headers:{Authorization:'Bearer '+binding.token}});}catch(error:any){if(error?.response?.status===401){if(!await clearCitizenSessionIfMatches(binding))throw new Error('Citizen session changed while checking. Retry startup manually; newer login preserved.');return false;}throw new Error('Could not validate citizen session. Retained work unchanged.');}const citizen=response.data?.citizen;if(typeof citizen?.id!=='string'||typeof citizen?.email!=='string'||typeof citizen?.displayName!=='string')throw new Error('Invalid citizen session response.');if(!await saveCitizenSessionIfMatches(binding,binding.token,citizen))throw new Error('Citizen session changed while checking. Retry startup manually; newer login preserved.');return true;}

export async function restoreSessions(): Promise<RestoredSessions> {
  const [officer, citizen] = await Promise.all([
    restoreOfficer(),
    restoreCitizen()
  ]);

  return { officer, citizen };
}
