import React, { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import {
  getMessaging,
  onMessage,
  onNotificationOpenedApp,
  getInitialNotification,
} from '@react-native-firebase/messaging';
import { connectSocket, getSocket } from '../services/socketService';
import { getAccessToken } from '../services/apiClient';
import { displaySystemPush, ensurePushChannel } from '../services/systemPush';
import { openFromPushData } from '../navigation/navigationRef';

/**
 * Foreground: no in-app push toast (form screens use compact AppToast).
 * Background / killed: system FCM / Notifee only.
 */
const QUIET_TYPES = new Set([
  'face_verified',
  'free_likes',
  'welcome',
  'email_verified',
  'subscription',
  'subscription_active',
  'plan',
  'platinum',
  'premium',
  'payment',
  'purchase',
]);

const NotificationHost = () => {
  const recentKeys = useRef(new Set());

  const present = useCallback((payload) => {
    const type = String(payload?.type || payload?.data?.type || '').toLowerCase();
    if (QUIET_TYPES.has(type)) return;

    const key =
      payload?.notificationId ||
      payload?.data?.notificationId ||
      `${type}:${payload?.title || ''}:${payload?.body || ''}`;
    if (key && recentKeys.current.has(key)) return;
    if (key) {
      recentKeys.current.add(key);
      setTimeout(() => recentKeys.current.delete(key), 12000);
    }

    // Active app: skip toast overlays — user asked to remove them.
    if (AppState.currentState === 'active') return;

    displaySystemPush(payload).catch(() => {});
  }, []);

  useEffect(() => {
    let unsubMessage = () => {};
    let unsubOpened = () => {};
    let socketHandler = null;
    let socket = null;

    const attachSocket = async () => {
      if (!(await getAccessToken())) return;
      socket = await connectSocket().catch(() => null);
      if (!socket) return;
      if (socketHandler) {
        socket.off('notification:new', socketHandler);
      }
      socketHandler = (payload) => {
        if (AppState.currentState !== 'active') return;
        present({
          title: payload?.title,
          body: payload?.body,
          type: payload?.type || payload?.data?.type,
          notificationId: payload?.id || payload?.data?.notificationId,
          data: payload?.data || {},
        });
      };
      socket.on('notification:new', socketHandler);
    };

    (async () => {
      try {
        await ensurePushChannel();
        const messaging = getMessaging();
        unsubMessage = onMessage(messaging, async (remoteMessage) => {
          present({
            title: remoteMessage?.notification?.title || remoteMessage?.data?.title,
            body: remoteMessage?.notification?.body || remoteMessage?.data?.body,
            type: remoteMessage?.data?.type,
            notificationId: remoteMessage?.data?.notificationId,
            data: remoteMessage?.data || {},
          });
        });
        unsubOpened = onNotificationOpenedApp(messaging, (remoteMessage) => {
          openFromPushData(remoteMessage?.data || {});
        });
        const initial = await getInitialNotification(messaging);
        if (initial?.data) openFromPushData(initial.data);
      } catch (_) {
        // Firebase optional
      }
      await attachSocket();
    })();

    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') attachSocket();
    });

    return () => {
      unsubMessage();
      unsubOpened();
      appStateSub.remove();
      if (socket && socketHandler) {
        socket.off('notification:new', socketHandler);
      }
      const live = getSocket();
      if (live && socketHandler) live.off('notification:new', socketHandler);
    };
  }, [present]);

  return null;
};

export default NotificationHost;
