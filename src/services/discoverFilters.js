import AsyncStorage from '@react-native-async-storage/async-storage';

// v3: old saves defaulted to gender=Everyone, which ignored the profile's "Interested in".
const KEY = 'handles.discoverFilters.v3';

export const DEFAULT_FILTERS = {
  distanceKm: 100,
  ageMin: 18,
  ageMax: 55,
  ageDealbreaker: true,
  gender: 'preferred', // preferred | Women | Men | Non-binary
  intention: 'Any',
};

export const loadDiscoverFilters = async () => {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_FILTERS };
    return { ...DEFAULT_FILTERS, ...JSON.parse(raw) };
  } catch (_) {
    return { ...DEFAULT_FILTERS };
  }
};

export const saveDiscoverFilters = async (filters) => {
  const next = { ...DEFAULT_FILTERS, ...filters };
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  return next;
};
