import { createNavigationContainerRef } from '@react-navigation/native';
import { getSessionMe } from '../services/authService';

export const navigationRef = createNavigationContainerRef();

let pendingPush = null;

// Set by the verify flow so the "Verify your email" prompt closes instantly on return.
let emailVerifiedAt = 0;
export const markEmailJustVerified = () => {
  emailVerifiedAt = Date.now();
};
export const consumeEmailJustVerified = () => {
  const fresh = Date.now() - emailVerifiedAt < 15000;
  emailVerifiedAt = 0;
  return fresh;
};

export const isEmailUnverifiedError = (error) => {
  if (error?.response?.data?.data?.code !== 'EMAIL_UNVERIFIED') return false;
  if (getSessionMe()?.user?.emailVerified) return false;
  return true;
};

/** Opens the full-screen verify prompt over whatever screen is showing. */
export const openVerifyEmail = (email) => {
  if (!navigationRef.isReady()) return;
  navigationRef.navigate('VerifyEmail', email ? { email } : {});
};

/** Opens Terms or Privacy from login, signup, profile, or settings. */
export const openLegalDocument = (doc = 'terms', navigation) => {
  const params = { doc: doc === 'privacy' ? 'privacy' : 'terms' };
  if (navigation?.navigate) {
    navigation.navigate('LegalDocument', params);
    return;
  }
  if (!navigationRef.isReady()) return;
  navigationRef.navigate('LegalDocument', params);
};

export const queuePushNavigation = (data = {}) => {
  pendingPush = data;
};

export const flushPendingPushNavigation = () => {
  if (!pendingPush) return;
  const data = pendingPush;
  pendingPush = null;
  openFromPushData(data);
};

const goMatchesChat = (conversationId, name) => {
  navigationRef.navigate('MainTabs', {
    screen: 'Matches',
    params: {
      screen: 'Chat',
      params: {
        conversationId: String(conversationId),
        threadId: String(conversationId),
        name: name || 'Chat',
      },
    },
  });
};

/**
 * Deep-link from FCM / Notifee tap or action button.
 * Validates route targets; never trusts arbitrary navigation stacks.
 */
/** Open shared profile preview or Discover when a share URL / scheme is received. */
export const openFromShareUrl = (url = '') => {
  const raw = String(url || '');
  const match = raw.match(/profile\/share\/([a-zA-Z0-9]+)/i);
  if (!match) return false;
  const token = match[1];
  if (!navigationRef.isReady()) {
    queuePushNavigation({ route: 'Discover', shareToken: token });
    return true;
  }
  navigationRef.navigate('MainTabs', {
    screen: 'Discover',
    params: { shareToken: token },
  });
  return true;
};

export const openFromPushData = (data = {}) => {
  if (!navigationRef.isReady()) {
    queuePushNavigation(data);
    return;
  }
  if (data.shareToken) {
    navigationRef.navigate('MainTabs', {
      screen: 'Discover',
      params: { shareToken: data.shareToken },
    });
    return;
  }

  const actionId = String(data.actionId || data.action || 'default').toUpperCase();
  const route = String(data.route || data.screen || '').trim();
  const type = String(data.type || '').toLowerCase();
  const conversationId = data.conversationId || data.threadId;
  const richMedia = data.richMedia === '1' || data.richMedia === true;

  if (
    actionId === 'OPEN_SUBSCRIPTION' ||
    actionId === 'EXPLORE_PREMIUM' ||
    actionId === 'SEE_WHO' ||
    (type === 'liked_you' && !richMedia && actionId === 'DEFAULT')
  ) {
    // Free users tapping like notifications → membership when identity is hidden.
    if (actionId === 'OPEN_SUBSCRIPTION' || actionId === 'SEE_WHO' || actionId === 'EXPLORE_PREMIUM') {
      navigationRef.navigate('MainTabs', { screen: 'Elite' });
      return;
    }
  }

  if (
    actionId === 'VIEW_LIKES' ||
    route === 'Likes' ||
    type === 'liked_you' ||
    type === 'greeting_you'
  ) {
    if (actionId === 'OPEN_SUBSCRIPTION') {
      navigationRef.navigate('MainTabs', { screen: 'Elite' });
      return;
    }
    navigationRef.navigate('MainTabs', { screen: 'Likes' });
    return;
  }

  if (
    actionId === 'SEND_MESSAGE' ||
    actionId === 'OPEN_CHAT' ||
    actionId === 'REPLY' ||
    actionId === 'VIEW_MATCH'
  ) {
    if (conversationId) {
      goMatchesChat(conversationId, data.senderName || data.name);
      return;
    }
    navigationRef.navigate('MainTabs', { screen: 'Matches' });
    return;
  }

  if (actionId === 'DISCOVER_PROFILE' || route === 'Discover' || type === 'new_recommendation') {
    navigationRef.navigate('MainTabs', { screen: 'Discover' });
    return;
  }

  if (actionId === 'VIEW_PROFILE' || route === 'Profile') {
    navigationRef.navigate('MainTabs', { screen: 'Profile' });
    return;
  }

  if (route === 'Subscription' || type === 'plan_active' || type === 'payment_success') {
    navigationRef.navigate('MainTabs', { screen: 'Elite' });
    return;
  }

  if (route === 'FaceVerify' || route === 'EmailVerify') {
    navigationRef.navigate('Auth', {
      screen: 'SignupWizard',
      params: { verifyOnly: true },
    });
    return;
  }

  if (route === 'Chat' || type === 'chat_message' || type === 'new_match') {
    if (conversationId) {
      goMatchesChat(conversationId, data.senderName || data.name);
      return;
    }
    navigationRef.navigate('MainTabs', { screen: 'Matches' });
    return;
  }

  if (route === 'Matches') {
    navigationRef.navigate('MainTabs', { screen: 'Matches' });
    return;
  }

  if (route === 'Notifications') {
    navigationRef.navigate('MainTabs', {
      screen: 'Profile',
      params: { screen: 'Notifications' },
    });
  }
};
