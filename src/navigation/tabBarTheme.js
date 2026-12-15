/** Shared tab-bar metrics so Chat and the navigator stay aligned. */

export const TAB_ACTIVE = '#13A69C';
export const TAB_INACTIVE = '#A0A0A0';
export const TAB_ICON_SIZE = 26;
export const TAB_ICON_STROKE = 1.9;
export const TAB_BAR_CONTENT_HEIGHT = 50;

export const tabBarBottomPad = (inset) => Math.max(Number(inset) || 0, 8);

export const tabBarHeight = (inset) => TAB_BAR_CONTENT_HEIGHT + tabBarBottomPad(inset);
