/** Keep in sync with backend matchPreferences.genderBucket / strictPrefersGender. */

const normalizeToken = (value = '') =>
  String(value)
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ');

export const genderBucket = (gender = '') => {
  const g = normalizeToken(gender);
  if (!g) return 'unknown';
  if (/\b(women|woman|female|she|her)\b/.test(g) || g === 'f') return 'woman';
  if (/\b(men|man|male|he|him)\b/.test(g) || g === 'm') return 'man';
  if (g.includes('non') || g.includes('nb') || g.includes('other') || g.includes('self')) {
    return 'nonbinary';
  }
  return g;
};

const interestBuckets = (interestedIn = []) => {
  const list = Array.isArray(interestedIn) ? interestedIn : [interestedIn];
  const buckets = new Set();
  list.forEach((item) => {
    const t = normalizeToken(item);
    if (!t) return;
    if (t.includes('every') || t.includes('all') || t === 'anyone') {
      buckets.add('everyone');
      return;
    }
    buckets.add(genderBucket(t));
  });
  return buckets;
};

/** Viewer's Discover preference: unknown / missing gender does not pass a specific choice. */
export const cardMatchesViewerInterest = (interestedIn, otherGender) => {
  const wants = interestBuckets(interestedIn);
  if (!wants.size || wants.has('everyone')) return true;
  return wants.has(genderBucket(otherGender));
};
