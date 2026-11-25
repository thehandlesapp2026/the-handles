import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../theme';
import AppText from './AppText';

const AppBadge = ({ label, tone = 'primary' }) => {
  const { theme } = useTheme();
  const backgroundColor =
    tone === 'secondary' ? theme.colors.secondary : theme.colors.primary;

  return (
    <View
      style={{
        alignSelf: 'flex-start',
        backgroundColor,
        borderRadius: theme.radius.semantic.badge,
        paddingHorizontal: 10,
        paddingVertical: 4,
      }}
    >
      <AppText variant="caption" color={theme.colors.textOnPrimary}>
        {label}
      </AppText>
    </View>
  );
};

export default AppBadge;
