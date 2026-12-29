import React from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { IconClose, IconHeart } from '../icons/SvgIcon';

const HEART_RED = '#FF2D55';

/**
 * Discover like/pass transitions only — does not own API or deck state.
 *
 * Like — Heart Pulse Explosion (clipped to the photo card):
 * 1. Small heart appears at the bottom-centre of the card.
 * 2. It moves quickly to the centre.
 * 3. Two pulses, each larger than the last.
 * 4. Pink glow fills the photo only (never outside the card).
 * 5. Heart + glow fade into the next profile.
 */
const DiscoverLikePassFx = ({
  likeOn,
  likeBox,
  likeOrigin,
  likeTx,
  likeTy,
  likeScale,
  likeOpacity,
  likeGlow,
  passOn,
  passOrigin,
  passMarkScale,
  passMarkOpacity,
  passRotate,
}) => (
  <>
    <View pointerEvents="none" style={styles.layer}>
      <View
        style={[
          styles.likeClip,
          {
            left: likeBox.x,
            top: likeBox.y,
            width: likeBox.w,
            height: likeBox.h,
            opacity: likeBox.w > 0 ? 1 : 0,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.likeWash,
            {
              opacity: likeGlow,
            },
          ]}
        />
        <Animated.View
          style={[
            styles.heartWrap,
            {
              left: likeOrigin.x,
              top: likeOrigin.y,
              opacity: likeOpacity,
              transform: [
                { translateX: likeTx },
                { translateY: likeTy },
                { scale: likeScale },
              ],
            },
          ]}
        >
          <View style={styles.heartGlow}>
            <IconHeart color={HEART_RED} size={200} filled />
          </View>
        </Animated.View>
      </View>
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
  likeClip: {
    position: 'absolute',
    overflow: 'hidden',
    borderRadius: 20,
  },
  likeWash: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: HEART_RED,
  },
  heartWrap: {
    position: 'absolute',
    width: 220,
    height: 220,
    marginLeft: -110,
    marginTop: -110,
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
    shadowOpacity: 0.5,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 0,
  },
});

export default DiscoverLikePassFx;
