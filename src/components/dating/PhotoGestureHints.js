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

const SideCopy = ({ dir, tapOp, swipeOp }) => (
  <View style={[styles.side, dir === 'right' && styles.sideRight]}>
    <View style={styles.glyph}>
      <Arrow dir={dir} />
    </View>
    <View style={styles.copyStack}>
      <Animated.View style={[styles.copyLayer, { opacity: tapOp }]}>
        <AppText style={[styles.label, dir === 'right' && styles.labelRight]}>
          {dir === 'left' ? 'Tap left\nprevious' : 'Tap right\nnext'}
        </AppText>
      </Animated.View>
      <Animated.View style={[styles.copyLayer, styles.copyOnTop, { opacity: swipeOp }]}>
        <AppText style={[styles.label, dir === 'right' && styles.labelRight]}>
          {dir === 'left' ? 'Swipe left\nmatch' : 'Swipe right\nclose'}
        </AppText>
      </Animated.View>
    </View>
  </View>
);

/**
 * Coach on every profile (default ON): tap photos, then swipe like/pass.
 * Same arrow circles as live swipe. Does not block gestures.
 */
const PhotoGestureHints = ({ visible, height, hintBottom = 92, onFinished }) => {
  const fade = useRef(new Animated.Value(0)).current;
  const handX = useRef(new Animated.Value(0.5)).current;
  const tapScale = useRef(new Animated.Value(1)).current;
  const arrowPulse = useRef(new Animated.Value(0)).current;
  const phase = useRef(new Animated.Value(0)).current;
  const finishedRef = useRef(false);

  useEffect(() => {
    if (!visible) return undefined;
    finishedRef.current = false;
    fade.setValue(0);
    handX.setValue(0.5);
    tapScale.setValue(1);
    arrowPulse.setValue(0);
    phase.setValue(1);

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

    const swipeDrag = Animated.loop(
      Animated.sequence([
        Animated.timing(handX, {
          toValue: 1,
          duration: 780,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(handX, {
          toValue: 0,
          duration: 780,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );

    const clickArrow = (to) =>
      Animated.sequence([
        Animated.timing(handX, {
          toValue: to,
          duration: 320,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(tapScale, {
          toValue: 0.78,
          duration: 110,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(tapScale, {
          toValue: 1,
          duration: 140,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.delay(160),
      ]);

    const tapClicks = Animated.loop(
      Animated.sequence([clickArrow(0), clickArrow(1)]),
    );

    let tapClicksRunning = null;
    const intro = Animated.sequence([
      Animated.timing(fade, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.delay(2400),
      Animated.timing(phase, {
        toValue: 0,
        duration: 280,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]);

    pulse.start();
    swipeDrag.start();
    intro.start(({ finished }) => {
      if (!finished) return;
      swipeDrag.stop();
      tapClicksRunning = tapClicks;
      tapClicks.start();
      Animated.sequence([
        Animated.delay(2400),
        Animated.timing(fade, {
          toValue: 0,
          duration: 320,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start(({ finished: done }) => {
        tapClicks.stop();
        pulse.stop();
        if (done && !finishedRef.current) {
          finishedRef.current = true;
          onFinished?.();
        }
      });
    });

    return () => {
      pulse.stop();
      swipeDrag.stop();
      tapClicksRunning?.stop();
      intro.stop();
    };
  }, [arrowPulse, fade, handX, onFinished, phase, tapScale, visible]);

  if (!visible) return null;

  const leftShift = arrowPulse.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });
  const rightShift = arrowPulse.interpolate({ inputRange: [0, 1], outputRange: [0, 8] });
  const swipeShift = handX.interpolate({ inputRange: [0, 1], outputRange: [-42, 42] });
  const tapShift = handX.interpolate({ inputRange: [0, 1], outputRange: [-108, 108] });
  const tapOp = phase.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const swipeOp = phase.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });
  const handShift = Animated.add(
    Animated.multiply(swipeOp, swipeShift),
    Animated.multiply(tapOp, tapShift),
  );
  const arrowOp = arrowPulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] });

  return (
    <Animated.View
      pointerEvents="none"
      collapsable={false}
      style={[styles.root, height ? { height } : null, { opacity: fade }]}
    >
      <View style={styles.row}>
        <Animated.View style={{ opacity: arrowOp, transform: [{ translateX: leftShift }] }}>
          <SideCopy dir="left" tapOp={tapOp} swipeOp={swipeOp} />
        </Animated.View>
        <Animated.View style={{ transform: [{ translateX: handShift }, { scale: tapScale }] }}>
          <HandIcon />
        </Animated.View>
        <Animated.View style={{ opacity: arrowOp, transform: [{ translateX: rightShift }] }}>
          <SideCopy dir="right" tapOp={tapOp} swipeOp={swipeOp} />
        </Animated.View>
      </View>
      <AppText style={[styles.settingsHint, { bottom: hintBottom }]}>
        Turn this off in Settings if you don’t want it again
      </AppText>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 4,
    elevation: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(18,20,28,0.28)',
  },
  settingsHint: {
    position: 'absolute',
    left: 28,
    right: 28,
    color: 'rgba(255,255,255,0.92)',
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 0.1,
    textAlign: 'center',
    fontFamily: BrandFont.ui,
    textShadowColor: 'rgba(0,0,0,0.55)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  row: {
    width: '100%',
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
  copyStack: {
    marginTop: 8,
    height: 28,
    width: 88,
  },
  copyLayer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
  },
  copyOnTop: {
    zIndex: 1,
  },
  label: {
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

/**
 * Live swipe cue — same arrow circles as the photo tutorial.
 * Right drag = pass/close, left drag = like/match.
 */
export const SwipeArrowCue = ({ dragX }) => {
  const passOp = dragX.interpolate({
    inputRange: [22, 70],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const likeOp = dragX.interpolate({
    inputRange: [-70, -22],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });
  const passShift = dragX.interpolate({
    inputRange: [0, 90],
    outputRange: [0, 8],
    extrapolate: 'clamp',
  });
  const likeShift = dragX.interpolate({
    inputRange: [-90, 0],
    outputRange: [-8, 0],
    extrapolate: 'clamp',
  });

  return (
    <View pointerEvents="none" style={cue.root}>
      <Animated.View
        style={[
          styles.side,
          cue.left,
          { opacity: likeOp, transform: [{ translateX: likeShift }] },
        ]}
      >
        <View style={styles.glyph}>
          <Arrow dir="left" />
        </View>
        <AppText style={styles.label}>Match</AppText>
      </Animated.View>
      <Animated.View
        style={[
          styles.side,
          styles.sideRight,
          cue.right,
          { opacity: passOp, transform: [{ translateX: passShift }] },
        ]}
      >
        <View style={styles.glyph}>
          <Arrow dir="right" />
        </View>
        <AppText style={[styles.label, styles.labelRight]}>Close</AppText>
      </Animated.View>
    </View>
  );
};

const cue = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 5,
    elevation: 0,
    justifyContent: 'center',
    paddingBottom: 72,
  },
  left: {
    position: 'absolute',
    left: 22,
  },
  right: {
    position: 'absolute',
    right: 22,
  },
});

export default PhotoGestureHints;
