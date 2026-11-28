import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import SPLASH_MARK_XML from '../assets/branding/splashMarkXml';
import SPLASH_MARK_TEAL_XML from '../assets/branding/splashMarkTealXml';

const TEAL = '#00ABBB';
const { width: SCREEN_W } = Dimensions.get('window');

/**
 * Figma splash (~3.05s reference):
 * 1) White field + teal mark (~1.05s)
 * 2) Hard cut to teal field + white mark (~1.10s)
 * 3) Exactly 2 simultaneous soft flashes on both logo rings (peaks ~1.7s & ~2.9s)
 * 4) Hold, then onFinished
 */
const HandlesSplashMark = ({
  size = Math.min(168, SCREEN_W * 0.42),
  onPhaseChange,
  onFinished,
}) => {
  const markOpacity = useRef(new Animated.Value(0)).current;
  const flash = useRef(new Animated.Value(0)).current;
  const [inverted, setInverted] = React.useState(false);
  const finishedRef = useRef(false);

  useEffect(() => {
    Animated.timing(markOpacity, {
      toValue: 1,
      duration: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    onPhaseChange?.('white');

    const invertTimer = setTimeout(() => {
      setInverted(true);
      onPhaseChange?.('teal');
    }, 1100);

    // Soft radial flashes from both logo nodes, synced — Figma prototype style.
    const oneFlash = Animated.sequence([
      Animated.timing(flash, {
        toValue: 1,
        duration: 480,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(flash, {
        toValue: 0,
        duration: 320,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
    ]);

    const flashSeq = Animated.sequence([
      Animated.delay(1320), // first peak ~1.70s
      oneFlash,
      Animated.delay(380), // second peak ~2.90s
      oneFlash,
      Animated.delay(180),
    ]);

    flashSeq.start(({ finished }) => {
      if (finished && !finishedRef.current) {
        finishedRef.current = true;
        onFinished?.();
      }
    });

    return () => {
      clearTimeout(invertTimer);
      flash.stopAnimation();
    };
  }, [flash, markOpacity, onFinished, onPhaseChange]);

  // Ring centers on the Handles mark (left node upper, right node lower).
  const nodes = [
    { x: size * 0.33, y: size * 0.2 },
    { x: size * 0.69, y: size * 0.79 },
  ];

  return (
    <View style={[styles.wrap, { width: size, height: size * 1.07 }]}>
      {inverted
        ? nodes.map((origin, index) => (
            <Animated.View
              key={`flash-${index}`}
              pointerEvents="none"
              style={[
                styles.ripple,
                {
                  left: origin.x,
                  top: origin.y,
                  opacity: flash.interpolate({
                    inputRange: [0, 0.12, 0.45, 1],
                    outputRange: [0, 0.5, 0.22, 0],
                  }),
                  transform: [
                    { translateX: -22 },
                    { translateY: -22 },
                    {
                      scale: flash.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.35, 7.2],
                      }),
                    },
                  ],
                },
              ]}
            />
          ))
        : null}

      <Animated.View style={{ opacity: markOpacity, zIndex: 3 }}>
        <SvgXml
          xml={inverted ? SPLASH_MARK_XML : SPLASH_MARK_TEAL_XML}
          width={size}
          height={size * 1.07}
        />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  ripple: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.42)',
  },
});

export { TEAL as SPLASH_TEAL };
export default HandlesSplashMark;
