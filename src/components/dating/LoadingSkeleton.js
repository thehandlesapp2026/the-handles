import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme';

const Bone = ({ height, style }) => {
  const { theme } = useTheme();
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        {
          height,
          borderRadius: 14,
          backgroundColor: theme.colors.surfaceMuted,
          opacity,
        },
        style,
      ]}
    />
  );
};

const LoadingSkeleton = () => (
  <View style={styles.wrap}>
    <Bone height={28} style={{ width: 140, marginBottom: 16 }} />
    <Bone height={420} style={{ marginBottom: 16 }} />
    <Bone height={140} style={{ marginBottom: 16 }} />
    <Bone height={180} />
  </View>
);

const styles = StyleSheet.create({
  wrap: { padding: 16 },
});

export default LoadingSkeleton;
