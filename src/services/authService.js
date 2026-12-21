import apiClient, { getAccessToken, setAccessToken } from './apiClient';
import { setMyPhoto } from './myPhoto';
import { connectSocket, disconnectSocket } from './socketService';
import {
  bootstrapFirebaseMessaging,
  signOutFirebase,
  syncFirebaseEmailAuth,
} from './firebaseApp';

const afterAuth = async ({ email, password }) => {
  connectSocket().catch(() => {});
  if (email && password) {
    await syncFirebaseEmailAuth(email, password);
  }
  await bootstrapFirebaseMessaging();
};

export const register = async ({ phone, password, email, dialCode }) => {
  const response = await apiClient.post('/auth/register', {
    phone,
    password,
    email,
    dialCode: dialCode || '+91',
  });
  const payload = response.data?.data;
  if (payload?.token) {
    await setAccessToken(payload.token);
    await afterAuth({ email: email || payload?.user?.email, password });
  }
  return payload;
};

/** Returns true when email is free; throws (axios) on 409 already registered. */
export const checkEmailAvailable = async (email) => {
  const response = await apiClient.post('/auth/check-email', { email });
  return response.data?.data;
};

export const checkPhoneAvailable = async (phone, dialCode = '+91') => {
  const response = await apiClient.post('/auth/check-phone', {
    phone,
    dialCode,
  });
  return response.data?.data;
};

export const updateEmail = async (email) => {
  const response = await apiClient.patch('/auth/email', { email });
  return response.data?.data;
};

export const sendPhoneOtp = async ({ phone, dialCode = '+91' }) => {
  const response = await apiClient.post('/auth/phone/send-otp', { phone, dialCode });
  return response.data?.data;
};

export const verifyPhoneOtp = async ({ phone, dialCode = '+91', code }) => {
  const response = await apiClient.post('/auth/phone/verify-otp', { phone, dialCode, code });
  const payload = response.data?.data;
  if (payload?.token) {
    await setAccessToken(payload.token);
    await afterAuth({ email: payload?.user?.email });
  }
  return payload;
};

export const login = async ({ email, password, phone }) => {
  const body = { password };
  if (email) body.email = email;
  if (phone) body.phone = phone;
  const response = await apiClient.post('/auth/login', body);
  const payload = response.data?.data;
  if (payload?.token) {
    await setAccessToken(payload.token);
    await afterAuth({
      email: email || payload?.user?.email,
      password,
    });
  }
  return payload;
};

export const loginWithGoogle = async ({ mode } = {}) => {
  const { GoogleSignin } = require('@react-native-google-signin/google-signin');
  const { GOOGLE_WEB_CLIENT_ID, isGoogleSignInConfigured } = require('../config/googleAuth');
  if (!isGoogleSignInConfigured()) {
    const error = new Error('Google sign-in is not configured');
    error.code = 'GOOGLE_NOT_CONFIGURED';
    throw error;
  }
  GoogleSignin.configure({
    webClientId: GOOGLE_WEB_CLIENT_ID,
    offlineAccess: false,
  });
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const google = await GoogleSignin.signIn();
  const idToken = google?.data?.idToken || google?.idToken;
  if (!idToken) {
    throw new Error('Google did not return an ID token');
  }
  const response = await apiClient.post('/auth/google', {
    idToken,
    mode: mode === 'signup' ? 'signup' : 'login',
  });
  const payload = response.data?.data;
  if (payload?.token) {
    await setAccessToken(payload.token);
    await afterAuth({ email: payload?.user?.email });
  }
  return payload;
};

let sessionMe = null;
const meListeners = new Set();

export const getSessionMe = () => sessionMe;

export const subscribeSessionMe = (listener) => {
  meListeners.add(listener);
  return () => meListeners.delete(listener);
};

const emitSessionMe = (data) => {
  sessionMe = data || null;
  meListeners.forEach((fn) => {
    try {
      fn(sessionMe);
    } catch {
      /* ignore */
    }
  });
};

const applyEmailVerifiedLocally = () => {
  if (!sessionMe?.user) {
    emitSessionMe({ user: { emailVerified: true } });
    return;
  }
  emitSessionMe({
    ...sessionMe,
    user: { ...sessionMe.user, emailVerified: true },
  });
};

export const fetchMe = async () => {
  const response = await apiClient.get('/auth/me');
  const data = response.data?.data;
  emitSessionMe(data);
  return data;
};

export const verifyEmail = async (code) => {
  const response = await apiClient.post('/auth/verify-email', { code });
  const data = response.data?.data;
  if (data?.user) {
    emitSessionMe({ ...(sessionMe || {}), user: { ...(sessionMe?.user || {}), ...data.user } });
  } else {
    applyEmailVerifiedLocally();
  }
  try {
    await fetchMe();
  } catch {
    applyEmailVerifiedLocally();
  }
  return data;
};

export const resendVerification = async () => {
  const response = await apiClient.post('/auth/resend-verification');
  return response.data?.data;
};

export const markHomeReached = async () => {
  const response = await apiClient.post('/auth/home-reached');
  return response.data?.data;
};

export const logout = async () => {
  disconnectSocket();
  await signOutFirebase();
  await setAccessToken(null);
  setMyPhoto('');
  emitSessionMe(null);
};

/**
 * Decide where a returning user should land.
 * Returns a root-stack route descriptor, or null if logged out.
 */
export const resolveSessionRoute = async () => {
  const token = await getAccessToken();
  if (!token) return null;

  try {
    const data = await fetchMe();
    const user = data?.user;
    if (!user) {
      await setAccessToken(null);
      return null;
    }

    connectSocket().catch(() => {});
    bootstrapFirebaseMessaging().catch(() => {});

    const hasEmail = Boolean(String(user.email || '').trim());

    if (hasEmail && !user.emailVerified) {
      return {
        name: 'Auth',
        state: {
          routes: [
            {
              name: 'SignupWizard',
              params: { verifyOnly: true, draft: { email: user.email } },
            },
          ],
        },
      };
    }
    if (!user.faceVerified) {
      return {
        name: 'Auth',
        state: {
          routes: [
            {
              name: 'SignupWizard',
              params: {
                verifyOnly: true,
                faceOnly: true,
                draft: hasEmail ? { email: user.email } : {},
              },
            },
          ],
        },
      };
    }
    if (!user.onboardingComplete) {
      return {
        name: 'Auth',
        state: {
          routes: [
            {
              name: 'SignupWizard',
              params: {
                draft: {
                  email: user.email || '',
                  name: user.profile?.name || '',
                },
              },
            },
          ],
        },
      };
    }
    return { name: 'MainTabs' };
  } catch (error) {
    const status = error?.response?.status;
    if (status === 401 || status === 403) {
      await setAccessToken(null);
      return null;
    }
    // Network blip with a saved token — still open Home.
    return { name: 'MainTabs', soft: true };
  }
};