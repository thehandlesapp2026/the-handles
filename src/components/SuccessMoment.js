import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Modal, StatusBar, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import AppText from './AppText';
import { ACCENT, CANVAS, INK, INK_MUTED } from '../theme/brand';
import { BrandFont } from '../theme/fonts';

/**
 * Full-screen branded success confirmation (purchase / verify / match).
 * Uses Modal so it always covers the whole screen, including tab bars.
 */
const SuccessMoment = ({
  visible,
  title = 'Success',
  message = '',
  onDone,
  holdMs = 1600,
}) => {
  const ring = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return undefined;
    ring.setValue(0);
    pop.setValue(0);
    fade.setValue(0);

    Animated.sequence([
      Animated.parallel([
        Animated.timing(fade, {
          toValue: 1,
          duration: 280,
          useNativeDriver: true,
        }),
        Animated.timing(ring, {
          toValue: 1,
          duration: 720,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(pop, {
          toValue: 1,
          friction: 5,
          tension: 95,
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(holdMs),
      Animated.timing(fade, {
        toValue: 0,
        duration: 260,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) onDone?.();
    });

    return undefined;
  }, [visible, holdMs, onDone, fade, pop, ring]);

  return (
    <Modal
      visible={Boolean(visible)}
      transparent
      animationType="fade"
      statusBarTranslucent
      presentationStyle="overFullScreen"
      onRequestClose={() => onDone?.()}
    >
      <Animated.View style={[styles.root, { opacity: fade }]}>
        <StatusBar barStyle="dark-content" backgroundColor={CANVAS} />
        <View style={styles.orbWrap}>
          <Animated.View
            style={[
              styles.ring,
              {
                opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] }),
                transform: [
                  {
                    scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.65, 1.6] }),
                  },
                ],
              },
            ]}
          />
          <Animated.View style={[styles.check, { transform: [{ scale: pop }] }]}>
            <Svg width={44} height={44} viewBox="0 0 24 24">
              <Path
                d="M6.8 12.2l3.4 3.4 7-7.1"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth={2.4}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </Animated.View>
        </View>
        <AppText align="center" style={styles.title}>
          {title}
        </AppText>
        {message ? (
          <AppText align="center" color={INK_MUTED} style={styles.message}>
            {message}
          </AppText>
        ) : null}
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: CANVAS,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  orbWrap: {
    width: 140,
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
  },
  ring: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 3,
    borderColor: ACCENT,
  },
  check: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: INK,
    fontSize: 28,
    lineHeight: 44,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
    marginBottom: 10,
    paddingTop: 8,
    paddingBottom: 8,
    includeFontPadding: true,
  },
  message: {
    fontSize: 15,
    lineHeight: 24,
    maxWidth: 320,
    paddingBottom: 4,
    includeFontPadding: true,
  },
});

export default SuccessMoment;
