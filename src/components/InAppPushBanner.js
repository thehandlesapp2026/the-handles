import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppText from './AppText';
import { IconChat, IconHeart, IconRose, IconVerified } from './icons/SvgIcon';
import { ACCENT, ACCENT_BRIGHT, CANVAS, INK, INK_MUTED } from '../theme/brand';

const iconForType = (type) => {
  const key = String(type || '').toLowerCase();
  if (key.includes('match') || key.includes('like')) {
    return <IconHeart color={ACCENT} size={18} filled />;
  }
  if (key.includes('chat') || key.includes('message')) {
    return <IconChat color={ACCENT} size={18} />;
  }
  if (key.includes('verify') || key.includes('welcome')) {
    return <IconVerified color={ACCENT} size={18} />;
  }
  return <IconRose color={ACCENT} size={18} />;
};

/**
 * Branded in-app push banner (foreground). Matches Handles teal / canvas theme
 * instead of the default OS notification chrome.
 */
const InAppPushBanner = ({
  visible,
  title = 'Handles',
  body = '',
  type = 'general',
  onPress,
  onClose,
  duration = 5200,
}) => {
  const insets = useSafeAreaInsets();
  const slide = useRef(new Animated.Value(-140)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return undefined;

    Animated.parallel([
      Animated.timing(slide, {
        toValue: 0,
        duration: 420,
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
          toValue: -140,
          duration: 300,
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
  }, [visible, duration, title, body, onClose, opacity, slide]);

  if (!visible) return null;

  return (
    <View pointerEvents="box-none" style={[styles.host, { paddingTop: insets.top + 10 }]}>
      <Animated.View
        style={[
          styles.card,
          {
            opacity,
            transform: [{ translateY: slide }],
          },
        ]}
      >
        <View style={styles.glow} />
        <Pressable
          onPress={() => {
            onPress?.();
            onClose?.();
          }}
          style={styles.row}
        >
          <View style={styles.mark}>{iconForType(type)}</View>
          <View style={styles.copy}>
            <AppText color={ACCENT} style={styles.brand}>
              Handles
            </AppText>
            <AppText color={INK} style={styles.title} numberOfLines={1}>
              {title}
            </AppText>
            {body ? (
              <AppText color={INK_MUTED} style={styles.body} numberOfLines={2}>
                {body}
              </AppText>
            ) : null}
          </View>
          <Pressable
            onPress={onClose}
            hitSlop={12}
            style={styles.dismiss}
          >
            <AppText color={ACCENT} style={styles.dismissText}>
              ✕
            </AppText>
          </Pressable>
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
    zIndex: 200,
    paddingHorizontal: 14,
  },
  card: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: CANVAS,
    borderWidth: 1,
    borderColor: 'rgba(0,171,187,0.18)',
    shadowColor: ACCENT,
    shadowOpacity: 0.18,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  glow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: ACCENT_BRIGHT,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
    gap: 12,
  },
  mark: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,171,187,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(0,171,187,0.22)',
  },
  copy: { flex: 1, minWidth: 0 },
  brand: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  title: { fontWeight: '700', fontSize: 15 },
  body: { marginTop: 2, fontSize: 13, lineHeight: 18 },
  dismiss: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,171,187,0.08)',
  },
  dismissText: { fontSize: 12, fontWeight: '700' },
});

export default InAppPushBanner;
