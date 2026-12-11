import AsyncStorage from '@react-native-async-storage/async-storage';

// v7: Discover stays open until the user taps Apply filters.
const KEY = 'handles.discoverFilters.v7';

export const DEFAULT_FILTERS = {
  applied: false,
  distanceKm: 100,
  ageMin: 18,
  ageMax: 55,
  ageDealbreaker: true,
  gender: 'preferred',
  intention: 'Any',
  drinking: 'Any',
  smoking: 'Any',
  religion: 'Any',
  sexuality: 'Any',
  languages: [],
  city: '',
  education: '',
  occupation: '',
};

const orAny = (value) => {
  const text = String(value || '').trim();
  return text || 'Any';
};

const trimText = (value) => String(value || '').trim();

export const filtersFromProfile = (profile) => {
  if (!profile) return { ...DEFAULT_FILTERS };
  return {
    ...DEFAULT_FILTERS,
    drinking: orAny(profile.drinking),
    smoking: orAny(profile.smoking),
    religion: orAny(profile.religion),
    sexuality: orAny(profile.sexuality),
    intention: orAny(profile.intention),
    languages: Array.isArray(profile.languages)
      ? profile.languages.map((row) => String(row).trim()).filter(Boolean)
      : [],
  };
};

const normalize = (filters, applied) => ({
  ...DEFAULT_FILTERS,
  ...filters,
  applied: Boolean(applied),
  city: trimText(filters?.city),
  education: trimText(filters?.education),
  occupation: trimText(filters?.occupation),
});

/** Feed request: saved filters only after Apply; otherwise a wide deck. */
export const loadDiscoverFilters = async () => {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_FILTERS, applied: false };
    const saved = JSON.parse(raw);
    if (!saved?.applied) return { ...DEFAULT_FILTERS, applied: false };
    return normalize(saved, true);
  } catch (_) {
    return { ...DEFAULT_FILTERS, applied: false };
  }
};

/** Filters screen: last applied set, or profile-based starting values (not used until Apply). */
export const loadFilterForm = async (profile) => {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved?.applied) return normalize(saved, true);
    }
  } catch (_) {
    /* fall through */
  }
  return filtersFromProfile(profile);
};

export const saveDiscoverFilters = async (filters) => {
  const next = normalize(filters, true);
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  return next;
};
