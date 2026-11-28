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
import { WELCOME_BRAND } from '../../theme/brandLayout';

const TEAL = '#00ABBB';
const INK = '#1C1C1C';

const WelcomeScreen = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const fromSplash = Boolean(route?.params?.fromSplash);
  const brand = useRef(new Animated.Value(fromSplash ? 1 : 0)).current;
  const content = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let alive = true;
    (async () => {
      const next = await resolveSessionRoute();
      if (!alive || !next) return;
      if (next.name === 'MainTabs' || next.soft) {
        navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
      }
    })();
    return () => {
      alive = false;
    };
  }, [navigation]);

  useEffect(() => {
    // From splash the header is already docked — keep it still (no slide / hide).
    const brandAnim = fromSplash
      ? Animated.timing(brand, {
          toValue: 1,
          duration: 1,
          useNativeDriver: true,
        })
      : Animated.timing(brand, {
          toValue: 1,
          duration: 720,
          easing: Easing.bezier(0.22, 0.61, 0.16, 1),
          useNativeDriver: true,
        });

    Animated.sequence([
      brandAnim,
      Animated.timing(content, {
        toValue: 1,
        duration: fromSplash ? 520 : 640,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [brand, content, fromSplash]);

  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: insets.top + WELCOME_BRAND.rootPad,
          paddingBottom: insets.bottom + 18,
        },
      ]}
    >
      <StatusBar barStyle="dark-content" backgroundColor="#F5F5F5" />
      <View pointerEvents="none" style={styles.blobTop}>
        <SvgXml xml={BLOB_5} width={360} height={250} />
      </View>
      <View pointerEvents="none" style={styles.blobBottom}>
        <SvgXml xml={BLOB_6} width={300} height={220} />
      </View>

      {/* Same slot as splash dock — continues from splash without jumping. */}
      <Animated.View
        style={[
          styles.brand,
          {
            opacity: brand,
            transform: [
              {
                translateY: brand.interpolate({
                  inputRange: [0, 1],
                  outputRange: fromSplash ? [0, 0] : [16, 0],
                }),
              },
            ],
          },
        ]}
      >
        <HandlesLockup size="hero" />
      </Animated.View>

      <Animated.View
        style={[
          styles.mid,
          {
            opacity: content,
            transform: [
              {
                translateY: content.interpolate({
                  inputRange: [0, 1],
                  outputRange: [18, 0],
                }),
              },
            ],
          },
        ]}
      >
        <Text style={styles.quote}>
          {'“ Not just a match.\nA connection worth remembering. ”'}
        </Text>
      </Animated.View>

      <Animated.View
        style={[
          styles.actions,
          {
            opacity: content,
            transform: [
              {
                translateY: content.interpolate({
                  inputRange: [0, 1],
                  outputRange: [28, 0],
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
    backgroundColor: '#F5F5F5',
    paddingHorizontal: 37,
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
  brand: {
    alignItems: 'center',
    paddingTop: WELCOME_BRAND.brandPad,
  },
  mid: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 12,
  },
  quote: {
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
