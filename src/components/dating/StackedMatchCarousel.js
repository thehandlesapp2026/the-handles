import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  PanResponder,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import CircleControl from './CircleControl';
import { IconHeart } from '../icons/SvgIcon';
import { ACCENT, INK } from '../../theme/brand';

const { width: SCREEN_W } = Dimensions.get('window');
const SWIPE_THRESHOLD = 88;

/**
 * Stacked match/photo carousel — tilted front card over a peeking back card.
 */
const StackedMatchCarousel = ({
  frontUri,
  backUri,
  width,
  height,
  canLike = true,
  liked = false,
  liking = false,
  onLike,
  onPress,
  onSwipeNext,
  onSwipePrev,
  showHeart = true,
  blurred = false,
}) => {
  const pan = useRef(new Animated.ValueXY()).current;
  // Latest callbacks in refs so the responder is created once and survives re-renders mid-gesture.
  const swipeNextRef = useRef(onSwipeNext);
  const swipePrevRef = useRef(onSwipePrev);
  swipeNextRef.current = onSwipeNext;
  swipePrevRef.current = onSwipePrev;

  useEffect(() => {
    pan.setValue({ x: 0, y: 0 });
  }, [frontUri, pan]);

  const finishSwipe = useCallback(
    (dir) => {
      Animated.timing(pan, {
        toValue: { x: dir * (SCREEN_W + 48), y: dir * 8 },
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start(() => {
        pan.setValue({ x: 0, y: 0 });
        if (dir > 0) swipeNextRef.current?.();
        else swipePrevRef.current?.();
      });
    },
    [pan],
  );

  const responder = useMemo(() => {
    const springBack = () =>
      Animated.spring(pan, {
        toValue: { x: 0, y: 0 },
        friction: 6,
        useNativeDriver: false,
      }).start();
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
      onMoveShouldSetPanResponderCapture: (_, g) =>
        Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      // The parent ScrollView must not steal a horizontal swipe halfway through.
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], {
        useNativeDriver: false,
      }),
      onPanResponderRelease: (_, g) => {
        if (g.dx > SWIPE_THRESHOLD || g.vx > 0.5) {
          finishSwipe(1);
          return;
        }
        if (g.dx < -SWIPE_THRESHOLD || g.vx < -0.5) {
          finishSwipe(-1);
          return;
        }
        springBack();
      },
      onPanResponderTerminate: springBack,
    });
  }, [finishSwipe, pan]);

  const rotate = pan.x.interpolate({
    inputRange: [-220, 0, 220],
    outputRange: ['-12deg', '5deg', '12deg'],
    extrapolate: 'clamp',
  });

  const rotateInverse = pan.x.interpolate({
    inputRange: [-220, 0, 220],
    outputRange: ['12deg', '-5deg', '-12deg'],
    extrapolate: 'clamp',
  });

  return (
    <View style={[styles.wrap, { width, height: height + 28 }]}>
      <View
        style={[
          styles.backCard,
          {
            width: width * 0.94,
            height: height * 0.94,
          },
        ]}
      >
        {backUri ? (
          <Image
            source={{ uri: backUri }}
            style={styles.photo}
            resizeMode="cover"
            fadeDuration={0}
            blurRadius={blurred ? 28 : 0}
          />
        ) : (
          <View style={[styles.photo, styles.backFill]} />
        )}
          <View style={styles.backTint} />
          {blurred ? <View style={styles.blurFrost} /> : null}
      </View>

      <Animated.View
        style={[
          styles.frontCard,
          {
            width,
            height,
            transform: [{ translateX: pan.x }, { translateY: pan.y }, { rotate }],
          },
        ]}
        {...responder.panHandlers}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onPress}>
          {frontUri ? (
            <Image
              source={{ uri: frontUri }}
              style={styles.photo}
              resizeMode="cover"
              fadeDuration={0}
              blurRadius={blurred ? 32 : 0}
            />
          ) : (
            <View style={[styles.photo, styles.empty]}>
              <View style={styles.emptyDot} />
            </View>
          )}
          {blurred ? <View style={styles.blurFrost} pointerEvents="none" /> : null}
        </Pressable>

        {liking ? <View style={styles.likeFlash} pointerEvents="none" /> : null}
      </Animated.View>

      {showHeart && canLike ? (
        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.likeOverlay,
            { width, height },
            {
              transform: [
                { translateX: pan.x },
                { translateY: pan.y },
                { rotate },
              ],
            },
          ]}
        >
          <Animated.View
            pointerEvents="box-none"
            style={[
              styles.likeBtnWrap,
              { transform: [{ rotate: rotateInverse }] },
            ]}
          >
            <CircleControl
              onPress={onLike}
              size={52}
              background="#FFFFFF"
            >
              <IconHeart
                size={24}
                color={liked ? '#FF2D55' : INK}
                filled={liked}
              />
            </CircleControl>
          </Animated.View>
        </Animated.View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  backCard: {
    position: 'absolute',
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: ACCENT,
    transform: [{ rotate: '-9deg' }, { translateY: 14 }],
  },
  backFill: { backgroundColor: ACCENT },
  backTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,171,187,0.45)',
  },
  frontCard: {
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#E8E8E8',
    elevation: 12,
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
  },
  photo: { width: '100%', height: '100%' },
  blurFrost: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#D9D9D9',
  },
  emptyDot: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(30,33,45,0.12)',
  },
  likeOverlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  likeBtnWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 14,
    alignItems: 'center',
  },
  likeFlash: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,45,85,0.12)',
  },
});

export default StackedMatchCarousel;
