import apiClient from './apiClient';

export const getMyProfileBundle = async () => {
  const response = await apiClient.get('/profile/me');
  return response.data?.data || {};
};

export const getMyProfile = async () => {
  const data = await getMyProfileBundle();
  return data.profile;
};

export const updateMyProfile = async (draft) => {
  const body = { ...draft };
  if (Array.isArray(body.languages)) {
    // already array
  } else if (typeof body.languages === 'string') {
    body.languages = body.languages
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  const response = await apiClient.patch('/profile/me', body);
  return response.data?.data;
};

export const uploadProfilePhotos = async (imagesBase64 = []) => {
  const response = await apiClient.post('/profile/photos', {
    images: imagesBase64,
  });
  return response.data?.data;
};

export const deleteProfilePhoto = async (index) => {
  const response = await apiClient.delete(`/profile/photos/${index}`);
  return response.data?.data;
};

export const reorderProfilePhotos = async ({ photos, order, primaryPhotoIndex }) => {
  const response = await apiClient.patch('/profile/photos/reorder', {
    photos,
    order,
    primaryPhotoIndex,
  });
  return response.data?.data;
};

export const setPrimaryProfilePhoto = async (index) => {
  const response = await apiClient.patch(`/profile/photos/${index}/primary`);
  return response.data?.data;
};

export const createShareLink = async ({ regenerate = false, enabled } = {}) => {
  const response = await apiClient.post('/profile/share', { regenerate, enabled });
  return response.data?.data?.share;
};

export const patchShareStatus = async (payload) => {
  const response = await apiClient.patch('/profile/share/status', payload);
  return response.data?.data?.share;
};

export const getSettings = async () => {
  const response = await apiClient.get('/settings');
  return response.data?.data;
};

export const patchPrivacySettings = async (payload) => {
  const response = await apiClient.patch('/settings/privacy', payload);
  return response.data?.data;
};

export const patchDiscoverySettings = async (payload) => {
  const response = await apiClient.patch('/settings/discovery', payload);
  return response.data?.data;
};

export const patchPauseProfile = async (paused) => {
  const response = await apiClient.patch('/settings/pause', { paused });
  return response.data?.data;
};

export const deleteAccount = async () => {
  const response = await apiClient.delete('/settings/account', {
    data: { confirm: 'DELETE' },
  });
  return response.data?.data;
};

export const listBlockedUsers = async () => {
  const response = await apiClient.get('/settings/blocked-users');
  return response.data?.data?.blocked || [];
};

export const blockUser = async (userId) => {
  const response = await apiClient.post('/settings/blocked-users', { userId });
  return response.data?.data;
};

export const unblockUser = async (userId) => {
  const response = await apiClient.delete(`/settings/blocked-users/${userId}`);
  return response.data?.data;
};
