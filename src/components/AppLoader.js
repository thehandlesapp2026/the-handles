import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import SPLASH_MARK_XML from '../assets/branding/splashMarkXml';
import SPLASH_MARK_TEAL_XML from '../assets/branding/splashMarkTealXml';
import { ACCENT, CANVAS } from '../theme/brand';

const SIZES = {
  small: 28,
  medium: 72,
  large: 110,
};

/** Opening splash + in-app page loaders share this mark width. */
export const LOADING_MARK_SIZE = SIZES.large;
export const LOADING_MARK_ASPECT = 196.06 / 183.24;

/**
 * App-wide loader — same blinking Handles mark used while the app opens.
 * Soft dual-node pulses loop until the parent unmounts / hides it.
 *
 * @param {'light'|'teal'|'inverted'} variant
 *   light     — teal mark on transparent/white (default in-app)
 *   teal      — white mark on teal field (splash loading look)
 *   inverted  — white mark, no field fill (buttons on teal)
 */
const AppLoader = ({
  fullScreen = false,
  size = 'medium',
  variant = 'light',
  style,
}) => {
  const pulse = useRef(new Animated.Value(0)).current;
  const markW = typeof size === 'number' ? size : SIZES[size] || SIZES.medium;
  const markH = markW * 1.07;
  const ring = Math.max(14, markW * 0.28);
  const onTeal = variant === 'teal' || variant === 'inverted';
  const fillField = variant === 'teal' || (fullScreen && variant === 'teal');
  const xml = onTeal ? SPLASH_MARK_XML : SPLASH_MARK_TEAL_XML;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 900,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 120,
          useNativeDriver: true,
        }),
        Animated.delay(140),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      pulse.stopAnimation();
    };
  }, [pulse]);

  const nodes = [
    { x: markW * 0.33, y: markH * 0.2 },
    { x: markW * 0.69, y: markH * 0.79 },
  ];

  return (
    <View
      style={[
        styles.wrap,
        fullScreen && styles.fullScreen,
        fillField && { backgroundColor: ACCENT },
        fullScreen && variant === 'light' && { backgroundColor: CANVAS },
        style,
      ]}
    >
      <View style={[styles.markBox, { width: markW, height: markH }]}>
        {nodes.map((origin, index) => (
          <Animated.View
            key={`pulse-${index}`}
            pointerEvents="none"
            style={[
              styles.ring,
              {
                width: ring,
                height: ring,
                borderRadius: ring / 2,
                left: origin.x - ring / 2,
                top: origin.y - ring / 2,
                backgroundColor: onTeal
                  ? 'rgba(255,255,255,0.42)'
                  : 'rgba(0,171,187,0.35)',
                opacity: pulse.interpolate({
                  inputRange: [0, 0.2, 0.65, 1],
                  outputRange: [0, 0.5, 0.18, 0],
                }),
                transform: [
                  {
                    scale: pulse.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.4, 7.2],
                    }),
                  },
                ],
              },
            ]}
          />
        ))}
        <SvgXml xml={xml} width={markW} height={markH} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  fullScreen: {
    flex: 1,
  },
  markBox: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  ring: {
    position: 'absolute',
    zIndex: 0,
  },
});

export default AppLoader;
