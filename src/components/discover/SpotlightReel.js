import React, { useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Image,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import AppText from '../AppText';
import { CANVAS, INK, MUTED } from '../../theme/brand';

const { width: SCREEN_W } = Dimensions.get('window');
const CARD_W = SCREEN_W * 0.72;
const SPACING = 18;

/**
 * Spotlight reel — horizontal snap carousel with depth scale.
 * Intentionally not a Hinge-style fanned stack.
 */
const SpotlightReel = ({ profiles = [], onOpen, onLike, onPass }) => {
  const scrollX = useRef(new Animated.Value(0)).current;
  const [index, setIndex] = useState(0);

  return (
    <View style={styles.wrap}>
      <Animated.FlatList
        data={profiles}
        keyExtractor={(item) => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={CARD_W + SPACING}
        decelerationRate="fast"
        contentContainerStyle={{
          paddingHorizontal: (SCREEN_W - CARD_W) / 2,
        }}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: true },
        )}
        onMomentumScrollEnd={(e) => {
          const next = Math.round(
            e.nativeEvent.contentOffset.x / (CARD_W + SPACING),
          );
          setIndex(next);
        }}
        renderItem={({ item, index: i }) => {
          const inputRange = [
            (i - 1) * (CARD_W + SPACING),
            i * (CARD_W + SPACING),
            (i + 1) * (CARD_W + SPACING),
          ];
          const scale = scrollX.interpolate({
            inputRange,
            outputRange: [0.88, 1, 0.88],
            extrapolate: 'clamp',
          });
          const opacity = scrollX.interpolate({
            inputRange,
            outputRange: [0.45, 1, 0.45],
            extrapolate: 'clamp',
          });
          return (
            <Animated.View
              style={[
                styles.slide,
                {
                  width: CARD_W,
                  marginRight: SPACING,
                  opacity,
                  transform: [{ scale }],
                },
              ]}
            >
              <Pressable onPress={() => onOpen?.(item, i)}>
                <Image source={{ uri: item.photos?.[0] }} style={styles.photo} />
                <View style={styles.caption}>
                  <AppText variant="heading" color={CANVAS}>
                    {item.name}
                  </AppText>
                  <AppText color={MUTED} numberOfLines={2} style={styles.line}>
                    {item.prompts?.[0]?.answer || item.basics?.[0] || 'Say hello'}
                  </AppText>
                </View>
              </Pressable>
            </Animated.View>
          );
        }}
      />

      <View style={styles.controls}>
        <Pressable style={styles.ghostBtn} onPress={() => onPass?.(profiles[index])}>
          <AppText color={CANVAS}>Pass</AppText>
        </Pressable>
        <Pressable
          style={styles.solidBtn}
          onPress={() => onLike?.(profiles[index])}
        >
          <AppText color={INK}>Like</AppText>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { marginTop: 8 },
  slide: {
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: '#2A2E3C',
  },
  photo: {
    width: '100%',
    height: CARD_W * 1.25,
  },
  caption: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 18,
    backgroundColor: 'rgba(30,33,45,0.72)',
  },
  line: { marginTop: 6, lineHeight: 20 },
  controls: {
    marginTop: 22,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
  },
  ghostBtn: {
    minWidth: 110,
    minHeight: 48,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(249,254,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  solidBtn: {
    minWidth: 110,
    minHeight: 48,
    borderRadius: 999,
    backgroundColor: CANVAS,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default SpotlightReel;
