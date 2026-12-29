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
import {
  displaySystemPush,
  ensurePushChannel,
  registerNotifeeForeground,
} from '../services/systemPush';
import { isViewingConversation } from '../services/activeChatSession';
import { openFromPushData } from '../navigation/navigationRef';

/**
 * Quiet operational types — avoid noisy toasts while onboarding.
 * Social events (likes/matches/messages) still show as Notifee heads-up.
 */
const QUIET_TYPES = new Set([
  'welcome',
  'email_verified',
  'engagement_tip',
  'free_likes',
]);

const SOCIAL_TYPES = new Set([
  'liked_you',
  'greeting_you',
  'new_like',
  'new_match',
  'match',
  'chat_message',
  'new_recommendation',
  'face_verified',
  'plan_active',
  'payment_success',
  'subscription_renewed',
  'subscription_expired',
  'subscription_cancelled',
  'subscription_tomorrow',
  'subscription_5_days',
  'trial_ending',
  'trial_tomorrow',
  'trial_5_days',
]);

const NotificationHost = () => {
  const recentKeys = useRef(new Set());

  const present = useCallback(async (payload) => {
    const type = String(payload?.type || payload?.data?.type || '').toLowerCase();
    if (QUIET_TYPES.has(type)) return;

    const conversationId =
      payload?.data?.conversationId || payload?.conversationId || '';
    // Already reading this thread — skip the shade noise (live socket updates the UI).
    if (
      type === 'chat_message' &&
      conversationId &&
      isViewingConversation(conversationId)
    ) {
      return;
    }

    const key =
      payload?.notificationId ||
      payload?.data?.notificationId ||
      `${type}:${payload?.title || ''}:${payload?.body || ''}`;
    if (key && recentKeys.current.has(key)) return;
    if (key) {
      recentKeys.current.add(key);
      setTimeout(() => recentKeys.current.delete(key), 12000);
    }

    const foreground = AppState.currentState === 'active';
    // Foreground: only show rich system notification for social / billing events.
    if (foreground && !SOCIAL_TYPES.has(type)) return;

    await displaySystemPush({
      title: payload?.title,
      body: payload?.body,
      type,
      notificationId: payload?.notificationId || payload?.data?.notificationId,
      data: payload?.data || {},
      imageUrl: payload?.imageUrl || payload?.data?.imageUrl,
    }).catch(() => {});
  }, []);

  useEffect(() => {
    let unsubMessage = () => {};
    let unsubOpened = () => {};
    let unsubNotifee = () => {};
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
        present({
          title: payload?.title,
          body: payload?.body,
          type: payload?.type || payload?.data?.type,
          notificationId: payload?.id || payload?.data?.notificationId,
          imageUrl: payload?.imageUrl || payload?.data?.imageUrl,
          data: payload?.data || {},
        });
      };
      socket.on('notification:new', socketHandler);
    };

    (async () => {
      try {
        await ensurePushChannel();
        unsubNotifee = registerNotifeeForeground();
        const messaging = getMessaging();
        unsubMessage = onMessage(messaging, async (remoteMessage) => {
          present({
            title: remoteMessage?.notification?.title || remoteMessage?.data?.title,
            body: remoteMessage?.notification?.body || remoteMessage?.data?.body,
            type: remoteMessage?.data?.type,
            notificationId: remoteMessage?.data?.notificationId,
            imageUrl:
              remoteMessage?.data?.imageUrl ||
              remoteMessage?.notification?.android?.imageUrl,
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
      if (typeof unsubNotifee === 'function') unsubNotifee();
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
