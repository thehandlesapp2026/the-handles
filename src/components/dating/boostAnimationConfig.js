/**
 * Profile Boost lightning intro (Discover card).
 *
 * TESTING: BOOST_INTRO_PREVIEW_ALL = true → play on every new profile card.
 * PRODUCTION: set false → play only when the profile is boosted.
 */
export const BOOST_INTRO_PREVIEW_ALL = false;

export const isProfileBoosted = (profile) =>
  Boolean(
    profile?.isBoosted ||
      (profile?.boostedUntil && new Date(profile.boostedUntil).getTime() > Date.now()),
  );

export const shouldPlayBoostIntro = (profile) =>
  Boolean(profile) && (BOOST_INTRO_PREVIEW_ALL || isProfileBoosted(profile));
