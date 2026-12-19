import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { ACCENT, ACCENT_BRIGHT } from '../../theme/brand';
import { shouldPlayBoostIntro } from './boostAnimationConfig';

const STREAKS = [
  { x: 0.18, delay: 40, drift: -18 },
  { x: 0.38, delay: 90, drift: 8 },
  { x: 0.58, delay: 20, drift: 14 },
  { x: 0.78, delay: 70, drift: -10 },
];

const SPARKS = [
  { x: 0.22, delay: 80, size: 5 },
  { x: 0.4, delay: 140, size: 7 },
  { x: 0.5, delay: 40, size: 6 },
  { x: 0.62, delay: 110, size: 5 },
  { x: 0.8, delay: 60, size: 8 },
];

/**
 * Premium boost: energy rises from the bottom-center of the Discover card
 * until it covers the full photo, then a lightning bolt pops and fades.
 * Overlay only — never blocks like / pass / swipe.
 */
const BoostThunderIntro = ({ profile, playKey, cardWidth = 320, cardHeight = 420 }) => {
  const waveH = useRef(new Animated.Value(0)).current;
  const waveOp = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0)).current;
  const glowScale = useRef(new Animated.Value(0.15)).current;
  const veil = useRef(new Animated.Value(0)).current;
  const boltOp = useRef(new Animated.Value(0)).current;
  const boltScale = useRef(new Animated.Value(0.18)).current;
  const boltY = useRef(new Animated.Value(0)).current;
  const flash = useRef(new Animated.Value(0)).current;

  const streakAnims = useRef(
    STREAKS.map(() => ({
      y: new Animated.Value(0),
      o: new Animated.Value(0),
    })),
  ).current;
  const sparkAnims = useRef(
    SPARKS.map(() => ({
      y: new Animated.Value(0),
      o: new Animated.Value(0),
    })),
  ).current;

  const token = String(playKey || profile?.userId || profile?.id || '');
  const play = Boolean(token) && shouldPlayBoostIntro(profile);
  const w = Math.max(1, Math.round(cardWidth));
  const h = Math.max(1, Math.round(cardHeight));
  const boltSize = Math.round(Math.min(w, h) * 0.42);

  const streakStyles = useMemo(
    () =>
      STREAKS.map((row) => ({
        left: Math.round(w * row.x),
        height: Math.round(h * 0.42),
      })),
    [h, w],
  );

  useEffect(() => {
    if (!play) {
      waveOp.setValue(0);
      boltOp.setValue(0);
      veil.setValue(0);
      return undefined;
    }

    waveH.setValue(Math.round(h * 0.08));
    waveOp.setValue(0);
    glow.setValue(0);
    glowScale.setValue(0.12);
    veil.setValue(0);
    boltOp.setValue(0);
    boltScale.setValue(0.18);
    boltY.setValue(0);
    flash.setValue(0);
    streakAnims.forEach((item) => {
      item.y.setValue(0);
      item.o.setValue(0);
    });
    sparkAnims.forEach((item) => {
      item.y.setValue(0);
      item.o.setValue(0);
    });

    const riseDistance = -Math.round(h * 0.78);
    const boltLift = -Math.round(h * 0.38);

    const streakRuns = streakAnims.map((item, i) =>
      Animated.sequence([
        Animated.delay(120 + STREAKS[i].delay),
        Animated.parallel([
          Animated.timing(item.o, {
            toValue: 0.9,
            duration: 120,
            useNativeDriver: true,
          }),
          Animated.timing(item.y, {
            toValue: riseDistance,
            duration: 720,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.delay(380),
            Animated.timing(item.o, {
              toValue: 0,
              duration: 280,
              useNativeDriver: true,
            }),
          ]),
        ]),
      ]),
    );

    const sparkRuns = sparkAnims.map((item, i) =>
      Animated.sequence([
        Animated.delay(160 + SPARKS[i].delay),
        Animated.parallel([
          Animated.timing(item.o, {
            toValue: 1,
            duration: 100,
            useNativeDriver: true,
          }),
          Animated.timing(item.y, {
            toValue: riseDistance * 0.85,
            duration: 780,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.delay(420),
            Animated.timing(item.o, {
              toValue: 0,
              duration: 260,
              useNativeDriver: true,
            }),
          ]),
        ]),
      ]),
    );

    const anim = Animated.parallel([
      Animated.sequence([
        Animated.parallel([
          Animated.timing(flash, {
            toValue: 1,
            duration: 150,
            easing: Easing.out(Easing.quad),
            useNativeDriver: false,
          }),
          Animated.timing(waveOp, {
            toValue: 0.78,
            duration: 150,
            useNativeDriver: false,
          }),
        ]),
        Animated.parallel([
          Animated.timing(waveH, {
            toValue: h,
            duration: 520,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: false,
          }),
          Animated.timing(glow, {
            toValue: 0.7,
            duration: 280,
            useNativeDriver: false,
          }),
          Animated.timing(glowScale, {
            toValue: 3.2,
            duration: 520,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: false,
          }),
          Animated.timing(flash, {
            toValue: 0.25,
            duration: 280,
            useNativeDriver: false,
          }),
        ]),
        Animated.timing(veil, {
          toValue: 0.32,
          duration: 160,
          useNativeDriver: false,
        }),
        Animated.parallel([
          Animated.timing(waveOp, {
            toValue: 0,
            duration: 360,
            easing: Easing.in(Easing.cubic),
            useNativeDriver: false,
          }),
          Animated.timing(glow, {
            toValue: 0,
            duration: 360,
            useNativeDriver: false,
          }),
          Animated.timing(veil, {
            toValue: 0,
            duration: 360,
            useNativeDriver: false,
          }),
          Animated.timing(flash, {
            toValue: 0,
            duration: 360,
            useNativeDriver: false,
          }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(140),
        Animated.parallel([
          Animated.timing(boltOp, {
            toValue: 1,
            duration: 140,
            useNativeDriver: false,
          }),
          Animated.spring(boltScale, {
            toValue: 2,
            friction: 4.6,
            tension: 86,
            useNativeDriver: false,
          }),
          Animated.timing(boltY, {
            toValue: boltLift,
            duration: 700,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: false,
          }),
        ]),
        Animated.timing(boltOp, {
          toValue: 0,
          duration: 340,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: false,
        }),
      ]),
      ...streakRuns,
      ...sparkRuns,
    ]);

    anim.start();
    return () => anim.stop();
  }, [
    boltOp,
    boltScale,
    boltY,
    flash,
    glow,
    glowScale,
    h,
    play,
    sparkAnims,
    streakAnims,
    token,
    veil,
    waveH,
    waveOp,
  ]);

  if (!play) return null;

  return (
    <View pointerEvents="none" collapsable={false} style={styles.overlay}>
      <Animated.View style={[styles.veil, { opacity: veil }]} />

      <Animated.View
        style={[
          styles.wave,
          {
            height: waveH,
            opacity: waveOp,
          },
        ]}
      />

      <Animated.View
        style={[
          styles.seedFlash,
          {
            opacity: flash,
            width: Math.round(w * 0.42),
            height: Math.round(w * 0.42),
            borderRadius: Math.round(w * 0.21),
            marginLeft: -Math.round(w * 0.21),
          },
        ]}
      />

      <Animated.View
        style={[
          styles.radial,
          {
            opacity: glow,
            width: Math.round(w * 0.7),
            height: Math.round(w * 0.7),
            borderRadius: Math.round(w * 0.35),
            marginLeft: -Math.round(w * 0.35),
            transform: [{ scale: glowScale }],
          },
        ]}
      />

      {streakAnims.map((item, i) => (
        <Animated.View
          key={`streak-${i}`}
          style={[
            styles.streak,
            {
              left: streakStyles[i].left,
              height: streakStyles[i].height,
              opacity: item.o,
              transform: [{ translateY: item.y }, { translateX: STREAKS[i].drift }],
            },
          ]}
        />
      ))}

      {sparkAnims.map((item, i) => (
        <Animated.View
          key={`spark-${i}`}
          style={[
            styles.spark,
            {
              left: Math.round(w * SPARKS[i].x),
              width: SPARKS[i].size,
              height: SPARKS[i].size,
              borderRadius: SPARKS[i].size / 2,
              opacity: item.o,
              transform: [{ translateY: item.y }],
            },
          ]}
        />
      ))}

      <Animated.View
        style={[
          styles.boltWrap,
          {
            opacity: boltOp,
            transform: [{ translateY: boltY }, { scale: boltScale }],
          },
        ]}
      >
        <Svg width={boltSize} height={boltSize} viewBox="0 0 24 24">
          <Path
            d="M13.2 1.6 4.4 13.2h5.4l-1.5 9.2 9.4-13.4h-5.6L13.2 1.6z"
            fill={ACCENT}
            stroke={ACCENT_BRIGHT}
            strokeWidth={1.2}
          />
        </Svg>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 20,
    elevation: 20,
    overflow: 'hidden',
  },
  veil: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: ACCENT,
  },
  wave: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: ACCENT,
  },
  seedFlash: {
    position: 'absolute',
    bottom: 10,
    left: '50%',
    backgroundColor: ACCENT_BRIGHT,
  },
  radial: {
    position: 'absolute',
    bottom: -20,
    left: '50%',
    backgroundColor: ACCENT,
  },
  streak: {
    position: 'absolute',
    bottom: 8,
    width: 3,
    borderRadius: 2,
    backgroundColor: ACCENT_BRIGHT,
  },
  spark: {
    position: 'absolute',
    bottom: 16,
    backgroundColor: ACCENT,
  },
  boltWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 24,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
});

export default BoostThunderIntro;
