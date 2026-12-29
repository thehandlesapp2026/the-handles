import apiClient from './apiClient';

export const listDiscoverProfiles = async (filters = {}) => {
  const applied = Boolean(filters.applied);
  const hoping = Array.isArray(filters.hopingToMeet)
    ? filters.hopingToMeet.filter(Boolean).join(',')
    : '';
  const { data } = await apiClient.get('/discover', {
    params: applied
      ? {
          ageMin: filters.ageMin,
          ageMax: filters.ageMax,
          ageDealbreaker: filters.ageDealbreaker,
          gender: filters.gender,
          hopingToMeet: hoping || undefined,
          intention: filters.intention,
          city: filters.city || undefined,
          distanceKm: filters.distanceKm,
          originLat:
            filters.originLat == null ||
            filters.originLat === '' ||
            Number(filters.originLat) === 0
              ? undefined
              : Number(filters.originLat),
          originLng:
            filters.originLng == null ||
            filters.originLng === '' ||
            Number(filters.originLng) === 0
              ? undefined
              : Number(filters.originLng),
          drinking: filters.drinking,
          smoking: filters.smoking,
          religion: filters.religion,
          sexuality: filters.sexuality,
          education: filters.education || undefined,
          occupation: filters.occupation || undefined,
          languages: Array.isArray(filters.languages) ? filters.languages.join(',') : undefined,
        }
      : {},
  });
  return data?.data?.profiles || [];
};

export const getDiscoverProfile = async (userId) => {
  const { data } = await apiClient.get(`/discover/${userId}`);
  return data?.data?.profile || null;
};

export const likeStatus = async () => {
  const { data } = await apiClient.get('/likes/status');
  return data?.data;
};

export const listReceivedLikes = async () => {
  const { data } = await apiClient.get('/likes/received');
  const likes = data?.data?.likes || [];
  return {
    likes,
    blurred: Boolean(data?.data?.blurred),
    count: Number(data?.data?.count ?? likes.length) || 0,
  };
};

export const listSentLikes = async () => {
  const { data } = await apiClient.get('/likes/sent');
  return data?.data?.likes || [];
};

export const likeProfile = async (toUserId, extras = {}) => {
  const { data } = await apiClient.post('/likes', {
    toUserId,
    kind: extras.kind || 'like',
    photoIndex: extras.photoIndex,
    comment: extras.comment,
  });
  return data?.data;
};

export const passProfile = async (toUserId) => {
  const { data } = await apiClient.post('/likes/pass', { toUserId });
  return data?.data;
};

export const undoLastSwipe = async () => {
  const { data } = await apiClient.post('/likes/undo');
  return data?.data;
};

export const verifyFace = async ({ imageBase64, consent, scanOnly = false }) => {
  const { data } = await apiClient.post('/face/verify', {
    imageBase64,
    consent,
    scanOnly: Boolean(scanOnly),
  });
  return data?.data;
};

export const skipFace = async () => {
  const { data } = await apiClient.post('/face/skip');
  return data?.data;
};

export const purchasePlan = async (planId, couponCode = '') => {
  const { data } = await apiClient.post('/subscriptions/purchase', {
    planId,
    couponCode: couponCode || undefined,
  });
  return data?.data;
};

export const listPlanCoupons = async (planId) => {
  const { data } = await apiClient.get('/subscriptions/coupons', { params: { planId } });
  return data?.data;
};

export const getSubscriptionMe = async () => {
  const { data } = await apiClient.get('/subscriptions/me');
  return data?.data;
};

export const cancelSubscription = async () => {
  const { data } = await apiClient.post('/subscriptions/cancel');
  return data?.data;
};

export const getSubscriptionPackages = async () => {
  const { data } = await apiClient.get('/subscriptions/packages');
  return data?.data;
};

export const activateBoost = async () => {
  const { data } = await apiClient.post('/subscriptions/boost');
  return data?.data;
};

export const createRazorpayOrder = async (planId, couponCode = '') => {
  const { data } = await apiClient.post('/subscriptions/razorpay/order', {
    planId,
    couponCode: couponCode || undefined,
  });
  return data?.data;
};

export const verifyRazorpayPayment = async (payload) => {
  const { data } = await apiClient.post('/subscriptions/razorpay/verify', payload);
  return data?.data;
};

export const listNotifications = async () => {
  const { data } = await apiClient.get('/notifications');
  return data?.data?.notifications || [];
};

export const markNotificationRead = async (id) => {
  const { data } = await apiClient.post(`/notifications/${id}/read`);
  return data?.data;
};

export const getNotificationPreferences = async () => {
  const { data } = await apiClient.get('/notifications/preferences');
  return data?.data;
};

export const updateNotificationPreferences = async (prefs) => {
  const { data } = await apiClient.patch('/notifications/preferences', prefs);
  return data?.data;
};
