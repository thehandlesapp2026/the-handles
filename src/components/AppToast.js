import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppText from './AppText';

/**
 * Bottom-center white pill — message only (no Sign in / back actions).
 * Shows only while `visible` is true; does not re-fire on parent re-renders.
 */
const AppToast = ({
  visible,
  title = '',
  message = '',
  tone = 'error',
  onClose,
  duration = 2800,
  /** Ignored — warnings/errors are message-only. */
  actionLabel: _actionLabel,
  onAction: _onAction,
  aboveButton = true,
  /** Extra lift when keyboard is open (from useKeyboardHeight). */
  keyboardOffset = 0,
}) => {
  const insets = useSafeAreaInsets();
  const rise = useRef(new Animated.Value(18)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const onCloseRef = useRef(onClose);
  const wasVisible = useRef(false);
  const keyboardLift = Math.max(0, keyboardOffset - insets.bottom);
  const bottomPad =
    Math.max(insets.bottom, 12) +
    (aboveButton ? 59 + 12 + 10 : 18) +
    keyboardLift;

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!visible) {
      wasVisible.current = false;
      return undefined;
    }
    // Only animate when becoming visible — ignore parent re-renders while open.
    if (wasVisible.current) return undefined;
    wasVisible.current = true;

    rise.setValue(18);
    opacity.setValue(0);
    Animated.parallel([
      Animated.timing(rise, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(rise, {
          toValue: 12,
          duration: 200,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 160,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) onCloseRef.current?.();
      });
    }, duration);

    return () => clearTimeout(timer);
  }, [visible, duration, opacity, rise]);

  if (!visible) return null;

  const isSuccess = tone === 'success';
  const line = isSuccess
    ? title || message || 'Success!'
    : [title, message].filter(Boolean).join(' · ') || 'Something went wrong';

  return (
    <View pointerEvents="box-none" style={[styles.host, { paddingBottom: bottomPad }]}>
      <Animated.View
        style={[styles.pill, { opacity, transform: [{ translateY: rise }] }]}
      >
        <Pressable onPress={() => onCloseRef.current?.()} style={styles.press}>
          <AppText numberOfLines={2} style={styles.text}>
            {line}
          </AppText>
        </Pressable>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 200,
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  pill: {
    maxWidth: '88%',
    borderRadius: 999,
    paddingVertical: 12,
    paddingHorizontal: 22,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0,0,0,0.06)',
  },
  press: {
    alignItems: 'center',
  },
  text: {
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 18,
    color: '#3A3A3A',
  },
});

export default AppToast;
