import { Platform, PermissionsAndroid } from 'react-native';
import Sound from 'react-native-nitro-sound';
import { API_ORIGIN } from './apiClient';

export const SPEEDS = [0.5, 1, 1.5, 2];

let activePlayId = null;
let recording = false;

/**
 * Format a duration clock. Input is always milliseconds
 * (nitro recorder/player positions, and UI timers).
 * Old heuristic (value <= 1000 → seconds) caused 960ms to show as 16:00.
 */
export const formatClock = (msInput) => {
  const ms = Number(msInput);
  const totalSec = Math.max(0, Math.floor((Number.isFinite(ms) ? ms : 0) / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
};

export const ensureMicPermission = async () => {
  if (Platform.OS !== 'android') return true;
  const granted = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    {
      title: 'Microphone permission',
      message: 'Handles needs the microphone to send voice notes.',
      buttonPositive: 'Allow',
      buttonNegative: 'Deny',
    },
  );
  return granted === PermissionsAndroid.RESULTS.GRANTED;
};

export const startRecording = async (onProgress) => {
  const allowed = await ensureMicPermission();
  if (!allowed) {
    const error = new Error('Microphone permission denied');
    error.code = 'MIC_DENIED';
    throw error;
  }
  await stopPlayback();
  try {
    Sound.removeRecordBackListener?.();
  } catch {
    /* idle */
  }
  if (typeof Sound.setSubscriptionDuration === 'function') {
    Sound.setSubscriptionDuration(0.12);
  }
  const path = await Sound.startRecorder(undefined, undefined, true);
  recording = true;
  Sound.addRecordBackListener((meta) => {
    onProgress?.({
      position: Number(meta?.currentPosition) || 0,
      metering: Number(meta?.currentMetering) || 0,
    });
  });
  return path;
};

export const stopRecording = async () => {
  try {
    const path = await Sound.stopRecorder();
    Sound.removeRecordBackListener?.();
    recording = false;
    return path;
  } catch (error) {
    Sound.removeRecordBackListener?.();
    recording = false;
    throw error;
  }
};

export const cancelRecording = async () => {
  try {
    if (recording) await Sound.stopRecorder();
  } catch {
    /* already stopped */
  }
  try {
    Sound.removeRecordBackListener?.();
  } catch {
    /* ignore */
  }
  recording = false;
};

export const stopPlayback = async () => {
  try {
    await Sound.stopPlayer();
  } catch {
    /* idle */
  }
  try {
    Sound.removePlayBackListener?.();
  } catch {
    /* ignore */
  }
  activePlayId = null;
};

const MEDIA_ID_PATH = /\/media\/[a-f0-9]{24}$/i;

/** Map production/stored hosts to the API the app is using (critical for local dev + adb reverse). */
const localizeMediaUrl = (resolved) => {
  const clean = String(resolved || '').split('?')[0];
  if (!MEDIA_ID_PATH.test(clean)) return resolved;
  const path = clean.replace(/^https?:\/\/[^/]+/i, '');
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    return `${API_ORIGIN}${path}`;
  }
  return resolved;
};

/** Voice notes are stored as /uploads/... The player needs a full http(s) or file URI. */
export const resolvePlayableUri = (uri) => {
  const raw = String(uri || '').trim();
  if (!raw) return '';
  if (raw.startsWith('data:') || raw.startsWith('file:') || raw.startsWith('content:')) {
    return raw;
  }
  let resolved = raw;
  if (/^https?:\/\//i.test(raw)) {
    resolved = raw;
  } else if (raw.startsWith('//')) {
    resolved = `https:${raw}`;
  } else if (raw.startsWith('/')) {
    resolved = `${API_ORIGIN}${raw}`;
  }
  return localizeMediaUrl(resolved);
};

/** Playback URL (fix legacy Cloudinary ...mp4.mp4 paths; use API URL as-is). */
export const resolveVideoPlaybackUri = (uri) => {
  let url = resolvePlayableUri(uri);
  if (!url) return '';
  const [rawPath, query] = url.split('?');
  const path = rawPath
    .replace(/(\.mp4){2,}$/gi, '.mp4')
    .replace(/(\.mov){2,}$/gi, '.mov')
    .replace(/(\.webm){2,}$/gi, '.webm');
  return query ? `${path}?${query}` : path;
};

export const playUri = async (id, uri, { onProgress, onEnd, speed = 1 } = {}) => {
  const playable = resolvePlayableUri(uri);
  if (!playable || playable.startsWith('data:')) return playable;
  if (activePlayId && activePlayId !== id) {
    await stopPlayback();
  }
  if (activePlayId === id) {
    try {
      await Sound.resumePlayer();
      return;
    } catch {
      activePlayId = null;
    }
  }
  await stopPlayback();
  activePlayId = id;
  const startedAt = Date.now();
  Sound.addPlayBackListener((meta) => {
    const current = Number(meta?.currentPosition) || 0;
    const duration = Number(meta?.duration) || 0;
    onProgress?.({ current, duration });
    if (duration > 500 && current >= duration - 80 && Date.now() - startedAt > 400) {
      onEnd?.();
      stopPlayback();
    }
  });
  try {
    await Sound.startPlayer(playable);
    // Setting speed 1 on Android pauses MediaPlayer. Only change it when asked.
    if (speed && speed !== 1) {
      try {
        await Sound.setPlaybackSpeed(speed);
        await Sound.resumePlayer();
      } catch {
        /* keep normal speed */
      }
    }
  } catch (error) {
    await stopPlayback();
    throw error;
  }
};

export const pausePlayback = async () => {
  try {
    await Sound.pausePlayer();
  } catch {
    /* ignore */
  }
};

export const seekPlayback = async (ms) => {
  try {
    await Sound.seekToPlayer(Math.max(0, Number(ms) || 0));
  } catch {
    /* ignore */
  }
};

export const setSpeed = async (speed) => {
  try {
    await Sound.setPlaybackSpeed(Number(speed) || 1);
  } catch {
    /* ignore */
  }
};

export const getActivePlayId = () => activePlayId;

const mimeFromPath = (path) => {
  const lower = String(path || '').toLowerCase();
  if (lower.endsWith('.wav')) return 'audio/wav';
  if (lower.endsWith('.mp3')) return 'audio/mpeg';
  if (lower.endsWith('.aac')) return 'audio/aac';
  if (lower.endsWith('.webm')) return 'audio/webm';
  if (lower.endsWith('.ogg')) return 'audio/ogg';
  if (lower.endsWith('.3gp') || lower.endsWith('.3gpp')) return 'audio/3gpp';
  // nitro-sound Android typically writes AAC in an mp4/m4a container
  return 'audio/mp4';
};

export const fileUriToDataUrl = (uri) =>
  new Promise((resolve, reject) => {
    const path = String(uri || '');
    if (!path) {
      reject(new Error('Missing audio file'));
      return;
    }
    const forcedMime = mimeFromPath(path);
    const xhr = new XMLHttpRequest();
    xhr.onload = () => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const raw = String(reader.result || '');
        if (!raw.startsWith('data:')) {
          reject(new Error('Could not read audio'));
          return;
        }
        // Android often returns application/octet-stream — force a real audio MIME.
        const fixed = raw.replace(/^data:[^;]+;base64,/, `data:${forcedMime};base64,`);
        resolve(fixed);
      };
      reader.onerror = () => reject(new Error('Could not read audio'));
      reader.readAsDataURL(xhr.response);
    };
    xhr.onerror = () => reject(new Error('Could not load audio file'));
    xhr.responseType = 'blob';
    xhr.open('GET', path.startsWith('file://') ? path : `file://${path}`);
    xhr.send();
  });

export const cleanupAudioSession = async () => {
  await cancelRecording();
  await stopPlayback();
};
