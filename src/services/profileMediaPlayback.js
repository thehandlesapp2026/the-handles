/** Exclusive profile media: one of video or voice, never both. */

let pauseVideo = null;
let pauseVoice = null;
let voicePlaying = false;

export const setProfileVideoPauseHandler = (handler) => {
  pauseVideo = typeof handler === 'function' ? handler : null;
};

export const setProfileVoicePauseHandler = (handler) => {
  pauseVoice = typeof handler === 'function' ? handler : null;
};

export const pauseProfileVideo = () => {
  try {
    pauseVideo?.();
  } catch {
    /* ignore */
  }
};

export const pauseProfileVoice = () => {
  voicePlaying = false;
  try {
    pauseVoice?.();
  } catch {
    /* ignore */
  }
};

export const setProfileVoicePlaying = (playing) => {
  voicePlaying = Boolean(playing);
};

export const isProfileVoicePlaying = () => voicePlaying;
