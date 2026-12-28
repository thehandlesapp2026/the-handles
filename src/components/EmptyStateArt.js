import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Modal, Pressable, StyleSheet, View } from 'react-native';
import AppText from './AppText';
import InkScaffold from './layout/InkScaffold';
import { BrandFont } from '../theme/fonts';
import { ACCENT, INK, INK_MUTED } from '../theme/brand';
import { getAssetUri } from '../services/assetCatalog';

const TEAL = ACCENT;

const ART_KEYS = {
  likes: 'png:empty.empty-likes',
  chat: 'png:empty.empty-chat',
  email: 'png:empty.empty-email',
};

const ART_FALLBACK = {
  likes: require('../assets/empty/empty-likes.png'),
  chat: require('../assets/empty/empty-chat.png'),
  email: require('../assets/empty/empty-email.png'),
};

const artSource = (kind) => {
  const uri = getAssetUri(ART_KEYS[kind]);
  return uri ? { uri } : ART_FALLBACK[kind];
};

/** Soft floating pulse for empty-state art. */
const useFloat = () => {
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(y, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(y, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [y]);
  return {
    transform: [
      {
        translateY: y.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -8],
        }),
      },
    ],
  };
};

const EmptyIllustration = ({ source, size = 168 }) => {
  const float = useFloat();
  return (
    <Animated.View style={[{ width: size, height: size }, float]}>
      <Image source={source} style={{ width: size, height: size }} resizeMode="contain" />
    </Animated.View>
  );
};

/** Hearts illustration — empty likes. */
export const EmptyLikesArt = ({ size = 220 }) => (
  <EmptyIllustration source={artSource('likes')} size={size} />
);

/** Newsletter illustration — verify email. */
export const EmptyEmailArt = ({ size = 220 }) => (
  <EmptyIllustration source={artSource('email')} size={size} />
);

/** Chatting illustration — empty matches inbox. */
export const EmptyChatArt = ({ size = 220 }) => (
  <EmptyIllustration source={artSource('chat')} size={size} />
);

/**
 * Shared empty state. Use plain to skip the teal card background.
 */
export const EmptyStateCard = ({
  kind = 'likes', // likes | email | chat
  title,
  message,
  ctaLabel,
  onCta,
  secondaryLabel,
  onSecondary,
  plain = false,
}) => {
  const Art =
    kind === 'email' ? EmptyEmailArt : kind === 'chat' ? EmptyChatArt : EmptyLikesArt;
  return (
    <View style={[styles.wrap, plain && styles.wrapPlain]}>
      <Art size={plain ? 240 : 210} />
      {title ? (
        <AppText align="center" style={styles.title}>
          {title}
        </AppText>
      ) : null}
      {message ? (
        <AppText align="center" style={styles.message}>
          {message}
        </AppText>
      ) : null}
      {ctaLabel && onCta ? (
        <Pressable
          onPress={onCta}
          style={({ pressed }) => [styles.ctaBtn, pressed && { opacity: 0.85 }]}
        >
          <AppText style={styles.cta}>{ctaLabel}</AppText>
        </Pressable>
      ) : null}
      {secondaryLabel && onSecondary ? (
        <Pressable
          onPress={onSecondary}
          style={({ pressed }) => [styles.secondaryBtn, pressed && { opacity: 0.75 }]}
        >
          <AppText style={styles.secondary}>{secondaryLabel}</AppText>
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  gateBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wrap: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
    marginTop: 12,
    borderRadius: 24,
    backgroundColor: '#F4FBFC',
    borderWidth: 1,
    borderColor: 'rgba(0,171,187,0.18)',
  },
  wrapPlain: {
    backgroundColor: 'transparent',
    borderWidth: 0,
    borderRadius: 0,
    paddingHorizontal: 8,
    marginTop: 8,
  },
  title: {
    marginTop: 12,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '600',
    color: INK,
    fontFamily: BrandFont.uiBold,
  },
  message: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400',
    color: INK_MUTED,
    fontFamily: BrandFont.uiRegular,
    maxWidth: 280,
  },
  ctaBtn: {
    marginTop: 18,
    minHeight: 46,
    paddingHorizontal: 22,
    borderRadius: 999,
    backgroundColor: TEAL,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cta: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
    fontFamily: BrandFont.ui,
  },
  secondaryBtn: {
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  secondary: {
    fontSize: 14,
    fontWeight: '600',
    color: TEAL,
    fontFamily: BrandFont.ui,
  },
});

/** Full-screen Premium upsell (icon, copy, Buy plan). */
export const PremiumUpgradeGate = ({
  visible,
  onClose,
  onBuyPlan,
  title = 'Upgrade to Premium',
  message = 'Greeting notes are a Premium feature. Buy a plan to send this hello.',
  ctaLabel = 'Buy plan',
}) => (
  <Modal
    visible={Boolean(visible)}
    animationType="fade"
    transparent={false}
    onRequestClose={onClose}
  >
    <InkScaffold title="" onBack={onClose} animate={false}>
      <View style={styles.gateBody}>
        <EmptyStateCard
          kind="likes"
          plain
          title={title}
          message={message}
          ctaLabel={ctaLabel}
          onCta={onBuyPlan}
          secondaryLabel="Not now"
          onSecondary={onClose}
        />
      </View>
    </InkScaffold>
  </Modal>
);

export default EmptyStateCard;
