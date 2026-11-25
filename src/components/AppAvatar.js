import React from 'react';
import { Image, View } from 'react-native';
import { useTheme } from '../theme';
import AppText from './AppText';

const AppAvatar = ({ uri, name = '?', size = 48 }) => {
  const { theme } = useTheme();

  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={{
          width: size,
          height: size,
          borderRadius: theme.radius.semantic.avatar,
          backgroundColor: theme.colors.surfaceMuted,
        }}
      />
    );
  }

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: theme.radius.semantic.avatar,
        backgroundColor: theme.colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <AppText color={theme.colors.textOnPrimary}>{String(name).slice(0, 1).toUpperCase()}</AppText>
    </View>
  );
};

export default AppAvatar;
