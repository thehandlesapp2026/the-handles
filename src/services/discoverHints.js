import AsyncStorage from '@react-native-async-storage/async-storage';

const ENABLED_KEY = 'handles.discover.photoGestureHints';
const SEEN_KEY = 'handles.discover.photoGestureHintsSeen.v3';

const isOn = (raw) => raw !== '0' && raw !== 'false';

/** Default ON. Survives restart. Independent of photo navigation. */
export const getDiscoverHintsPref = async () => {
  try {
    const raw = await AsyncStorage.getItem(ENABLED_KEY);
    if (raw == null || raw === '') {
      await AsyncStorage.setItem(ENABLED_KEY, '1');
      return true;
    }
    return isOn(raw);
  } catch (_) {
    return true;
  }
};

export const setDiscoverHintsPref = async (enabled) => {
  await AsyncStorage.setItem(ENABLED_KEY, enabled ? '1' : '0');
};

export const getDiscoverHintsSeen = async () => {
  try {
    const raw = await AsyncStorage.getItem(SEEN_KEY);
    return raw === '1' || raw === 'true';
  } catch (_) {
    return false;
  }
};

export const setDiscoverHintsSeen = async (seen) => {
  await AsyncStorage.setItem(SEEN_KEY, seen ? '1' : '0');
};
