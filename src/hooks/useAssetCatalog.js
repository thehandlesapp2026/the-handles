import { useEffect, useState } from 'react';
import { INDIA_CITIES } from '../data/onboardingOptions';
import { getAssetUri, getCatalogCities, loadAssetCatalog } from '../services/assetCatalog';

export const useAssetCatalog = () => {
  const [cities, setCities] = useState(() => getCatalogCities(INDIA_CITIES));
  const [ready, setReady] = useState(Boolean(getCatalogCities([]).length));

  useEffect(() => {
    let alive = true;
    loadAssetCatalog().then(() => {
      if (!alive) return;
      setCities(getCatalogCities(INDIA_CITIES));
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  return { cities, ready, getAssetUri };
};
