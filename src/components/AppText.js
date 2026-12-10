import React from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import { useTheme } from '../theme';
import { BrandFont } from '../theme/fonts';

const resolveFamily = (family, typography, weight) => {
  if (family === 'serif') {
    return Platform.OS === 'ios'
      ? typography.fontFamilies.serif
      : typography.fontFamilies.serifAndroid;
  }
  // Keep the whole app on Handles UI type (Gabarito), not system default.
  const numeric = Number(String(weight || '').replace(/\D/g, '')) || 400;
  if (numeric >= 600) return BrandFont.ui;
  return BrandFont.uiRegular;
};

const AppText = ({
  children,
  variant = 'body',
  color,
  align = 'left',
  style,
  ...rest
}) => {
  const { theme } = useTheme();
  const role = theme.typography.roles[variant] || theme.typography.roles.body;
  const size = theme.typography.sizes[role.size];
  const weight = theme.typography.fontWeights[role.weight];
  const lineHeightMultiplier = theme.typography.lineHeights[role.lineHeight];
  const isCaps = variant === 'label';
  const flat = StyleSheet.flatten(style) || {};
  const fontSize = typeof flat.fontSize === 'number' ? flat.fontSize : size;
  const requested =
    typeof flat.lineHeight === 'number'
      ? flat.lineHeight
      : Math.ceil(fontSize * (lineHeightMultiplier || 1.45));
  // Gabarito clips descenders (g, y, p) when lineHeight is shorter than the glyphs.
  const lineHeight = requested < fontSize ? Math.ceil(fontSize * 1.4) : requested;

  return (
    <Text
      style={[
        {
          color: color || theme.colors.textPrimary,
          fontSize: size,
          fontWeight: weight,
          textAlign: align,
          fontFamily: resolveFamily(role.family, theme.typography, weight),
          letterSpacing: isCaps ? theme.typography.letterSpacing.caps : 0,
          textTransform: isCaps ? 'uppercase' : 'none',
        },
        style,
        { fontSize, lineHeight },
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
};

export default AppText;
