/** One active profile video at a time; pause when voice or another video plays. */
let pauseVideo = null;

export const setProfileVideoPauseHandler = (handler) => {
  pauseVideo = typeof handler === 'function' ? handler : null;
};

export const pauseProfileVideo = () => {
  try {
    pauseVideo?.();
  } catch {
    /* ignore */
  }
};