import React, { useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppText from '../../components/AppText';
import { EmptyEmailArt } from '../../components/EmptyStateArt';
import { IconBack } from '../../components/icons/SvgIcon';
import { fetchMe } from '../../services/authService';
import { consumeEmailJustVerified } from '../../navigation/navigationRef';
import { BrandFont } from '../../theme/fonts';
import { ACCENT, CANVAS, INK, INK_MUTED } from '../../theme/brand';

/**
 * Full-screen email verify prompt — replaces Discover modal popup.
 */
const VerifyRequiredScreen = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const email = route?.params?.email;

  // Returning from the verify flow lands back here — close once the email is confirmed.
  useFocusEffect(
    useCallback(() => {
      if (consumeEmailJustVerified()) {
        if (navigation.canGoBack()) navigation.goBack();
        return undefined;
      }
      let alive = true;
      fetchMe()
        .then((data) => {
          if (alive && data?.user?.emailVerified && navigation.canGoBack()) {
            navigation.goBack();
          }
        })
        .catch(() => {});
      return () => {
        alive = false;
      };
    }, [navigation]),
  );

  const onContinue = () => {
    (navigation.getParent() || navigation).navigate('Auth', {
      screen: 'SignupWizard',
      params: { verifyOnly: true, draft: { email } },
    });
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12} style={styles.back}>
          <IconBack color={INK} />
        </Pressable>
      </View>

      <View style={styles.body}>
        <EmptyEmailArt size={260} />
        <AppText align="center" style={styles.title}>
          Verify your email
        </AppText>
        <AppText align="center" style={styles.message}>
          Confirm your email to like profiles and unlock Matches — it keeps Handles real.
        </AppText>
        <Pressable
          onPress={onContinue}
          style={({ pressed }) => [styles.cta, pressed && { opacity: 0.88 }]}
        >
          <AppText style={styles.ctaText}>Verify email</AppText>
        </Pressable>
        <Pressable onPress={() => navigation.goBack()} style={styles.dismiss}>
          <AppText style={styles.dismissText}>Not now</AppText>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: CANVAS,
    paddingHorizontal: 24,
  },
  header: {
    height: 44,
    justifyContent: 'center',
  },
  back: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 48,
  },
  title: {
    marginTop: 20,
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '600',
    color: INK,
    fontFamily: BrandFont.uiBold,
  },
  message: {
    marginTop: 10,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400',
    color: INK_MUTED,
    fontFamily: BrandFont.uiRegular,
    maxWidth: 300,
  },
  cta: {
    marginTop: 28,
    minHeight: 52,
    minWidth: 220,
    paddingHorizontal: 28,
    borderRadius: 999,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
  },
  dismiss: {
    marginTop: 14,
    paddingVertical: 10,
  },
  dismissText: {
    color: '#8A8A8A',
    fontSize: 14,
    fontWeight: '400',
    fontFamily: BrandFont.uiRegular,
  },
});

export default VerifyRequiredScreen;
