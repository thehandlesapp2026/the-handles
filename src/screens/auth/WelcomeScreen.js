import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import GoogleContinueButton from '../../components/auth/GoogleContinueButton';
import HandlesLockup from '../../components/onboarding/HandlesLockup';
import { LOADING_MARK_ASPECT, LOADING_MARK_SIZE } from '../../components/AppLoader';
import { BLOB_5, BLOB_6, HANDLES_H } from '../../assets/figma/svgs';
import { resolveSessionRoute } from '../../services/authService';
import { openLegalDocument } from '../../navigation/navigationRef';
import { BrandFont } from '../../theme/fonts';

const TEAL = '#00ABBB';
const INK = '#1C1C1C';
const LIGHT = '#FFFFFF';
const FIGMA_W = 430;
const FIGMA_H = 932;
const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

const lerp = (a, b, t) => a + (b - a) * t;

/**
 * After splash loading: Figma Handles animation frames 1→4 (no slow dock).
 * Frame1: large H center
 * Frame2: large H rises
 * Frame3: H shrinks + andles joins + quote/CTAs
 * Frame4: final button styling / quote settle
 */
const WelcomeScreen = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const fromSplash = Boolean(route?.params?.fromSplash);
  const sx = SCREEN_W / FIGMA_W;
  const sy = SCREEN_H / FIGMA_H;

  const frames = useMemo(() => {
    const cx = SCREEN_W / 2;
    // Final lockup scale vs. the Figma frame (client asked for a smaller Handles).
    const k = 0.72;
    const markW = 80.315 * sx * k;
    const markH = 85.94 * sx * k;
    const markLeft = cx - 134.1 * sx * k;
    const markTop = SCREEN_H / 2 - markH / 2 - 170.03 * sy;
    const wordLeft = cx - 59.1 * sx * k;
    const wordSize = 64.0625 * sx * k;
    const wordTop = 267.06 * sy + ((86 * sx) / 2) * (1 - k);
    const openW = LOADING_MARK_SIZE;
    const openH = LOADING_MARK_SIZE * LOADING_MARK_ASPECT;
    return {
      // Frame 1 — H centered at loader size
      1: {
        markW: openW,
        markH: openH,
        markLeft: cx - openW / 2,
        markTop: SCREEN_H / 2 - openH / 2,
        wordLeft: cx - 96 * sx - 322 * sx,
        wordTop: 267.06 * sy,
        wordSize: 64.0625 * sx,
        wordOpacity: 0,
        blobs: 0,
        content: 0,
        btnY1: 631 * sy,
        btnY2: 723 * sy,
        quoteTop: SCREEN_H / 2 - 37.5 * sy - 19.5 * sy,
      },
      // Frame 2 — loader-size H rises
      2: {
        markW: openW,
        markH: openH,
        markLeft: cx - openW / 2,
        markTop: SCREEN_H / 2 - openH / 2 - 170.03 * sy,
        wordLeft: cx - 96 * sx - 322 * sx,
        wordTop: 267.06 * sy,
        wordSize: 64.0625 * sx,
        wordOpacity: 0,
        blobs: 1,
        content: 0,
        btnY1: 631 * sy,
        btnY2: 723 * sy,
        quoteTop: SCREEN_H / 2 - 37.5 * sy - 19.5 * sy,
      },
      // Frame 3 — wordmark joined + content
      3: {
        markW,
        markH,
        markLeft,
        markTop,
        wordLeft,
        wordTop,
        wordSize,
        wordOpacity: 1,
        blobs: 1,
        content: 1,
        btnY1: 631 * sy,
        btnY2: 723 * sy,
        quoteTop: SCREEN_H / 2 - 37.5 * sy - 19.5 * sy,
      },
      // Frame 4 — final CTA positions
      4: {
        markW,
        markH,
        markLeft,
        markTop,
        wordLeft,
        wordTop,
        wordSize,
        wordOpacity: 1,
        blobs: 1,
        content: 1,
        btnY1: 592 * sy,
        btnY2: 664 * sy,
        quoteTop: SCREEN_H / 2 - 37.5 * sy - 75.5 * sy,
      },
    };
  }, [sx, sy]);

  const start = fromSplash ? frames[1] : frames[4];
  const [mark, setMark] = useState(start);
  const progress = useRef(new Animated.Value(fromSplash ? 0 : 3)).current;
  const softBlob = useRef(new Animated.Value(fromSplash ? 0 : 1)).current;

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
    const id = progress.addListener(({ value: v }) => {
      // v: 0=f1, 1=f2, 2=f3, 3=f4
      const i = Math.min(3, Math.floor(v));
      const t = v - i;
      const a = frames[i + 1];
      const b = frames[Math.min(4, i + 2)];
      setMark({
        markW: lerp(a.markW, b.markW, t),
        markH: lerp(a.markH, b.markH, t),
        markLeft: lerp(a.markLeft, b.markLeft, t),
        markTop: lerp(a.markTop, b.markTop, t),
        wordLeft: lerp(a.wordLeft, b.wordLeft, t),
        wordTop: lerp(a.wordTop, b.wordTop, t),
        wordSize: lerp(a.wordSize, b.wordSize, t),
        wordOpacity: lerp(a.wordOpacity, b.wordOpacity, t),
        blobs: lerp(a.blobs, b.blobs, t),
        content: lerp(a.content, b.content, t),
        btnY1: lerp(a.btnY1, b.btnY1, t),
        btnY2: lerp(a.btnY2, b.btnY2, t),
        quoteTop: lerp(a.quoteTop, b.quoteTop, t),
      });
      softBlob.setValue(lerp(a.blobs, b.blobs, t));
    });
    return () => progress.removeListener(id);
  }, [frames, progress, softBlob]);

  useEffect(() => {
    if (!fromSplash) {
      setMark(frames[4]);
      return undefined;
    }
    // Figma board / video: H rises, word joins, content in — not a slow header dock.
    const ease = Easing.bezier(0.25, 0.1, 0.25, 1);
    Animated.sequence([
      Animated.timing(progress, { toValue: 0, duration: 1, useNativeDriver: false }),
      Animated.delay(80),
      Animated.timing(progress, { toValue: 1, duration: 420, easing: ease, useNativeDriver: false }),
      Animated.delay(90),
      Animated.timing(progress, { toValue: 2, duration: 480, easing: ease, useNativeDriver: false }),
      Animated.delay(70),
      Animated.timing(progress, { toValue: 3, duration: 360, easing: ease, useNativeDriver: false }),
    ]).start();
    return undefined;
  }, [frames, fromSplash, progress]);

  if (!fromSplash) {
    return <FinalLanding navigation={navigation} insets={insets} />;
  }

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor={LIGHT} />

      {/* Blue blob shapes only — no top-right / bottom-left circles */}
      <Animated.View pointerEvents="none" style={[styles.blobTop, { opacity: softBlob }]}>
        <SvgXml xml={BLOB_5} width={360} height={250} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.blobBottom, { opacity: softBlob }]}>
        <SvgXml xml={BLOB_6} width={300} height={220} />
      </Animated.View>

      <View
        pointerEvents="none"
        style={[
          styles.markAbs,
          {
            left: mark.markLeft,
            top: mark.markTop,
            width: mark.markW,
            height: mark.markH,
          },
        ]}
      >
        <SvgXml xml={HANDLES_H} width={mark.markW} height={mark.markH} />
      </View>

      <Text
        pointerEvents="none"
        style={[
          styles.andles,
          {
            left: mark.wordLeft,
            top: mark.wordTop,
            opacity: mark.wordOpacity,
            fontSize: mark.wordSize,
            lineHeight: mark.wordSize * (86 / 64.0625),
            letterSpacing: -0.06 * mark.wordSize,
          },
        ]}
      >
        andles
      </Text>

      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        style={[
          styles.quote,
          {
            top: mark.quoteTop,
            opacity: mark.content,
          },
        ]}
      >
        {'“A connection worth remembering.”'}
      </Text>

      <View
        style={[styles.btnWrap, { top: mark.btnY1, opacity: mark.content }]}
        pointerEvents={mark.content > 0.5 ? 'auto' : 'none'}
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
          <Text style={styles.primaryLabel}>Create Account</Text>
        </Pressable>
      </View>

      <View
        style={[styles.btnWrap, { top: mark.btnY2, opacity: mark.content }]}
        pointerEvents={mark.content > 0.5 ? 'auto' : 'none'}
      >
        <Pressable
          onPress={() => navigation.navigate('Auth', { screen: 'Login' })}
          style={({ pressed }) => [styles.secondaryBtn, { opacity: pressed ? 0.75 : 1 }]}
        >
          <Text style={styles.secondaryLabel}>Sign in</Text>
        </Pressable>
      </View>

      <Text style={[styles.legal, { opacity: mark.content }]}>
        {'18+ only. by continuing, you agree to our '}
        <Text
          style={styles.legalLink}
          onPress={() => openLegalDocument('terms', navigation)}
        >
          Terms
        </Text>
        {' and '}
        <Text
          style={styles.legalLink}
          onPress={() => openLegalDocument('privacy', navigation)}
        >
          Privacy Policy
        </Text>
        {'.'}
      </Text>
    </View>
  );
};

const FinalLanding = ({ navigation, insets }) => (
  <View style={[styles.root, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 18 }]}>
    <StatusBar barStyle="dark-content" backgroundColor={LIGHT} />
    <View pointerEvents="none" style={styles.blobTop}>
      <SvgXml xml={BLOB_5} width={360} height={250} />
    </View>
    <View pointerEvents="none" style={styles.blobBottom}>
      <SvgXml xml={BLOB_6} width={300} height={220} />
    </View>
    <View style={styles.brandStatic}>
      <HandlesLockup size="welcome" />
    </View>
    <View style={styles.midStatic}>
      <Text
        style={styles.quoteStatic}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        {'“A connection worth remembering.”'}
      </Text>
    </View>
    <View style={styles.actionsStatic}>
      <Pressable
        onPress={() =>
          navigation.navigate('Auth', {
            screen: 'SignupWizard',
            params: { draft: {} },
          })
        }
        style={({ pressed }) => [styles.primaryBtn, { opacity: pressed ? 0.88 : 1 }]}
      >
        <Text style={styles.primaryLabel}>Create Account</Text>
      </Pressable>
      <Pressable
        onPress={() => navigation.navigate('Auth', { screen: 'Login' })}
        style={({ pressed }) => [styles.secondaryBtn, { opacity: pressed ? 0.75 : 1 }]}
      >
        <Text style={styles.secondaryLabel}>Sign in</Text>
      </Pressable>
      <GoogleContinueButton navigation={navigation} mode="signup" showOr />
      <Text style={styles.legalStatic}>
        {'18+ only. by continuing, you agree to our '}
        <Text
          style={styles.legalLink}
          onPress={() => openLegalDocument('terms', navigation)}
        >
          Terms
        </Text>
        {' and '}
        <Text
          style={styles.legalLink}
          onPress={() => openLegalDocument('privacy', navigation)}
        >
          Privacy Policy
        </Text>
        {'.'}
      </Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: LIGHT,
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
  markAbs: {
    position: 'absolute',
    zIndex: 3,
  },
  andles: {
    position: 'absolute',
    zIndex: 3,
    color: TEAL,
    fontFamily: BrandFont.wordmark,
    fontWeight: '500',
    includeFontPadding: false,
  },
  quote: {
    position: 'absolute',
    left: 0,
    right: 0,
    paddingHorizontal: 48,
    textAlign: 'center',
    color: '#5F5F5F',
    fontFamily: BrandFont.quote,
    fontWeight: '400',
    fontSize: 20,
    lineHeight: 25,
    letterSpacing: -0.06 * 20,
    zIndex: 2,
  },
  btnWrap: {
    position: 'absolute',
    left: 37,
    right: 37,
    zIndex: 4,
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
    fontFamily: BrandFont.ui,
    fontWeight: '600',
    fontSize: 18,
    lineHeight: 22,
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
    fontFamily: BrandFont.ui,
    fontWeight: '600',
    fontSize: 18,
    lineHeight: 22,
  },
  legal: {
    position: 'absolute',
    left: 36,
    right: 36,
    bottom: 28,
    textAlign: 'center',
    color: 'rgba(0,0,0,0.4)',
    fontFamily: BrandFont.uiRegular,
    fontWeight: '400',
    fontSize: 12,
    lineHeight: 14,
    textTransform: 'lowercase',
    zIndex: 2,
  },
  legalLink: {
    color: TEAL,
  },
  brandStatic: { alignItems: 'center', paddingTop: 14 },
  midStatic: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  quoteStatic: {
    textAlign: 'center',
    color: '#5F5F5F',
    fontFamily: BrandFont.quote,
    fontSize: 20,
    lineHeight: 25,
    letterSpacing: -1.2,
    paddingHorizontal: 24,
  },
  actionsStatic: { gap: 13, paddingHorizontal: 37, paddingBottom: 8 },
  legalStatic: {
    marginTop: 10,
    textAlign: 'center',
    color: 'rgba(0,0,0,0.4)',
    fontFamily: BrandFont.uiRegular,
    fontSize: 12,
    lineHeight: 14,
  },
});

export default WelcomeScreen;
