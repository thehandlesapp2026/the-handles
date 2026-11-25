import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';

const CircleIconButton = ({
  children,
  onPress,
  size = 48,
  style,
  elevated = true,
}) => {
  const { theme } = useTheme();
  const shadow = theme.shadows.md;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: theme.colors.surface,
          opacity: pressed ? 0.88 : 1,
          shadowColor: elevated ? shadow.shadowColor : 'transparent',
          shadowOffset: shadow.shadowOffset,
          shadowOpacity: elevated ? shadow.shadowOpacity : 0,
          shadowRadius: shadow.shadowRadius,
          elevation: elevated ? shadow.elevation : 0,
        },
        style,
      ]}
    >
      <View style={styles.inner}>{children}</View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  inner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default CircleIconButton;
