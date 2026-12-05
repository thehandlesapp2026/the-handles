import React, { useEffect, useState } from 'react';
import { AppState, Image, StyleSheet, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CANVAS } from '../theme/brand';

const PREF_KEY = 'handles.privacy.hideAppPreview';

export const getHideAppPreviewPref = async () => {
  const raw = await AsyncStorage.getItem(PREF_KEY);
  if (raw == null) return true;
  return raw === '1' || raw === 'true';
};

export const setHideAppPreviewPref = async (enabled) => {
  await AsyncStorage.setItem(PREF_KEY, enabled ? '1' : '0');
};

/**
 * White privacy screen when app is inactive/background so recent-apps
 * snapshots do not show chats, likes, or profile photos.
 */
const PrivacyOverlay = () => {
  const [hidden, setHidden] = useState(false);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    let mounted = true;
    getHideAppPreviewPref().then((value) => {
      if (mounted) setEnabled(value);
    });
    const sub = AppState.addEventListener('change', (state) => {
      getHideAppPreviewPref().then((value) => {
        if (!mounted) return;
        setEnabled(value);
        setHidden(value && (state === 'background' || state === 'inactive'));
      });
    });
    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  if (!enabled || !hidden) return null;

  return (
    <View style={styles.overlay} pointerEvents="none">
      <View style={styles.logoWrap}>
        <View style={styles.logoDot} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: CANVAS,
    zIndex: 99999,
    elevation: 99999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoWrap: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: '#E8F7F8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#00ABBB',
  },
});

export default PrivacyOverlay;
