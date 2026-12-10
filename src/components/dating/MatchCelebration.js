import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import AppText from '../AppText';
import FloatingHearts from '../FloatingHearts';
import { IconHeart } from '../icons/SvgIcon';
import { ACCENT, CANVAS, INK, INK_MUTED } from '../../theme/brand';
import { BrandFont } from '../../theme/fonts';

const HEART_RED = '#FF2D55';

/**
 * Full-screen mutual match moment — heart pop, floating hearts, short copy.
 */
const MatchCelebration = ({
  visible,
  personName = '',
  onKeepBrowsing,
  onOpenMatches,
}) => {
  const ring = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const [hearts, setHearts] = useState(false);

  useEffect(() => {
    if (!visible) {
      setHearts(false);
      return undefined;
    }
    ring.setValue(0);
    pop.setValue(0);
    fade.setValue(0);
    setHearts(true);

    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 280,
        useNativeDriver: true,
      }),
      Animated.timing(ring, {
        toValue: 1,
        duration: 820,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(pop, {
        toValue: 1,
        friction: 5,
        tension: 90,
        useNativeDriver: true,
      }),
    ]).start();

    return undefined;
  }, [visible, fade, pop, ring]);

  const close = () => {
    Animated.timing(fade, {
      toValue: 0,
      duration: 220,
      useNativeDriver: true,
    }).start(() => {
      setHearts(false);
      onKeepBrowsing?.();
    });
  };

  const name = String(personName || 'them').trim() || 'them';

  return (
    <Modal
      visible={Boolean(visible)}
      transparent
      animationType="fade"
      statusBarTranslucent
      presentationStyle="overFullScreen"
      onRequestClose={close}
    >
      <Animated.View style={[styles.root, { opacity: fade }]}>
        <StatusBar barStyle="dark-content" backgroundColor={CANVAS} />
        <FloatingHearts active={hearts} />

        <View style={styles.orbWrap}>
          <Animated.View
            style={[
              styles.ring,
              {
                opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }),
                transform: [
                  {
                    scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.75] }),
                  },
                ],
              },
            ]}
          />
          <Animated.View style={[styles.heartOrb, { transform: [{ scale: pop }] }]}>
            <IconHeart color="#FFFFFF" size={40} filled />
          </Animated.View>
        </View>

        <AppText align="center" style={styles.title}>
          It's a match!
        </AppText>
        <AppText align="center" color={INK_MUTED} style={styles.message}>
          You and {name} liked each other. Say hello in Matches.
        </AppText>

        <Pressable
          style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.9 }]}
          onPress={() => {
            setHearts(false);
            onOpenMatches?.();
          }}
        >
          <AppText align="center" style={styles.primaryBtnText}>
            Open Matches
          </AppText>
        </Pressable>

        <Pressable onPress={close} style={styles.secondaryBtn} hitSlop={8}>
          <AppText align="center" style={styles.secondaryBtnText}>
            Keep browsing
          </AppText>
        </Pressable>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: CANVAS,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  orbWrap: {
    width: 150,
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  ring: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 3,
    borderColor: HEART_RED,
  },
  heartOrb: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: HEART_RED,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: HEART_RED,
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  title: {
    color: INK,
    fontSize: 30,
    lineHeight: 38,
    fontWeight: '700',
    fontFamily: BrandFont.uiBold,
    marginBottom: 10,
  },
  message: {
    fontSize: 16,
    lineHeight: 24,
    maxWidth: 320,
    marginBottom: 28,
  },
  primaryBtn: {
    width: '100%',
    maxWidth: 340,
    height: 56,
    borderRadius: 28,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  primaryBtnText: {
    color: CANVAS,
    fontSize: 17,
    fontWeight: '700',
    fontFamily: BrandFont.ui,
  },
  secondaryBtn: { paddingVertical: 10 },
  secondaryBtnText: {
    color: ACCENT,
    fontSize: 16,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
  },
});

export default MatchCelebration;