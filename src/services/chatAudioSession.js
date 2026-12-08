import { Platform, PermissionsAndroid } from 'react-native';
import Sound from 'react-native-nitro-sound';

export const SPEEDS = [0.5, 1, 1.5, 2];

let activePlayId = null;
let recording = false;

export const formatClock = (msOrSec) => {
  const ms = Number(msOrSec) > 1000 ? Number(msOrSec) : Number(msOrSec) * 1000;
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

export const playUri = async (id, uri, { onProgress, onEnd, speed = 1 } = {}) => {
  if (!uri) return;
  if (activePlayId && activePlayId !== id) {
    await stopPlayback();
  }
  if (activePlayId === id) {
    await Sound.resumePlayer();
    return;
  }
  await stopPlayback();
  activePlayId = id;
  Sound.addPlayBackListener((meta) => {
    const current = Number(meta?.currentPosition) || 0;
    const duration = Number(meta?.duration) || 0;
    onProgress?.({ current, duration });
    if (duration > 0 && current >= duration - 40) {
      onEnd?.();
      stopPlayback();
    }
  });
  await Sound.startPlayer(uri);
  try {
    await Sound.setPlaybackSpeed(speed);
  } catch {
    /* unsupported */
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

export const fileUriToDataUrl = (uri) =>
  new Promise((resolve, reject) => {
    const path = String(uri || '');
    if (!path) {
      reject(new Error('Missing audio file'));
      return;
    }
    const xhr = new XMLHttpRequest();
    xhr.onload = () => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result || ''));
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
