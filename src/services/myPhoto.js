const listeners = new Set();
let current = '';

const isLocal = (uri) => /^(file|content|ph|assets-library):/i.test(String(uri || ''));

/** Public photo URL plus a version so a replaced image is not stuck in cache. */
export const profilePhotoUri = (profile) => {
  if (!profile) return '';
  const photos = Array.isArray(profile.photos) ? profile.photos.filter(Boolean) : [];
  const index = Math.min(
    Math.max(0, Number(profile.primaryPhotoIndex) || 0),
    Math.max(0, photos.length - 1),
  );
  const uri = profile.primaryPhoto || photos[index] || '';
  if (!uri || isLocal(uri)) return uri || '';
  const version = profile.updatedAt || profile.updated_at || '';
  if (!version) return uri;
  const base = String(uri).replace(/([?&])v=[^&]*/g, '').replace(/[?&]$/, '');
  const sep = base.includes('?') ? '&' : '?';
  return `${base}${sep}v=${encodeURIComponent(version)}`;
};

export const getMyPhoto = () => current;

export const setMyPhoto = (uri) => {
  const next = uri || '';
  if (next === current) return;
  current = next;
  listeners.forEach((fn) => fn(current));
};

export const subscribeMyPhoto = (fn) => {
  listeners.add(fn);
  fn(current);
  return () => listeners.delete(fn);
};
