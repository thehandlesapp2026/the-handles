import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../../theme';

const CircleControl = ({
  children,
  onPress,
  size = 48,
  background,
  style,
  elevated = true,
}) => {
  const { theme } = useTheme();
  const shadow = theme.shadows.md;

  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [
        styles.base,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: background || theme.colors.surface,
          opacity: pressed ? 0.88 : 1,
          shadowColor: elevated ? shadow.shadowColor : 'transparent',
          shadowOffset: shadow.shadowOffset,
          shadowOpacity: elevated ? 0.12 : 0,
          shadowRadius: 10,
          elevation: elevated ? 4 : 0,
        },
        style,
      ]}
    >
      {children}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default CircleControl;
