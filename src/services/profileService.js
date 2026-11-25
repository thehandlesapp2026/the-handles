import apiClient from './apiClient';

export const getMyProfile = async () => {
  const response = await apiClient.get('/profile/me');
  return response.data?.data?.profile;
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
