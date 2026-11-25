import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient from './apiClient';

const DEVICE_TOKEN_KEY = 'handles.fcmDeviceToken';

/**
 * Register an FCM device token with the API.
 * Pass the token from Firebase Messaging when you have it:
 *   await registerPushToken(fcmToken)
 */
export const registerPushToken = async (token, platform = Platform.OS) => {
  if (!token) return null;
  await AsyncStorage.setItem(DEVICE_TOKEN_KEY, token);
  const { data } = await apiClient.post('/notifications/device', {
    token,
    platform: platform === 'ios' ? 'ios' : 'android',
  });
  return data;
};

export const unregisterPushToken = async () => {
  const token = await AsyncStorage.getItem(DEVICE_TOKEN_KEY);
  if (!token) return;
  await apiClient.delete('/notifications/device', { data: { token } });
  await AsyncStorage.removeItem(DEVICE_TOKEN_KEY);
};

export const getStoredPushToken = () => AsyncStorage.getItem(DEVICE_TOKEN_KEY);

/** Dev helper — asks backend to fire a welcome/tip push to this user. */
export const sendTestPush = async (type = 'welcome') => {
  const { data } = await apiClient.post('/notifications/test', { type });
  return data;
};

/**
 * Call this once you add @react-native-firebase/messaging.
 * Until then, manually call registerPushToken(yourFcmToken).
 */
export const bootstrapPushNotifications = async (getTokenFn) => {
  if (typeof getTokenFn !== 'function') return null;
  const token = await getTokenFn();
  if (token) {
    await registerPushToken(token);
  }
  return token;
};
