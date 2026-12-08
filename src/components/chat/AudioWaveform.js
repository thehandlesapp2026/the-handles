import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ACCENT } from '../../theme/brand';

const BARS = 28;

const seededHeights = (seed = 'wave') => {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) h = (h * 31 + seed.charCodeAt(i)) % 997;
  return Array.from({ length: BARS }, (_, i) => {
    const n = ((h + i * 17) % 100) / 100;
    return 0.28 + n * 0.72;
  });
};

/**
 * Compact Hinge-style waveform. Tap/drag position via onSeek(ratio 0..1).
 */
const AudioWaveform = ({
  progress = 0,
  seed = 'wave',
  color = ACCENT,
  trackColor = 'rgba(0,0,0,0.12)',
  height = 28,
  width = 140,
  onSeek,
  metering = null,
}) => {
  const heights = useMemo(() => seededHeights(String(seed)), [seed]);
  const live = Number.isFinite(Number(metering));

  return (
    <Pressable
      style={[styles.wrap, { width, height }]}
      onPress={(event) => {
        if (!onSeek) return;
        const x = event.nativeEvent.locationX;
        onSeek(Math.min(1, Math.max(0, x / width)));
      }}
    >
      {heights.map((ratio, index) => {
        const filled = index / BARS <= progress;
        const meterBoost = live
          ? Math.min(1, Math.max(0.35, (Number(metering) + 50) / 50))
          : 1;
        const barH = Math.max(4, height * ratio * (live ? meterBoost : 1));
        return (
          <View
            key={`bar-${index}`}
            style={[
              styles.bar,
              {
                height: barH,
                backgroundColor: filled || live ? color : trackColor,
              },
            ]}
          />
        );
      })}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bar: {
    width: 3,
    borderRadius: 2,
  },
});

export default AudioWaveform;
