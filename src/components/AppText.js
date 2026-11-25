import React from 'react';
import { Platform, Text } from 'react-native';
import { useTheme } from '../theme';

const resolveFamily = (family, typography) => {
  if (family === 'serif') {
    return Platform.OS === 'ios'
      ? typography.fontFamilies.serif
      : typography.fontFamilies.serifAndroid;
  }
  return undefined;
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

  return (
    <Text
      style={[
        {
          color: color || theme.colors.textPrimary,
          fontSize: size,
          fontWeight: weight,
          lineHeight: Math.round(size * lineHeightMultiplier),
          textAlign: align,
          fontFamily: resolveFamily(role.family, theme.typography),
          letterSpacing: isCaps ? theme.typography.letterSpacing.caps : 0,
          textTransform: isCaps ? 'uppercase' : 'none',
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
};

export default AppText;
