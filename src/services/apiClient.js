import axios from 'axios';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Debug: Android/iOS use 127.0.0.1 + `adb reverse tcp:4000 tcp:4000`
 * (wireless devices). Re-run reverse if you see Network Error.
 */
const LAN_API_HOST = '192.168.53.187';
const DEV_API_HOST = Platform.OS === 'android' || Platform.OS === 'ios' ? '127.0.0.1' : LAN_API_HOST;

export const API_ORIGIN =
  typeof __DEV__ !== 'undefined' && __DEV__
    ? `http://${DEV_API_HOST}:4000`
    : 'https://handlesapi.vercel.app';
export const API_BASE_URL = `${API_ORIGIN}/api/v1`;

const TOKEN_KEY = 'hingeapp.accessToken';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    // Only clear session on explicit auth failures from the API (not network blips).
    const status = error?.response?.status;
    const url = String(error?.config?.url || '');
    if (status === 401 && (url.includes('/auth/me') || url.includes('/auth/'))) {
      await AsyncStorage.removeItem(TOKEN_KEY);
    }
    return Promise.reject(error);
  },
);

export const setAccessToken = async (token) => {
  if (!token) {
    await AsyncStorage.removeItem(TOKEN_KEY);
    return;
  }
  await AsyncStorage.setItem(TOKEN_KEY, token);
};

export const getAccessToken = () => AsyncStorage.getItem(TOKEN_KEY);

export const getHealth = async () => {
  const response = await apiClient.get('/health');
  return response.data;
};

export const API_HOSTS = {
  origin: API_ORIGIN,
  baseUrl: API_BASE_URL,
  lanHost: LAN_API_HOST,
};

export default apiClient;
