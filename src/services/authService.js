import apiClient, { getAccessToken, setAccessToken } from './apiClient';
import { connectSocket, disconnectSocket } from './socketService';
import {
  bootstrapFirebaseMessaging,
  signOutFirebase,
  syncFirebaseEmailAuth,
} from './firebaseApp';

const afterAuth = async ({ email, password }) => {
  connectSocket().catch(() => {});
  await syncFirebaseEmailAuth(email, password);
  await bootstrapFirebaseMessaging();
};

export const register = async ({ email, password, phone }) => {
  const response = await apiClient.post('/auth/register', { email, password, phone });
  const payload = response.data?.data;
  if (payload?.token) {
    await setAccessToken(payload.token);
    await afterAuth({ email, password });
  }
  return payload;
};

export const login = async ({ email, password }) => {
  const response = await apiClient.post('/auth/login', { email, password });
  const payload = response.data?.data;
  if (payload?.token) {
    await setAccessToken(payload.token);
    await afterAuth({ email, password });
  }
  return payload;
};

export const fetchMe = async () => {
  const response = await apiClient.get('/auth/me');
  return response.data?.data;
};

export const verifyEmail = async (code) => {
  const response = await apiClient.post('/auth/verify-email', { code });
  return response.data?.data;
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

    if (!user.emailVerified) {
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
                draft: { email: user.email },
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
                  email: user.email,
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
