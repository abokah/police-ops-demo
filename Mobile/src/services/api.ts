import axios from 'axios';
import { appConfig } from '../config/appConfig';
import { clearStoredSession, getStoredToken } from './sessionService';
import { navigateToLogin } from './navigationService';

const api = axios.create({
  baseURL: appConfig.apiBaseUrl
});

api.interceptors.request.use(async (config) => {
  const token = await getStoredToken();

  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    const message = error?.response?.data?.message;

    if (status === 401 && (message === 'Invalid token' || message === 'Missing bearer token')) {
      await clearStoredSession();
      navigateToLogin();
    }

    return Promise.reject(error);
  }
);

export default api;