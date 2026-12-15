export const FREE_LIKE_CAP = 5;

export const isPremiumLikes = (entitlement) => Boolean(entitlement?.unlimitedLikes);

export const likeLimitOf = (entitlement) => {
  if (isPremiumLikes(entitlement)) return Number.POSITIVE_INFINITY;
  const n = Number(entitlement?.limit);
  return Number.isFinite(n) && n >= 0 ? n : FREE_LIKE_CAP;
};

/** Free likes are done — hide the deck and show Buy plan. */
export const isFreeLikesExhausted = (entitlement) => {
  if (!entitlement || isPremiumLikes(entitlement)) return false;
  if (typeof entitlement.remaining === 'number' && entitlement.remaining <= 0) return true;
  const used = Number(entitlement.used);
  return Number.isFinite(used) && used >= likeLimitOf(entitlement);
};

export const mergeLikeEntitlement = (prev, next) => {
  if (isPremiumLikes(next) || isPremiumLikes(prev)) {
    return { ...(prev || {}), ...(next || {}) };
  }
  const used = Number(next?.used);
  const prevUsed = Number(prev?.used) || 0;
  const resolvedUsed = Number.isFinite(used) ? used : prevUsed + 1;
  const limit = likeLimitOf(next || prev);
  const remaining =
    typeof next?.remaining === 'number'
      ? next.remaining
      : Math.max(0, limit - resolvedUsed);
  return {
    ...(prev || {}),
    ...(next || {}),
    used: resolvedUsed,
    limit,
    remaining,
  };
};

export const resetCopy = (entitlement) => {
  const mode = String(entitlement?.reset || 'never');
  if (mode === 'plan') return 'Your plan likes last until this billing period ends.';
  if (mode === 'daily') return 'Your free likes reset every day.';
  if (mode === 'weekly') return 'Your free likes reset every week.';
  if (mode === 'monthly') return 'Your free likes reset every month.';
  if (mode === 'every_5_days') return 'Your free likes reset every 5 days.';
  if (mode === 'custom') {
    const days = Number(entitlement?.resetDays) || 5;
    return `Your free likes reset every ${days} day${days === 1 ? '' : 's'}.`;
  }
  return 'Upgrade your plan to keep liking people.';
};
