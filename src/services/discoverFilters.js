import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY_PREFIX = 'handles.discoverFilters.v8.';

export const DEFAULT_FILTERS = {
  applied: false,
  distanceKm: 100,
  ageMin: 18,
  ageMax: 60,
  ageDealbreaker: true,
  gender: 'preferred',
  hopingToMeet: [],
  intention: 'Any',
  drinking: 'Any',
  smoking: 'Any',
  religion: 'Any',
  sexuality: 'Any',
  languages: [],
  city: '',
  education: '',
  occupation: '',
  originLat: null,
  originLng: null,
};

const storageKey = (userId) => KEY_PREFIX + String(userId || 'anon');

const trimText = (value) => String(value || '').trim();

const parseCoord = (value) => {
  if (value == null || value === '') return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n === 0) return null;
  return n;
};

const hopingList = (value) => {
  if (Array.isArray(value)) {
    return value.map((row) => String(row).trim()).filter(Boolean);
  }
  const text = trimText(value);
  if (!text) return [];
  return text.split(',').map((row) => row.trim()).filter(Boolean);
};

const normalize = (filters, applied) => ({
  ...DEFAULT_FILTERS,
  ...filters,
  applied: Boolean(applied),
  hopingToMeet: hopingList(filters?.hopingToMeet),
  gender: trimText(filters?.gender) || 'preferred',
  city: trimText(filters?.city),
  education: trimText(filters?.education),
  occupation: trimText(filters?.occupation),
  originLat: parseCoord(filters?.originLat),
  originLng: parseCoord(filters?.originLng),
  languages: Array.isArray(filters?.languages)
    ? filters.languages.map((row) => String(row).trim()).filter(Boolean)
    : [],
});

/** Starting values on the Filters screen — not used on Discover until Apply. */
export const filtersFromProfile = (profile) => {
  if (!profile) return { ...DEFAULT_FILTERS };
  return {
    ...DEFAULT_FILTERS,
    hopingToMeet: hopingList(profile.interestedIn),
    gender: 'preferred',
  };
};

/** Feed request: saved filters only after Apply; otherwise gender preference only. */
export const loadDiscoverFilters = async (userId) => {
  try {
    const raw = await AsyncStorage.getItem(storageKey(userId));
    if (!raw) return { ...DEFAULT_FILTERS, applied: false };
    const saved = JSON.parse(raw);
    if (!saved?.applied) return { ...DEFAULT_FILTERS, applied: false };
    return normalize(saved, true);
  } catch (_) {
    return { ...DEFAULT_FILTERS, applied: false };
  }
};

/** Filters screen: last applied set, or hoping-to-meet from the profile. */
export const loadFilterForm = async (profile) => {
  const userId = profile?.userId || profile?.id;
  try {
    const raw = await AsyncStorage.getItem(storageKey(userId));
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved?.applied) return normalize(saved, true);
    }
  } catch (_) {
    /* fall through */
  }
  return filtersFromProfile(profile);
};

export const saveDiscoverFilters = async (filters, userId) => {
  const next = normalize(filters, true);
  await AsyncStorage.setItem(storageKey(userId), JSON.stringify(next));
  return next;
};

export const clearDiscoverFilters = async (userId) => {
  const next = { ...DEFAULT_FILTERS, applied: true };
  await AsyncStorage.setItem(storageKey(userId), JSON.stringify(next));
  return next;
};
