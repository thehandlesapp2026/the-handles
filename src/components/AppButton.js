import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../theme';
import AppText from './AppText';

const AppButton = ({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
}) => {
  const { theme } = useTheme();
  const isDisabled = disabled || loading;

  const stylesByVariant = {
    primary: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
      textColor: theme.colors.textOnPrimary,
    },
    secondary: {
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.textPrimary,
      textColor: theme.colors.textPrimary,
    },
    soft: {
      backgroundColor: theme.colors.likeSoft,
      borderColor: theme.colors.likeSoft,
      textColor: theme.colors.textPrimary,
    },
    dark: {
      backgroundColor: theme.colors.navBar,
      borderColor: theme.colors.navBar,
      textColor: theme.colors.navIcon,
    },
  };

  const palette = stylesByVariant[variant] || stylesByVariant.primary;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: palette.backgroundColor,
          borderColor: palette.borderColor,
          borderRadius: 14,
          opacity: isDisabled ? 0.45 : pressed ? 0.9 : 1,
          paddingVertical: 16,
          paddingHorizontal: 18,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.textColor} />
      ) : (
        <AppText variant="button" color={palette.textColor} align="center">
          {title}
        </AppText>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
    width: '100%',
  },
});

export default AppButton;
