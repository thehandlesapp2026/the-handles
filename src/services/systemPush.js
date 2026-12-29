import notifee, {
  AndroidImportance,
  AndroidStyle,
  AndroidVisibility,
  EventType,
} from '@notifee/react-native';
import { openFromPushData } from '../navigation/navigationRef';

export const CHANNEL_ID = 'handles_branded';
const ACCENT = '#00ABBB';

/** Handles-themed Android channel (accent light + high heads-up). */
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

const parseActions = (data = {}) => {
  const raw = data.actions;
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(String(raw));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const androidActionsFor = (type, actions) => {
  const fromPayload = (actions || [])
    .slice(0, 3)
    .map((action) => ({
      title: action.label || action.title || 'Open',
      pressAction: { id: String(action.id || 'default') },
    }))
    .filter((a) => a.title);

  if (fromPayload.length) return fromPayload;

  const t = String(type || '').toLowerCase();
  if (t === 'liked_you' || t === 'new_like' || t === 'greeting_you') {
    return [
      { title: 'View Likes', pressAction: { id: 'VIEW_LIKES' } },
      { title: 'Elite', pressAction: { id: 'OPEN_SUBSCRIPTION' } },
    ];
  }
  if (t === 'new_match' || t === 'match') {
    return [
      { title: 'Send Message', pressAction: { id: 'SEND_MESSAGE' } },
      { title: 'View Match', pressAction: { id: 'VIEW_MATCH' } },
    ];
  }
  if (t === 'chat_message') {
    return [
      { title: 'Open Chat', pressAction: { id: 'OPEN_CHAT' } },
      { title: 'Reply', pressAction: { id: 'REPLY' } },
    ];
  }
  if (t === 'new_recommendation') {
    return [{ title: 'Discover', pressAction: { id: 'DISCOVER_PROFILE' } }];
  }
  if (t === 'face_verified') {
    return [{ title: 'View Profile', pressAction: { id: 'VIEW_PROFILE' } }];
  }
  if (t === 'plan_active' || t === 'payment_success' || t === 'subscription_renewed') {
    return [{ title: 'Explore Premium', pressAction: { id: 'EXPLORE_PREMIUM' } }];
  }
  return [];
};

/**
 * OS shade notification — rich image + action buttons when available.
 */
export const displaySystemPush = async ({
  title,
  body,
  type = 'general',
  notificationId,
  data = {},
  imageUrl,
} = {}) => {
  if (!title && !body) return null;
  await ensurePushChannel();

  const id = String(notificationId || `${type}-${Date.now()}`);
  const media =
    String(imageUrl || data.imageUrl || data.fallbackImageUrl || '').trim() || '';
  const actions = parseActions(data);
  const payload = {
    ...data,
    type: String(type || data.type || 'general'),
    notificationId: id,
    imageUrl: media,
  };
  const text = body || '';
  const androidActionButtons = androidActionsFor(payload.type, actions);
  const isChat = String(payload.type || '').toLowerCase() === 'chat_message';
  const senderName =
    String(data.senderName || title || 'Someone').trim() || 'Someone';
  const senderId = String(data.senderId || data.fromUserId || '').trim();
  const remoteAvatar = media && /^https?:\/\//i.test(media) ? media : '';

  const android = {
    channelId: CHANNEL_ID,
    smallIcon: 'ic_stat_handles',
    largeIcon: remoteAvatar || 'ic_notification_large',
    color: ACCENT,
    pressAction: { id: 'default' },
    importance: AndroidImportance.HIGH,
    visibility: AndroidVisibility.PUBLIC,
    showTimestamp: true,
    actions: androidActionButtons,
  };

  if (isChat) {
    // WhatsApp-style messaging notification: sender person + message body.
    const person = {
      name: senderName,
      ...(senderId ? { id: senderId } : {}),
      ...(remoteAvatar ? { icon: remoteAvatar } : {}),
    };
    android.style = {
      type: AndroidStyle.MESSAGING,
      person: { name: 'You' },
      title: senderName,
      messages: [
        {
          text: text || 'Sent you a message',
          timestamp: Date.now(),
          person,
        },
      ],
    };
  } else if (remoteAvatar) {
    android.style = {
      type: AndroidStyle.BIGPICTURE,
      picture: remoteAvatar,
      largeIcon: remoteAvatar,
    };
  } else if (text) {
    android.style = {
      type: AndroidStyle.BIGTEXT,
      text,
    };
  }

  return notifee.displayNotification({
    id,
    title: isChat ? senderName : title || 'Handles',
    body: text,
    subtitle: isChat ? undefined : 'Handles',
    data: Object.fromEntries(
      Object.entries(payload).map(([k, v]) => [
        k,
        v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v),
      ]),
    ),
    android,
  });
};

export const displayFromRemoteMessage = async (remoteMessage) => {
  const title =
    remoteMessage?.notification?.title || remoteMessage?.data?.title || 'Handles';
  const body =
    remoteMessage?.notification?.body || remoteMessage?.data?.body || '';
  const imageUrl =
    remoteMessage?.notification?.android?.imageUrl ||
    remoteMessage?.data?.imageUrl ||
    remoteMessage?.data?.fallbackImageUrl ||
    '';
  return displaySystemPush({
    title,
    body,
    type: remoteMessage?.data?.type,
    notificationId: remoteMessage?.data?.notificationId,
    data: remoteMessage?.data || {},
    imageUrl,
  });
};

const handleNotifeeEvent = async ({ type, detail }) => {
  if (type !== EventType.PRESS && type !== EventType.ACTION_PRESS) return;
  const data = detail?.notification?.data || {};
  const actionId =
    type === EventType.ACTION_PRESS ? detail?.pressAction?.id : 'default';
  openFromPushData({ ...data, actionId });
};

/** Background / quit-state tap handlers (register once from index.js). */
export const registerNotifeeBackground = () => {
  notifee.onBackgroundEvent(handleNotifeeEvent);
};

/** Foreground tap / action handlers. */
export const registerNotifeeForeground = () =>
  notifee.onForegroundEvent(handleNotifeeEvent);
