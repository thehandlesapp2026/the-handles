/** Match backend feedPhotoUrl so leftover Cloudinary originals still decode as JPEG. */
const TRANSFORM = 'f_jpg,q_auto:good,w_1080,c_limit,fl_progressive';

export const optimizePhotoUrl = (value) => {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (!/res\.cloudinary\.com/i.test(raw)) return raw;
  if (/\/video\/upload\//i.test(raw)) return raw;
  if (/\/upload\/(?:[^/]*f_jpg|[^/]*w_\d+)/i.test(raw)) return raw;
  if (raw.includes('/image/upload/')) {
    return raw.replace('/image/upload/', `/image/upload/${TRANSFORM}/`);
  }
  if (raw.includes('/upload/')) {
    return raw.replace('/upload/', `/upload/${TRANSFORM}/`);
  }
  return raw;
};
