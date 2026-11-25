import { useEffect } from 'react';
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

/**
 * Dating-app style OS push banners (notification shade / heads-up):
 * - FCM while the app is open → Notifee system notification
 * - Socket "notification:new" while active → same system style (deduped by id)
 * - Background / killed → FCM notification payload handled by Android + channel
 */
const NotificationHost = () => {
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
        // Avoid double banners when the app is backgrounded (FCM already shows).
        if (AppState.currentState !== 'active') return;
        displaySystemPush({
          title: payload?.title,
          body: payload?.body,
          type: payload?.type || payload?.data?.type,
          notificationId: payload?.id || payload?.data?.notificationId,
          data: payload?.data || {},
        }).catch(() => {});
      };
      socket.on('notification:new', socketHandler);
    };

    (async () => {
      try {
        await ensurePushChannel();
        const messaging = getMessaging();
        unsubMessage = onMessage(messaging, async (remoteMessage) => {
          await displaySystemPush({
            title: remoteMessage?.notification?.title || remoteMessage?.data?.title,
            body: remoteMessage?.notification?.body || remoteMessage?.data?.body,
            type: remoteMessage?.data?.type,
            notificationId: remoteMessage?.data?.notificationId,
            data: remoteMessage?.data || {},
          });
        });
        unsubOpened = onNotificationOpenedApp(messaging, () => {});
        await getInitialNotification(messaging);
      } catch (_) {
        // Firebase may be unavailable in some builds; socket system pushes still work.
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
  }, []);

  return null;
};

export default NotificationHost;
