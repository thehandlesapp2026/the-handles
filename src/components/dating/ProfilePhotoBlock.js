import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme';
import CircleControl from './CircleControl';
import FloatingHearts from '../FloatingHearts';
import { IconHeart } from '../icons/SvgIcon';
import { ACCENT } from '../../theme/brand';

const ProfilePhotoBlock = ({
  uri,
  height = 460,
  onLike,
  onPress,
  onDoubleLike,
  liked = false,
  heartsActive = false,
  onHeartsDone,
  indexLabel = '',
}) => {
  const { theme } = useTheme();
  const [loading, setLoading] = useState(Boolean(uri));
  const [failed, setFailed] = useState(false);
  const lastTap = useRef(0);

  useEffect(() => {
    setFailed(false);
    setLoading(Boolean(uri));
  }, [uri]);

  const handlePress = () => {
    const now = Date.now();
    if (onDoubleLike && now - lastTap.current < 280) {
      lastTap.current = 0;
      onDoubleLike();
      return;
    }
    lastTap.current = now;
    if (onDoubleLike && onPress) {
      setTimeout(() => {
        if (lastTap.current === now) onPress();
      }, 280);
      return;
    }
    onPress?.();
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={!onPress && !onDoubleLike}
      style={[
        styles.wrap,
        {
          height,
          borderRadius: theme.radius.semantic.media,
          backgroundColor: theme.colors.surfaceMuted,
        },
      ]}
    >
      {!failed && uri ? (
        <Image
          source={{ uri }}
          style={styles.image}
          resizeMode="cover"
          fadeDuration={0}
          onLoadEnd={() => setLoading(false)}
          onError={() => {
            setLoading(false);
            setFailed(true);
          }}
        />
      ) : (
        <View style={styles.fallback} />
      )}

      {loading && !failed ? (
        <View style={styles.loader}>
          <ActivityIndicator color={ACCENT} />
        </View>
      ) : null}

      {indexLabel ? (
        <View style={styles.indexPill}>
          <View style={styles.indexDot} />
        </View>
      ) : null}

      <FloatingHearts
        active={heartsActive}
        onDone={onHeartsDone}
        riseFromBottom
      />

      {onLike ? (
        <CircleControl
          onPress={onLike}
          size={48}
          style={styles.like}
          background={liked || heartsActive ? ACCENT : undefined}
        >
          <IconHeart
            size={22}
            color={liked || heartsActive ? '#FFFFFF' : theme.colors.textPrimary}
            filled={liked || heartsActive}
          />
        </CircleControl>
      ) : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    overflow: 'hidden',
    marginBottom: 16,
  },
  like: {
    position: 'absolute',
    right: 14,
    bottom: 14,
    zIndex: 4,
    elevation: 8,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  fallback: {
    flex: 1,
    backgroundColor: '#E6E8EA',
  },
  loader: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indexPill: {
    position: 'absolute',
    top: 14,
    left: 14,
  },
  indexDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
});

export default ProfilePhotoBlock;
