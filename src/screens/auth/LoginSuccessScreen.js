import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StatusBar, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import AppText from '../../components/AppText';
import { ACCENT, CANVAS, INK, INK_MUTED } from '../../theme/brand';

/**
 * Dedicated post-login success screen (separate from Login).
 * Then routes into MainTabs / remaining onboarding.
 */
const LoginSuccessScreen = ({ navigation, route }) => {
  const result = route?.params?.result || null;
  const email = route?.params?.email || '';
  const ring = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const routed = useRef(false);

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fade, {
          toValue: 1,
          duration: 280,
          useNativeDriver: true,
        }),
        Animated.timing(ring, {
          toValue: 1,
          duration: 720,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(pop, {
          toValue: 1,
          friction: 5,
          tension: 95,
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(1500),
      Animated.timing(fade, {
        toValue: 0,
        duration: 260,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (!finished || routed.current) return;
      routed.current = true;

      const parent = navigation.getParent();
      const hasEmail = Boolean(String(result?.user?.email || '').trim());
      if (hasEmail && !result?.user?.emailVerified) {
        navigation.replace('SignupWizard', { verifyOnly: true, draft: { email } });
        return;
      }
      if (!result?.user?.faceVerified && !result?.user?.faceSkipped) {
        navigation.replace('SignupWizard', {
          verifyOnly: true,
          draft: { email },
          faceOnly: true,
        });
        return;
      }
      if (!result?.user?.onboardingComplete) {
        navigation.replace('SignupWizard', {
          draft: { email, name: result?.user?.profile?.name || '' },
        });
        return;
      }

      const resetMain = {
        index: 0,
        routes: [
          {
            name: 'MainTabs',
            state: {
              index: 0,
              routes: [
                {
                  name: 'Discover',
                  state: {
                    index: 0,
                    routes: [{ name: 'DiscoverHome', params: { fromSplash: true } }],
                  },
                },
              ],
            },
          },
        ],
      };

      if (parent) {
        parent.reset(resetMain);
      } else {
        navigation.reset(resetMain);
      }
    });
  }, [email, fade, navigation, pop, result, ring]);

  return (
    <Animated.View style={[styles.root, { opacity: fade }]}>
      <StatusBar barStyle="dark-content" backgroundColor={CANVAS} />
      <View style={styles.orbWrap}>
        <Animated.View
          style={[
            styles.ring,
            {
              opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] }),
              transform: [
                {
                  scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.65, 1.6] }),
                },
              ],
            },
          ]}
        />
        <Animated.View style={[styles.check, { transform: [{ scale: pop }] }]}>
          <Svg width={44} height={44} viewBox="0 0 24 24">
            <Circle cx="12" cy="12" r="11" fill="transparent" />
            <Path
              d="M6.8 12.2l3.4 3.4 7-7.1"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </Animated.View>
      </View>
      <AppText align="center" style={styles.title}>
        Welcome back
      </AppText>
      <AppText align="center" color={INK_MUTED} style={styles.message}>
        Signed in successfully. Opening Handles…
      </AppText>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: CANVAS,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  orbWrap: {
    width: 140,
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
  },
  ring: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 3,
    borderColor: ACCENT,
  },
  check: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: INK, fontSize: 28, fontWeight: '700', marginBottom: 10 },
  message: { fontSize: 15, lineHeight: 22, maxWidth: 320 },
});

export default LoginSuccessScreen;
