import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StatusBar, StyleSheet, View } from 'react-native';
import { ACCENT, CANVAS, INK } from '../theme/brand';
import AppText from '../components/AppText';
import { resolveSessionRoute } from '../services/authService';
import { getAccessToken } from '../services/apiClient';

const logo = require('../assets/branding/logo.png');

const SplashScreen = ({ navigation }) => {
  const logoScale = useRef(new Animated.Value(0.55)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoY = useRef(new Animated.Value(36)).current;
  const ring = useRef(new Animated.Value(0)).current;
  const word = useRef(new Animated.Value(0)).current;
  const wordY = useRef(new Animated.Value(18)).current;
  const exit = useRef(new Animated.Value(0)).current;
  const routed = useRef(false);

  useEffect(() => {
    let cancelled = false;
    // Start session resolve immediately (don't wait for animation).
    const sessionPromise = resolveSessionRoute();

    const goNext = async () => {
      if (routed.current || cancelled) return;
      routed.current = true;

      const token = await getAccessToken();
      if (!token) {
        navigation.replace('Welcome');
        return;
      }

      const route = await sessionPromise;
      if (cancelled) return;

      if (!route) {
        navigation.replace('Welcome');
        return;
      }

      // Soft recovery: token exists but /me failed (offline). Still open Home;
      // MainTabs will re-check and bounce if the session is truly invalid.
      if (route.soft || route.name === 'MainTabs') {
        navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
        return;
      }

      navigation.reset({
        index: 0,
        routes: [{ name: route.name, state: route.state }],
      });
    };

    Animated.sequence([
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 6,
          tension: 80,
          useNativeDriver: true,
        }),
        Animated.timing(logoY, {
          toValue: 0,
          duration: 620,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(ring, {
          toValue: 1,
          duration: 900,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(word, {
          toValue: 1,
          duration: 360,
          useNativeDriver: true,
        }),
        Animated.timing(wordY, {
          toValue: 0,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(280),
      Animated.timing(exit, {
        toValue: 1,
        duration: 280,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) goNext();
    });

    return () => {
      cancelled = true;
    };
  }, [exit, logoOpacity, logoScale, logoY, navigation, ring, word, wordY]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={CANVAS} />
      <Animated.View
        style={[
          styles.ring,
          {
            opacity: ring.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 0.18],
            }),
            transform: [
              {
                scale: ring.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.55, 1.35],
                }),
              },
            ],
          },
        ]}
      />
      <Animated.View
        style={{
          opacity: Animated.multiply(
            logoOpacity,
            exit.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
          ),
          transform: [
            {
              translateY: Animated.add(
                logoY,
                exit.interpolate({ inputRange: [0, 1], outputRange: [0, -28] }),
              ),
            },
            { scale: logoScale },
          ],
          alignItems: 'center',
        }}
      >
        <Image source={logo} style={styles.logo} resizeMode="contain" />
        <Animated.View
          style={{
            opacity: word,
            transform: [{ translateY: wordY }],
            marginTop: 18,
          }}
        >
          <AppText color={INK} style={styles.brand}>
            Handles
          </AppText>
        </Animated.View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: CANVAS,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 18,
    borderColor: ACCENT,
  },
  logo: {
    width: 112,
    height: 112,
  },
  brand: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.8,
  },
});

export default SplashScreen;
