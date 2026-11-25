import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';
import CircleIconButton from './CircleIconButton';
import { IconHeart } from './icons';

const PhotoCard = ({ uri, height = 420, onLike, children }) => {
  const { theme } = useTheme();

  return (
    <View style={[styles.wrap, { height, marginBottom: 16 }]}>
      {uri ? (
        <Image source={{ uri }} style={styles.image} resizeMode="cover" />
      ) : (
        <View style={[styles.image, { backgroundColor: theme.colors.primary }]} />
      )}
      {children}
      {onLike ? (
        <CircleIconButton onPress={onLike} size={48} style={styles.like}>
          <IconHeart size={22} />
        </CircleIconButton>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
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

export default PhotoCard;
