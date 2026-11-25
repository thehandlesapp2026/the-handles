import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppText from './AppText';
import { ACCENT, CANVAS, INK } from '../theme/brand';

/**
 * Top slide-in notification toast (replaces Alert for login/signup errors).
 */
const AppToast = ({
  visible,
  title = 'Notice',
  message = '',
  tone = 'error',
  onClose,
  duration = 3200,
}) => {
  const insets = useSafeAreaInsets();
  const slide = useRef(new Animated.Value(-120)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return undefined;

    Animated.parallel([
      Animated.timing(slide, {
        toValue: 0,
        duration: 380,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 280,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(slide, {
          toValue: -120,
          duration: 280,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) onClose?.();
      });
    }, duration);

    return () => clearTimeout(timer);
  }, [visible, duration, onClose, opacity, slide]);

  if (!visible) return null;

  const accent = tone === 'success' ? ACCENT : '#E4574C';

  return (
    <View pointerEvents="box-none" style={[styles.host, { paddingTop: insets.top + 8 }]}>
      <Animated.View
        style={[
          styles.card,
          {
            opacity,
            transform: [{ translateY: slide }],
            borderLeftColor: accent,
          },
        ]}
      >
        <View style={styles.copy}>
          <AppText color={INK} style={styles.title}>
            {title}
          </AppText>
          {message ? (
            <AppText color="rgba(30,33,45,0.65)" style={styles.message}>
              {message}
            </AppText>
          ) : null}
        </View>
        <Pressable onPress={onClose} hitSlop={10}>
          <AppText color={accent} style={styles.dismiss}>
            OK
          </AppText>
        </Pressable>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    paddingHorizontal: 16,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CANVAS,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderLeftWidth: 4,
    shadowColor: '#1E212D',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
    gap: 12,
  },
  copy: { flex: 1 },
  title: { fontWeight: '700', fontSize: 15, marginBottom: 2 },
  message: { fontSize: 13, lineHeight: 18 },
  dismiss: { fontWeight: '700', fontSize: 13 },
});

export default AppToast;
