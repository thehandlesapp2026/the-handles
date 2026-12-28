import React from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { IconClose, IconHeart } from '../icons/SvgIcon';

const HEART_RED = '#FF2D55';

/**
 * Discover like/pass transitions only — does not own API or deck state.
 * Like: heart starts on the Like FAB and grows toward the card centre.
 * Pass: X in a light circle on the photo, with a turn, then the next profile.
 */
const DiscoverLikePassFx = ({
  likeOn,
  likeOrigin,
  likeTx,
  likeTy,
  likeScale,
  likeOpacity,
  passOn,
  passOrigin,
  passMarkScale,
  passMarkOpacity,
  passRotate,
}) => (
  <>
    <View pointerEvents="none" style={styles.layer}>
      <Animated.View
        style={[
          styles.heartWrap,
          {
            left: likeOrigin.x,
            top: likeOrigin.y,
            opacity: likeOpacity,
            transform: [{ translateX: likeTx }, { translateY: likeTy }, { scale: likeScale }],
          },
        ]}
      >
        <View style={styles.heartGlow}>
          <IconHeart color={HEART_RED} size={168} filled />
        </View>
      </Animated.View>
    </View>
    <View pointerEvents={passOn ? 'auto' : 'none'} style={styles.layer}>
      <Animated.View
        style={[
          styles.passMark,
          {
            left: passOrigin.x,
            top: passOrigin.y,
            opacity: passMarkOpacity,
            transform: [
              { scale: passMarkScale },
              {
                rotate: passRotate.interpolate({
                  inputRange: [0, 1, 1.35],
                  outputRange: ['-180deg', '0deg', '55deg'],
                }),
              },
            ],
          },
        ]}
      >
        <View style={styles.passCircle}>
          <IconClose color="#3A3A3A" size={52} />
        </View>
      </Animated.View>
    </View>
  </>
);

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 80,
    elevation: 80,
  },
  heartWrap: {
    position: 'absolute',
    width: 176,
    height: 176,
    marginLeft: -88,
    marginTop: -88,
    alignItems: 'center',
    justifyContent: 'center',
  },
  passMark: {
    position: 'absolute',
    width: 120,
    height: 120,
    marginLeft: -60,
    marginTop: -60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  passCircle: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  heartGlow: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: HEART_RED,
    shadowOpacity: 0.45,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 4 },
    elevation: 10,
  },
});

export default DiscoverLikePassFx;
