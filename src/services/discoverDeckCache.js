let cache = null;

export const peekDiscoverCache = () => cache;

export const readDiscoverCache = (userId) => {
  if (!cache) return null;
  if (userId && cache.userId && String(cache.userId) !== String(userId)) return null;
  if (Date.now() - cache.at > 15 * 60 * 1000) return null;
  return Array.isArray(cache.profiles) ? cache.profiles : null;
};

export const writeDiscoverCache = (userId, profiles) => {
  cache = {
    userId: String(userId || ''),
    profiles: Array.isArray(profiles) ? profiles : [],
    at: Date.now(),
  };
};
