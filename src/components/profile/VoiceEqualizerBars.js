import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { ACCENT } from '../../theme/brand';

const BAR_COUNT = 15;
const MAX_H = 28;

/** Wave pattern similar to reference artwork (normalized 0–1). */
const PATTERN = [0.32, 0.42, 0.72, 0.5, 0.62, 0.48, 0.78, 0.52, 0.68, 1, 0.55, 0.7, 0.5, 0.65, 0.58];

const VoiceEqualizerBars = ({ active = false, color = ACCENT, width = 76, height = MAX_H }) => {
  const anims = useRef(PATTERN.map(() => new Animated.Value(0.4))).current;

  useEffect(() => {
    if (!active) {
      anims.forEach((anim, i) => {
        anim.stopAnimation();
        anim.setValue(PATTERN[i] * 0.45);
      });
      return undefined;
    }
    const loops = anims.map((anim, i) => {
      const peak = PATTERN[i];
      const up = 220 + (i % 5) * 35;
      const down = 260 + (i % 4) * 40;
      return Animated.loop(
        Animated.sequence([
          Animated.timing(anim, {
            toValue: peak,
            duration: up,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: false,
          }),
          Animated.timing(anim, {
            toValue: Math.max(0.25, peak * 0.35),
            duration: down,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: false,
          }),
        ]),
      );
    });
    loops.forEach((loop) => loop.start());
    return () => loops.forEach((loop) => loop.stop());
  }, [active, anims]);

  const barWidth = useMemo(() => Math.max(2.5, (width - (BAR_COUNT - 1) * 2) / BAR_COUNT), [width]);

  return (
    <View style={[styles.wrap, { width, height }]}>
      {anims.map((anim, index) => {
        const barHeight = anim.interpolate({
          inputRange: [0, 1],
          outputRange: [4, height],
        });
        return (
          <Animated.View
            key={`eq-${index}`}
            style={[
              styles.bar,
              {
                width: barWidth,
                height: barHeight,
                backgroundColor: color,
              },
            ]}
          />
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bar: {
    borderRadius: 99,
  },
});

export default VoiceEqualizerBars;