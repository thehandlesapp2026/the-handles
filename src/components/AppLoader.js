import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useTheme } from '../theme';

const AppLoader = ({ fullScreen = false }) => {
  const { theme } = useTheme();

  return (
    <View
      style={{
        flex: fullScreen ? 1 : undefined,
        alignItems: 'center',
        justifyContent: 'center',
        padding: theme.spacing.semantic.lg,
        backgroundColor: fullScreen ? theme.colors.background : 'transparent',
      }}
    >
      <ActivityIndicator size="large" color={theme.colors.primary} />
    </View>
  );
};

export default AppLoader;
