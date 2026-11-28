/**
 * Shared splash → Welcome logo docking geometry.
 * Measured from device capture (~720px wide): full “Handles” ink ≈ 340px ≈ 170dp.
 * Using a larger lockupW pushed the flying H too far left.
 */
export const WELCOME_BRAND = {
  /** Root paddingTop above safe area (WelcomeScreen). */
  rootPad: 20,
  /** Extra padding on the brand block. */
  brandPad: 14,
  /** HandlesLockup hero mark size. */
  markW: 54,
  markH: 58,
  /**
   * Full wordmark width (H mark + “andles”).
   * Keep tight — too large = H docks left of the real header mark.
   */
  lockupW: 168,
  /** Extra right nudge so the flyer H meets the header H. */
  dockNudgeX: 10,
};

/** Absolute Y of the Welcome / splash header lockup. */
export const welcomeLockupTop = (insetsTop) =>
  insetsTop + WELCOME_BRAND.rootPad + WELCOME_BRAND.brandPad;

/** Absolute X of the H mark inside the centered wordmark. */
export const welcomeMarkLeft = (screenW) =>
  (screenW - WELCOME_BRAND.lockupW) / 2 + WELCOME_BRAND.dockNudgeX;

/** Same as lockup top — flyer H docks onto the mark slot. */
export const welcomeBrandTop = welcomeLockupTop;
