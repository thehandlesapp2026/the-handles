import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import AppText from '../../components/AppText';
import HandlesLockup from '../../components/onboarding/HandlesLockup';
import { BLOB_5, BLOB_6 } from '../../assets/figma/svgs';
import { resolveSessionRoute } from '../../services/authService';

const TEAL = '#00ABBB';
const INK = '#1C1C1C';

const WelcomeScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const hero = useRef(new Animated.Value(0)).current;
  const panel = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let alive = true;
    // If a session already exists (stale Welcome from old bundle), jump Home.
    (async () => {
      const route = await resolveSessionRoute();
      if (!alive || !route) return;
      if (route.name === 'MainTabs' || route.soft) {
        navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
      }
    })();
    return () => {
      alive = false;
    };
  }, [navigation]);

  useEffect(() => {
    Animated.stagger(120, [
      Animated.timing(hero, {
        toValue: 1,
        duration: 680,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(panel, {
        toValue: 1,
        duration: 620,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [hero, panel]);

  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + 18,
        },
      ]}
    >
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View pointerEvents="none" style={styles.blobTop}>
        <SvgXml xml={BLOB_5} width={360} height={250} />
      </View>
      <View pointerEvents="none" style={styles.blobBottom}>
        <SvgXml xml={BLOB_6} width={300} height={220} />
      </View>

      <Animated.View
        style={[
          styles.hero,
          {
            opacity: hero,
            transform: [
              {
                translateY: hero.interpolate({
                  inputRange: [0, 1],
                  outputRange: [24, 0],
                }),
              },
            ],
          },
        ]}
      >
        <HandlesLockup size="hero" />
        <Text style={styles.quote}>
          {'“ Not just a match.\nA connection worth remembering. ”'}
        </Text>
      </Animated.View>

      <Animated.View
        style={[
          styles.actions,
          {
            opacity: panel,
            transform: [
              {
                translateY: panel.interpolate({
                  inputRange: [0, 1],
                  outputRange: [40, 0],
                }),
              },
            ],
          },
        ]}
      >
        <Pressable
          onPress={() =>
            navigation.navigate('Auth', {
              screen: 'SignupWizard',
              params: { draft: {} },
            })
          }
          style={({ pressed }) => [styles.primaryBtn, { opacity: pressed ? 0.88 : 1 }]}
        >
          <AppText align="center" style={styles.primaryLabel}>
            Create Account
          </AppText>
        </Pressable>
        <Pressable
          onPress={() => navigation.navigate('Auth', { screen: 'Login' })}
          style={({ pressed }) => [styles.secondaryBtn, { opacity: pressed ? 0.75 : 1 }]}
        >
          <AppText align="center" style={styles.secondaryLabel}>
            Sign in
          </AppText>
        </Pressable>
        <Text style={styles.legal}>
          {'18+ only. by continuing, you agree to our '}
          <Text style={styles.legalLink}>Terms</Text>
          {' and '}
          <Text style={styles.legalLink}>Privacy Policy</Text>
          {'.'}
        </Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 37,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  blobTop: {
    position: 'absolute',
    top: -40,
    left: -70,
  },
  blobBottom: {
    position: 'absolute',
    bottom: -40,
    left: -180,
  },
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 24,
  },
  quote: {
    marginTop: 18,
    textAlign: 'center',
    color: '#5F5F5F',
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -1.2,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  actions: {
    gap: 13,
    paddingBottom: 8,
  },
  primaryBtn: {
    height: 59,
    borderRadius: 55,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryLabel: {
    color: '#FFFFFF',
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '600',
  },
  secondaryBtn: {
    height: 59,
    borderRadius: 55,
    borderWidth: 2,
    borderColor: '#C7C7C7',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  secondaryLabel: {
    color: INK,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '600',
  },
  legal: {
    marginTop: 10,
    textAlign: 'center',
    color: 'rgba(0,0,0,0.4)',
    fontSize: 12,
    lineHeight: 16,
  },
  legalLink: {
    color: TEAL,
  },
});

export default WelcomeScreen;
