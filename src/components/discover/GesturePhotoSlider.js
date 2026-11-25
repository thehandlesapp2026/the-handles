import React, { useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Image,
  PanResponder,
  StyleSheet,
  View,
} from 'react-native';
import AppText from '../AppText';
import { ACCENT, CANVAS, MUTED } from '../../theme/brand';

const { width: SCREEN_W } = Dimensions.get('window');

/**
 * Hand-driven photo slider — drag/fling between photos with spring settle.
 */
const GesturePhotoSlider = ({
  photos = [],
  height = 460,
  name,
  meta,
  onIndexChange,
}) => {
  const count = Math.max(photos.length, 1);
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  const x = useRef(new Animated.Value(0)).current;
  const dragX = useRef(0);

  const goTo = (next, velocity = 0) => {
    const clamped = Math.max(0, Math.min(count - 1, next));
    indexRef.current = clamped;
    setIndex(clamped);
    onIndexChange?.(clamped);
    Animated.spring(x, {
      toValue: -clamped * SCREEN_W,
      velocity,
      tension: 68,
      friction: 11,
      useNativeDriver: true,
    }).start();
  };

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderGrant: () => {
          x.stopAnimation((value) => {
            dragX.current = value;
          });
        },
        onPanResponderMove: (_, g) => {
          const next = dragX.current + g.dx;
          const min = -(count - 1) * SCREEN_W;
          // Soft rubber-band at edges
          if (next > 0) {
            x.setValue(next * 0.35);
          } else if (next < min) {
            x.setValue(min + (next - min) * 0.35);
          } else {
            x.setValue(next);
          }
        },
        onPanResponderRelease: (_, g) => {
          const current = indexRef.current;
          const projected = -dragX.current - g.dx - g.vx * 120;
          const raw = projected / SCREEN_W;
          let next = current;
          if (g.dx < -48 || g.vx < -0.65) next = current + 1;
          else if (g.dx > 48 || g.vx > 0.65) next = current - 1;
          else next = Math.round(raw);
          goTo(next, g.vx);
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [count],
  );

  return (
    <View style={[styles.stage, { height }]}>
      <Animated.View
        style={[
          styles.track,
          {
            width: SCREEN_W * count,
            transform: [{ translateX: x }],
          },
        ]}
        {...pan.panHandlers}
      >
        {(photos.length ? photos : [null]).map((uri, i) => {
          const inputRange = [
            -(i + 1) * SCREEN_W,
            -i * SCREEN_W,
            -(i - 1) * SCREEN_W,
          ];
          const scale = x.interpolate({
            inputRange,
            outputRange: [0.94, 1, 0.94],
            extrapolate: 'clamp',
          });
          const opacity = x.interpolate({
            inputRange,
            outputRange: [0.55, 1, 0.55],
            extrapolate: 'clamp',
          });
          return (
            <Animated.View
              key={`photo-${i}`}
              style={[styles.slide, { opacity, transform: [{ scale }] }]}
            >
              {uri ? (
                <Image source={{ uri }} style={styles.image} resizeMode="cover" />
              ) : (
                <View style={[styles.image, styles.placeholder]} />
              )}
            </Animated.View>
          );
        })}
      </Animated.View>

      <View style={styles.dots}>
        {photos.map((_, i) => (
          <View key={`dot-${i}`} style={[styles.dot, i === index && styles.dotActive]} />
        ))}
      </View>

      {(name || meta) && (
        <View style={styles.caption}>
          {name ? (
            <AppText variant="heading" color={CANVAS}>
              {name}
            </AppText>
          ) : null}
          {meta ? <AppText color={MUTED}>{meta}</AppText> : null}
          <AppText color="rgba(249,254,255,0.55)" style={styles.hint}>
            Swipe photos
          </AppText>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  stage: {
    width: SCREEN_W,
    overflow: 'hidden',
    backgroundColor: '#1E212D',
    borderRadius: 28,
  },
  track: {
    flexDirection: 'row',
    height: '100%',
  },
  slide: {
    width: SCREEN_W,
    height: '100%',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    backgroundColor: '#2A2E3C',
  },
  dots: {
    position: 'absolute',
    top: 14,
    left: 16,
    right: 16,
    flexDirection: 'row',
    gap: 5,
  },
  dot: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(249,254,255,0.28)',
  },
  dotActive: {
    backgroundColor: ACCENT,
  },
  caption: {
    position: 'absolute',
    left: 18,
    right: 18,
    bottom: 18,
  },
  hint: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: '600',
  },
});

export default GesturePhotoSlider;
