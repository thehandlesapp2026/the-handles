import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { IconHeart } from './icons/SvgIcon';

const HEART_RED = '#FF2D55';

const HEARTS = [
  { size: 26, x: -32, delay: 0, drift: -14, duration: 900 },
  { size: 38, x: 6, delay: 50, drift: 8, duration: 1000 },
  { size: 20, x: 34, delay: 100, drift: 22, duration: 840 },
  { size: 30, x: -8, delay: 150, drift: -6, duration: 960 },
  { size: 16, x: 46, delay: 190, drift: 28, duration: 800 },
  { size: 24, x: -42, delay: 80, drift: -24, duration: 920 },
  { size: 18, x: 24, delay: 130, drift: 12, duration: 860 },
];

/**
 * Rising hearts clipped to the parent (photo card). No full-screen / Modal overlay.
 * @param {boolean} continuous — loop hearts indefinitely (e.g. mutual match on Likes)
 * @param {boolean} riseFromBottom — spawn from bottom edge and float upward
 */
const FloatingHearts = ({
  active,
  onDone,
  continuous = false,
  riseFromBottom = false,
}) => {
  const anims = useMemo(
    () =>
      HEARTS.map(() => ({
        t: new Animated.Value(0),
      })),
    [],
  );
  const doneRef = useRef(false);
  const loopsRef = useRef([]);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    loopsRef.current.forEach((l) => l.stop());
    loopsRef.current = [];

    if (!active) {
      anims.forEach((row) => {
        row.t.stopAnimation();
        row.t.setValue(0);
      });
      doneRef.current = false;
      return undefined;
    }

    doneRef.current = false;

    if (continuous) {
      HEARTS.forEach((cfg, i) => {
        const loop = Animated.loop(
          Animated.sequence([
            Animated.delay(cfg.delay),
            Animated.timing(anims[i].t, {
              toValue: 1,
              duration: cfg.duration,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.timing(anims[i].t, {
              toValue: 0,
              duration: 0,
              useNativeDriver: true,
            }),
          ]),
        );
        loop.start();
        loopsRef.current.push(loop);
      });
      return () => {
        loopsRef.current.forEach((l) => l.stop());
        loopsRef.current = [];
      };
    }

    const runners = HEARTS.map((cfg, i) =>
      Animated.sequence([
        Animated.delay(cfg.delay),
        Animated.timing(anims[i].t, {
          toValue: 1,
          duration: cfg.duration,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    );

    Animated.parallel(runners).start(({ finished }) => {
      if (finished && !doneRef.current) {
        doneRef.current = true;
        onDoneRef.current?.();
      }
    });

    return undefined;
  }, [active, anims, continuous]);

  if (!active) return null;

  const translateYRange = riseFromBottom ? [0, -160] : [36, -110];

  return (
    <View
      pointerEvents="none"
      style={[styles.host, riseFromBottom && styles.hostBottom]}
    >
      {HEARTS.map((cfg, i) => {
        const t = anims[i].t;
        return (
          <Animated.View
            key={`fh-${i}`}
            style={[
              styles.heart,
              riseFromBottom && styles.heartBottom,
              {
                marginLeft: cfg.x,
                opacity: t.interpolate({
                  inputRange: [0, 0.12, 0.65, 1],
                  outputRange: [0, 0.95, 0.5, 0],
                }),
                transform: [
                  {
                    translateY: t.interpolate({
                      inputRange: [0, 1],
                      outputRange: translateYRange,
                    }),
                  },
                  {
                    translateX: t.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, cfg.drift],
                    }),
                  },
                  {
                    scale: t.interpolate({
                      inputRange: [0, 0.28, 1],
                      outputRange: [0.4, 1.08, 0.78],
                    }),
                  },
                  {
                    rotate: t.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['-10deg', `${cfg.drift > 0 ? 12 : -14}deg`],
                    }),
                  },
                ],
              },
            ]}
          >
            <IconHeart color={HEART_RED} size={cfg.size} filled />
          </Animated.View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  host: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    zIndex: 40,
    elevation: 20,
  },
  hostBottom: {
    justifyContent: 'flex-end',
    paddingBottom: 12,
  },
  heart: {
    position: 'absolute',
  },
  heartBottom: {
    bottom: 12,
  },
});

export default FloatingHearts;