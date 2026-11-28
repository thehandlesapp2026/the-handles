import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { IconHeart } from './icons/SvgIcon';

const HEART_RED = '#FF2D55';

const HEARTS = [
  { size: 28, x: -36, delay: 0, drift: -18, duration: 980 },
  { size: 42, x: 8, delay: 60, drift: 10, duration: 1100 },
  { size: 22, x: 40, delay: 120, drift: 28, duration: 900 },
  { size: 34, x: -10, delay: 180, drift: -8, duration: 1050 },
  { size: 18, x: 52, delay: 220, drift: 36, duration: 860 },
];

/**
 * Rising semi-transparent hearts (Figma like animation).
 */
const FloatingHearts = ({ active, onDone }) => {
  const anims = useMemo(
    () =>
      HEARTS.map(() => ({
        t: new Animated.Value(0),
      })),
    [],
  );
  const doneRef = useRef(false);

  useEffect(() => {
    if (!active) {
      anims.forEach((row) => row.t.setValue(0));
      doneRef.current = false;
      return undefined;
    }

    doneRef.current = false;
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
        onDone?.();
      }
    });

    return undefined;
  }, [active, anims, onDone]);

  if (!active) return null;

  return (
    <View pointerEvents="none" style={styles.host}>
      {HEARTS.map((cfg, i) => {
        const t = anims[i].t;
        return (
          <Animated.View
            key={`fh-${i}`}
            style={[
              styles.heart,
              {
                left: '50%',
                marginLeft: cfg.x,
                opacity: t.interpolate({
                  inputRange: [0, 0.15, 0.7, 1],
                  outputRange: [0, 0.9, 0.55, 0],
                }),
                transform: [
                  {
                    translateY: t.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, -210],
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
                      inputRange: [0, 0.3, 1],
                      outputRange: [0.4, 1.05, 0.85],
                    }),
                  },
                  {
                    rotate: t.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['-12deg', `${cfg.drift > 0 ? 14 : -16}deg`],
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
    justifyContent: 'flex-end',
    paddingBottom: 120,
  },
  heart: {
    position: 'absolute',
    bottom: 90,
  },
});

export default FloatingHearts;
