import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient, { API_ORIGIN } from './apiClient';

const CACHE_KEY = 'hingeapp.assetCatalog.v1';

let memory = {
  cities: [],
  assetsByKey: {},
};

const apply = (payload) => {
  memory = {
    cities: Array.isArray(payload?.cities) ? payload.cities : [],
    assetsByKey: payload?.assetsByKey && typeof payload.assetsByKey === 'object'
      ? payload.assetsByKey
      : {},
  };
};

export const assetUri = (imagePath) => {
  const raw = String(imagePath || '').trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  const origin = String(API_ORIGIN || '').replace(/\/$/, '');
  return `${origin}${raw.startsWith('/') ? raw : `/${raw}`}`;
};

export const loadAssetCatalog = async () => {
  try {
    const cached = await AsyncStorage.getItem(CACHE_KEY);
    if (cached) apply(JSON.parse(cached));
  } catch (_) {
    /* ignore bad cache */
  }

  try {
    const [citiesRes, assetsRes] = await Promise.all([
      apiClient.get('/catalog/cities'),
      apiClient.get('/catalog'),
    ]);
    const cities = citiesRes.data?.data?.cities || [];
    const assets = assetsRes.data?.data?.assets || [];
    const assetsByKey = {};
    assets.forEach((row) => {
      if (row?.key) assetsByKey[row.key] = row;
    });
    const payload = { cities, assetsByKey };
    apply(payload);
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch (_) {
    /* keep cache / empty */
  }
  return memory;
};

export const getCatalogCities = (fallback = []) => {
  if (memory.cities.length) {
    return memory.cities.map((row) => ({
      id: row.id,
      label: row.label || row.id,
      state: row.state || '',
      image: assetUri(row.imagePath),
    }));
  }
  return fallback;
};

export const getAssetUri = (key) => {
  const row = memory.assetsByKey[key];
  return row ? assetUri(row.imagePath) : '';
};
