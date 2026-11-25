import notifee, {
  AndroidImportance,
  AndroidVisibility,
  EventType,
} from '@notifee/react-native';

export const CHANNEL_ID = 'handles_default';
const ACCENT = '#00ABBB';

/** Ensure the high-importance Android channel exists (dating-app heads-up style). */
export const ensurePushChannel = async () => {
  await notifee.createChannel({
    id: CHANNEL_ID,
    name: 'Handles',
    description: 'Matches, likes, plans, and messages',
    importance: AndroidImportance.HIGH,
    visibility: AndroidVisibility.PUBLIC,
    vibration: true,
    lights: true,
    lightColor: ACCENT,
    sound: 'default',
  });
  return CHANNEL_ID;
};

/**
 * Show an OS notification shade / heads-up banner (not an in-app toast).
 * Same id replaces an earlier alert so socket + FCM do not double up.
 */
export const displaySystemPush = async ({
  title,
  body,
  type = 'general',
  notificationId,
  data = {},
} = {}) => {
  if (!title && !body) return null;
  await ensurePushChannel();

  const id = String(notificationId || `${type}-${Date.now()}`);
  const payload = {
    ...data,
    type: String(type || data.type || 'general'),
    notificationId: id,
  };

  return notifee.displayNotification({
    id,
    title: title || 'Handles',
    body: body || '',
    data: Object.fromEntries(
      Object.entries(payload).map(([k, v]) => [k, v == null ? '' : String(v)]),
    ),
    android: {
      channelId: CHANNEL_ID,
      smallIcon: 'ic_stat_handles',
      color: ACCENT,
      pressAction: { id: 'default' },
      importance: AndroidImportance.HIGH,
      visibility: AndroidVisibility.PUBLIC,
      showTimestamp: true,
    },
  });
};

export const displayFromRemoteMessage = async (remoteMessage) => {
  const title =
    remoteMessage?.notification?.title || remoteMessage?.data?.title || 'Handles';
  const body =
    remoteMessage?.notification?.body || remoteMessage?.data?.body || '';
  return displaySystemPush({
    title,
    body,
    type: remoteMessage?.data?.type,
    notificationId: remoteMessage?.data?.notificationId,
    data: remoteMessage?.data || {},
  });
};

/** Background / quit-state tap handlers (register once from index.js). */
export const registerNotifeeBackground = () => {
  notifee.onBackgroundEvent(async ({ type }) => {
    if (type === EventType.PRESS || type === EventType.ACTION_PRESS) {
      // Navigation is handled when the app resumes.
    }
  });
};
