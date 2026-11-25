import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme';
import CircleControl from './CircleControl';
import { IconHeart } from '../icons/SvgIcon';

const ProfilePhotoBlock = ({ uri, height = 460, onLike }) => {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.wrap,
        {
          height,
          borderRadius: theme.radius.semantic.media,
          backgroundColor: theme.colors.surfaceMuted,
        },
      ]}
    >
      <Image source={{ uri }} style={styles.image} resizeMode="cover" />
      {onLike ? (
        <CircleControl onPress={onLike} size={48} style={styles.like}>
          <IconHeart size={22} color={theme.colors.textPrimary} />
        </CircleControl>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    overflow: 'hidden',
    marginBottom: 16,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  like: {
    position: 'absolute',
    right: 14,
    bottom: 14,
  },
});

export default ProfilePhotoBlock;
