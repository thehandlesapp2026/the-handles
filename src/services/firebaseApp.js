import { Platform, PermissionsAndroid } from 'react-native';
import notifee, { AuthorizationStatus as NotifeeAuth } from '@notifee/react-native';
import {
  AuthorizationStatus,
  getMessaging,
  getToken,
  onTokenRefresh,
  requestPermission,
  setAutoInitEnabled,
} from '@react-native-firebase/messaging';
import { registerPushToken } from './notificationService';
import { CHANNEL_ID, ensurePushChannel } from './systemPush';

export { CHANNEL_ID };

const ensureAndroidNotificationPermission = async () => {
  if (Platform.OS !== 'android') return true;
  // Notifee prompts on Android 13+ and opens settings when needed.
  const settings = await notifee.requestPermission();
  if (
    settings.authorizationStatus === NotifeeAuth.AUTHORIZED ||
    settings.authorizationStatus === NotifeeAuth.PROVISIONAL
  ) {
    return true;
  }
  if (Platform.Version < 33) return true;
  const granted = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
  );
  return granted === PermissionsAndroid.RESULTS.GRANTED;
};

/**
 * Request notification permission, fetch FCM token, register with Handles API.
 * Small icon uses Handles logo silhouette + teal accent (AndroidManifest / FCM).
 */
export const bootstrapFirebaseMessaging = async () => {
  try {
    await ensureAndroidNotificationPermission();
    await ensurePushChannel();
    const messaging = getMessaging();
    const authStatus = await requestPermission(messaging);
    const enabled =
      authStatus === AuthorizationStatus.AUTHORIZED ||
      authStatus === AuthorizationStatus.PROVISIONAL ||
      Platform.OS === 'android';

    if (!enabled) return null;

    await setAutoInitEnabled(messaging, true);

    const token = await getToken(messaging);
    if (token) {
      await registerPushToken(token);
    }

    onTokenRefresh(messaging, async (next) => {
      try {
        await registerPushToken(next);
      } catch (_) {
        // ignore refresh failures; next login will retry
      }
    });

    return token;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.warn('Firebase messaging bootstrap failed:', error?.message || error);
    return null;
  }
};

/** Reserved for future Firebase Auth — JWT remains source of truth. */
export const syncFirebaseEmailAuth = async () => null;

export const signOutFirebase = async () => {};
