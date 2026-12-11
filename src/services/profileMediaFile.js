import { Platform } from 'react-native';

const normalizeUri = (uri) => {
  if (!uri) return '';
  if (Platform.OS === 'android' && !uri.startsWith('file://') && !uri.startsWith('content://')) {
    return `file://${uri}`;
  }
  return uri;
};

/** Read a local video/audio file as a data URL for API upload. */
export const fileUriToDataUrl = async (uri, { mime = 'application/octet-stream' } = {}) => {
  const source = normalizeUri(uri);
  const response = await fetch(source);
  const blob = await response.blob();
  const base64 = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const raw = typeof reader.result === 'string' ? reader.result : '';
      const payload = raw.replace(/^data:[^;]*;base64,/, '');
      resolve(payload);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
  if (!base64) throw new Error('Could not read file');
  return `data:${mime};base64,${base64}`;
};

export const videoFileToDataUrl = (uri) => fileUriToDataUrl(uri, { mime: 'video/mp4' });