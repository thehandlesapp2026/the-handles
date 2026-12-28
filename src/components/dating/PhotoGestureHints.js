import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import AppText from '../AppText';
import { BrandFont } from '../../theme/fonts';

const Arrow = ({ dir = 'left' }) => (
  <Svg width={28} height={28} viewBox="0 0 28 28">
    <Path
      d={dir === 'right' ? 'M9 6 L19 14 L9 22' : 'M19 6 L9 14 L19 22'}
      stroke="#FFFFFF"
      strokeWidth={2.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </Svg>
);

/** Simple pointing-hand silhouette (tutorial only). */
const HandIcon = ({ size = 72 }) => (
  <Svg width={size} height={size} viewBox="0 0 72 72">
    <Path
      fill="#FFFFFF"
      d="M33 10c2.4 0 4.2 2 4.2 4.4V30l.8-.4c1.4-2.2 4.4-2.4 6.2-.6 1.2 1.2 1.5 2.8.9 4.3 1.5-.4 3.4.2 4.4 1.6 1.4 1.8 1.2 4.2-.2 5.8 1.3.3 2.5 1.4 2.8 2.9.5 2.2-.8 4.3-2.9 5.1v.4c0 6.4-3.4 12.2-8.8 15.2-2.2 1.2-4.6 1.8-7.1 1.8h-4.2c-6.8 0-12.6-4.4-14.6-10.8L11.4 43c-1-3.2.7-6.6 3.9-7.6 2.2-.7 4.5 0 6 1.6V14.4C21.3 12 23.2 10 25.6 10c2.3 0 4.1 1.8 4.2 4.1V28h1.6V14.4C31.5 12 32.9 10 33 10z"
    />
  </Svg>
);

/**
 * First-time photo-nav coach: left/right arrows + a hand swipe.
 * Does not block likes, passes, or photo taps.
 */
const PhotoGestureHints = ({ visible, height, onFinished }) => {
  const fade = useRef(new Animated.Value(0)).current;
  const handX = useRef(new Animated.Value(0)).current;
  const arrowPulse = useRef(new Animated.Value(0)).current;
  const finishedRef = useRef(false);

  useEffect(() => {
    if (!visible) return undefined;
    finishedRef.current = false;
    fade.setValue(0);
    handX.setValue(0);
    arrowPulse.setValue(0);

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(arrowPulse, {
          toValue: 1,
          duration: 650,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(arrowPulse, {
          toValue: 0,
          duration: 650,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );

    const swipe = Animated.loop(
      Animated.sequence([
        Animated.timing(handX, {
          toValue: 1,
          duration: 720,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(handX, {
          toValue: 0,
          duration: 720,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );

    const intro = Animated.sequence([
      Animated.timing(fade, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.delay(2400),
      Animated.timing(fade, {
        toValue: 0,
        duration: 320,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
    ]);

    pulse.start();
    swipe.start();
    intro.start(({ finished }) => {
      pulse.stop();
      swipe.stop();
      if (finished && !finishedRef.current) {
        finishedRef.current = true;
        onFinished?.();
      }
    });

    return () => {
      pulse.stop();
      swipe.stop();
      intro.stop();
    };
  }, [arrowPulse, fade, handX, onFinished, visible]);

  if (!visible) return null;

  const leftShift = arrowPulse.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });
  const rightShift = arrowPulse.interpolate({ inputRange: [0, 1], outputRange: [0, 8] });
  const handShift = handX.interpolate({ inputRange: [0, 1], outputRange: [-34, 34] });
  const arrowOp = arrowPulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] });

  return (
    <Animated.View
      pointerEvents="none"
      collapsable={false}
      style={[styles.root, height ? { height } : null, { opacity: fade }]}
    >
      <View style={styles.divider} />
      <View style={styles.row}>
        <Animated.View style={[styles.side, { opacity: arrowOp, transform: [{ translateX: leftShift }] }]}>
          <View style={styles.glyph}>
            <Arrow dir="left" />
          </View>
          <AppText style={styles.label}>Tap left{'\n'}previous</AppText>
        </Animated.View>
        <Animated.View style={{ transform: [{ translateX: handShift }] }}>
          <HandIcon />
        </Animated.View>
        <Animated.View
          style={[styles.side, styles.sideRight, { opacity: arrowOp, transform: [{ translateX: rightShift }] }]}
        >
          <View style={styles.glyph}>
            <Arrow dir="right" />
          </View>
          <AppText style={[styles.label, styles.labelRight]}>Tap right{'\n'}next</AppText>
        </Animated.View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 4,
    elevation: 0,
    justifyContent: 'center',
    paddingBottom: 72,
    backgroundColor: 'rgba(18,20,28,0.28)',
  },
  divider: {
    position: 'absolute',
    top: 24,
    bottom: 96,
    left: '50%',
    width: StyleSheet.hairlineWidth,
    marginLeft: -StyleSheet.hairlineWidth,
    borderStyle: 'dashed',
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.55)',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
  },
  side: {
    alignItems: 'center',
    width: 88,
  },
  sideRight: {
    alignItems: 'center',
  },
  glyph: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
  label: {
    marginTop: 8,
    color: '#FFFFFF',
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    textAlign: 'center',
    fontFamily: BrandFont.ui,
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  labelRight: {
    textAlign: 'center',
  },
});

export default PhotoGestureHints;
