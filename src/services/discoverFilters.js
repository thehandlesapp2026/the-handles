import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'handles.discoverFilters.v1';

export const DEFAULT_FILTERS = {
  distanceKm: 100,
  ageMin: 18,
  ageMax: 50,
  ageDealbreaker: false,
  gender: 'preferred', // preferred | Women | Men | Non-binary | Everyone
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
