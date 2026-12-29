import ImageResizer from '@bam.tech/react-native-image-resizer';
import apiClient from './apiClient';

export const isLocalPhotoUri = (uri) =>
  /^(file|content|ph|assets-library):/i.test(String(uri || '').trim());

const readUriAsJpegDataUrl = async (uri) => {
  let source = uri;
  try {
    const resized = await ImageResizer.createResizedImage(uri, 1080, 1080, 'JPEG', 80, 0);
    if (resized?.uri) source = resized.uri;
  } catch {
    // Fall back to the original file.
  }
  const res = await fetch(source);
  const blob = await res.blob();
  const raw = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
  const payload = String(raw).replace(/^data:[^;]*;base64,/, '');
  if (!payload) throw new Error('Could not read photo');
  return `data:image/jpeg;base64,${payload}`;
};

/** Uploads one device photo and returns its public URL. */
export const uploadLocalPhoto = async (uri) => {
  const imageBase64 = await readUriAsJpegDataUrl(uri);
  const response = await apiClient.post('/profile/photos/upload', { imageBase64 });
  return response.data?.data?.url;
};

/**
 * Replaces device-local photo URIs with uploaded URLs so other users can see them.
 * Local files that no longer exist are dropped when `dropMissing` is set.
 */
export const ensureRemotePhotos = async (photos = [], { dropMissing = false } = {}) => {
  const out = [];
  for (const uri of (Array.isArray(photos) ? photos : []).filter(Boolean)) {
    if (!isLocalPhotoUri(uri)) {
      out.push(uri);
      continue;
    }
    try {
      const url = await uploadLocalPhoto(uri);
      if (url) out.push(url);
      else if (!dropMissing) throw new Error('Upload failed');
    } catch (error) {
      if (!dropMissing) throw error;
    }
  }
  return out;
};

export const getMyProfileBundle = async () => {
  const response = await apiClient.get('/profile/me');
  return response.data?.data || {};
};

export const getMyProfile = async () => {
  const data = await getMyProfileBundle();
  return data.profile;
};

export const updateMyProfile = async (draft, { lenientPhotos = false } = {}) => {
  const body = { ...draft };
  if (Array.isArray(body.photos)) {
    const incoming = body.photos.filter(Boolean);
    body.photos = await ensureRemotePhotos(incoming, { dropMissing: lenientPhotos });
    // Do not PATCH photos: [] after a failed local upload — that wipes the new account.
    if (lenientPhotos && !body.photos.length && incoming.some(isLocalPhotoUri)) {
      delete body.photos;
    }
  }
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

/** Older builds saved device paths; upload any that still exist on this phone. */
export const syncLocalProfilePhotos = async () => {
  const profile = await getMyProfile();
  const list = Array.isArray(profile?.photos) ? profile.photos : [];
  if (!list.some(isLocalPhotoUri)) return false;
  const remoteBefore = list.filter((uri) => uri && !isLocalPhotoUri(uri)).length;
  const photos = await ensureRemotePhotos(list, { dropMissing: true });
  // Nothing recovered on this phone — leave the record for the device that has the files.
  if (photos.length <= remoteBefore) return false;
  await apiClient.patch('/profile/me', { photos });
  return true;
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

export const uploadProfileVideo = async (videoBase64, posterBase64) => {
  const response = await apiClient.post('/profile/video', {
    videoBase64,
    posterBase64,
  });
  return response.data?.data;
};

export const deleteProfileVideo = async () => {
  const response = await apiClient.delete('/profile/video');
  return response.data?.data;
};

export const uploadProfileVoicePrompt = async ({
  audioBase64,
  audioDuration,
  audioFormat = 'm4a',
  title,
}) => {
  const response = await apiClient.post('/profile/voice-prompt', {
    audioBase64,
    audioDuration,
    audioFormat,
    title,
  });
  return response.data?.data;
};

export const deleteProfileVoicePrompt = async () => {
  const response = await apiClient.delete('/profile/voice-prompt');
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

export const deleteAccount = async ({ reason, note } = {}) => {
  const response = await apiClient.delete('/settings/account', {
    data: { confirm: 'DELETE', reason, note: note || '' },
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
