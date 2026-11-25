import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../theme';

const AppCard = ({ children, style }) => {
  const { theme } = useTheme();
  const shadow = theme.shadows.md;

  return (
    <View
      style={[
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderWidth: 1,
          borderRadius: theme.radius.semantic.card,
          padding: theme.spacing.layout.cardPadding,
          shadowColor: shadow.shadowColor,
          shadowOffset: shadow.shadowOffset,
          shadowOpacity: shadow.shadowOpacity,
          shadowRadius: shadow.shadowRadius,
          elevation: shadow.elevation,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
};

export default AppCard;
