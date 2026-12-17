// CITIZEN_PASSWORD_MVP_V1. Original recognized 401s, now atomic bound cleanup.
import axios from 'axios';
import type { InternalAxiosRequestConfig } from 'axios';
import { appConfig } from '../config/appConfig';
import { captureCitizenSessionBinding,clearCitizenSessionIfMatches } from './citizenSessionService';
import type { CitizenSessionBinding } from './citizenSessionService';
import { navigateToCitizenLogin } from './navigationService';
type BoundConfig=InternalAxiosRequestConfig&{citizenBinding?:CitizenSessionBinding};
const citizenApi=axios.create({baseURL:appConfig.apiBaseUrl,timeout:15000});let handlingAuthFailure=false;
citizenApi.interceptors.request.use(async(config)=>{const bound=config as BoundConfig,binding=await captureCitizenSessionBinding();if((config.baseURL??'').replace(/\/+$/,'')!==binding.backend.replace(/\/+$/,''))throw new Error('CITIZEN_BACKEND_CHANGED');bound.citizenBinding=binding;if(binding.token)config.headers.set('Authorization','Bearer '+binding.token);else config.headers.delete('Authorization');return config;});
citizenApi.interceptors.response.use(r=>r,async(error)=>{const status=error?.response?.status,message=error?.response?.data?.message,binding=(error.config as BoundConfig|undefined)?.citizenBinding;if(status===401&&(message==='Citizen session invalid'||message==='Citizen login required')&&binding&&!handlingAuthFailure){handlingAuthFailure=true;try{await clearCitizenSessionIfMatches(binding,navigateToCitizenLogin);}catch{/* No raw error/config/password logging. */}finally{handlingAuthFailure=false;}}return Promise.reject(error);});
export default citizenApi;
