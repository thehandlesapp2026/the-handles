import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppText from '../../components/AppText';
import { BrandFont } from '../../theme/fonts';
import { skipFace, verifyFace } from '../../services/accountService';

const INK = '#1C1C1C';
const MUTED = '#5F5F5F';
const BTN = '#4A4A4A';
const SCREEN = '#F3F3F3';
const SCAN_MS = 2800;
const idealPhoto = require('../../assets/face/face-verify-guide.jpg');

/**
 * Hinge-style face verify — ready → scan → success/retry.
 * No system camera / WebView camera — UI-only oval + scanOnly API.
 */
const FaceVerifyScreen = ({ navigation, onDone, onSkip, required = false }) => {
  const insets = useSafeAreaInsets();
  const scanPulse = useRef(new Animated.Value(0)).current;
  const scanStarted = useRef(false);
  const mustVerify = Boolean(required || onDone);

  const [stage, setStage] = useState('ready'); // ready | scanning | retry | success
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState('');

  const finish = useCallback(() => {
    if (onDone) {
      onDone();
      return;
    }
    navigation.goBack();
  }, [navigation, onDone]);

  const close = useCallback(() => {
    if (mustVerify && stage !== 'success') {
      setErrorText('Complete face verification to continue.');
      return;
    }
    if (onSkip) onSkip();
    else navigation.goBack();
  }, [mustVerify, navigation, onSkip, stage]);

  const runScan = useCallback(async () => {
    if (scanStarted.current) return;
    scanStarted.current = true;
    setErrorText('');
    setLoading(true);
    setStage('scanning');
    try {
      await new Promise((r) => setTimeout(r, SCAN_MS));
      await verifyFace({ consent: true, scanOnly: true });
      setStage('success');
    } catch (error) {
      scanStarted.current = false;
      setStage('retry');
      setErrorText(
        error?.response?.data?.message ||
          error?.message ||
          'Avoid glare or extreme lighting',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const onReady = () => {
    scanStarted.current = false;
    runScan();
  };

  const onTryAgain = () => {
    scanStarted.current = false;
    setErrorText('');
    setStage('ready');
  };

  useEffect(() => {
    if (stage !== 'scanning') {
      scanPulse.stopAnimation();
      scanPulse.setValue(0);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanPulse, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(scanPulse, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [scanPulse, stage]);

  useEffect(() => {
    if (stage !== 'success') return undefined;
    const t = setTimeout(() => finish(), 1600);
    return () => clearTimeout(t);
  }, [finish, stage]);

  const skip = async () => {
    if (mustVerify) {
      setErrorText('Complete the face scan before opening Home.');
      return;
    }
    try {
      await skipFace();
      if (onSkip) onSkip();
      else navigation.goBack();
    } catch (error) {
      setErrorText(error?.response?.data?.message || 'Could not skip right now.');
    }
  };

  const ovalGlow = {
    opacity: scanPulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.85] }),
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + 6, paddingBottom: insets.bottom + 16 }]}>
      <StatusBar barStyle="dark-content" backgroundColor={SCREEN} />

      <View style={styles.topBar}>
        <View style={styles.side} />
        <Pressable onPress={close} hitSlop={14} style={styles.closeBtn} accessibilityLabel="Close">
          <AppText style={styles.closeX}>✕</AppText>
        </Pressable>
      </View>

      {stage === 'ready' ? (
        <>
          <AppText align="center" style={styles.title}>
            Get ready to take a quick video
          </AppText>

          <View style={styles.ovalWrap}>
            <View style={styles.oval}>
              <View style={styles.ovalInner} />
            </View>
          </View>

          <AppText align="center" style={styles.hint}>
            {'Frame your face in the oval, press I’m ready\n& move closer'}
          </AppText>

          {errorText ? (
            <AppText align="center" style={styles.error}>
              {errorText}
            </AppText>
          ) : null}

          <Pressable
            onPress={onReady}
            disabled={loading}
            style={({ pressed }) => [styles.cta, { opacity: pressed || loading ? 0.85 : 1 }]}
          >
            <AppText style={styles.ctaText}>I’m ready</AppText>
          </Pressable>
        </>
      ) : null}

      {stage === 'scanning' ? (
        <>
          <View style={styles.ovalWrapTall}>
            <View style={styles.ovalActive}>
              <View style={styles.ovalFeed}>
                <Animated.View style={[styles.scanGlow, ovalGlow]} />
              </View>
              <View style={styles.frameBadge}>
                <AppText style={styles.frameBadgeText}>Frame your face</AppText>
              </View>
            </View>
          </View>
          <AppText align="center" style={styles.scanningHint}>
            Hold still…
          </AppText>
        </>
      ) : null}

      {stage === 'retry' ? (
        <>
          <AppText align="center" style={styles.title}>
            Let’s try that again
          </AppText>

          <View style={styles.compareRow}>
            <View style={styles.compareCol}>
              <View style={[styles.compareFrame, styles.compareBad]}>
                <View style={styles.glare} />
              </View>
              <AppText align="center" style={styles.compareLabel}>
                Your video
              </AppText>
            </View>
            <View style={styles.compareCol}>
              <View style={styles.compareFrame}>
                <Image source={idealPhoto} style={styles.compareImg} resizeMode="cover" />
                <View style={styles.idealOval} pointerEvents="none" />
              </View>
              <AppText align="center" style={styles.compareLabel}>
                Ideal video
              </AppText>
            </View>
          </View>

          <AppText align="center" style={styles.retryHint}>
            {errorText || 'Avoid glare or extreme lighting'}
          </AppText>

          <Pressable
            onPress={onTryAgain}
            style={({ pressed }) => [styles.cta, { opacity: pressed ? 0.85 : 1 }]}
          >
            <AppText style={styles.ctaText}>Try again</AppText>
          </Pressable>
        </>
      ) : null}

      {stage === 'success' ? (
        <View style={styles.successWrap}>
          <View style={styles.successRing}>
            <AppText style={styles.successCheck}>✓</AppText>
          </View>
          <AppText align="center" style={styles.title}>
            You’re verified
          </AppText>
          <AppText align="center" style={styles.hint}>
            Face check complete. Taking you in…
          </AppText>
        </View>
      ) : null}

      {!mustVerify && stage === 'ready' ? (
        <Pressable onPress={skip} style={styles.skip}>
          <AppText style={styles.skipText}>Skip for now</AppText>
        </Pressable>
      ) : (
        <View style={styles.skipSpacer} />
      )}

      <AppText align="center" style={styles.brand}>
        Handles
      </AppText>
    </View>
  );
};

const OVAL_W = 260;
const OVAL_H = 340;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: SCREEN,
    paddingHorizontal: 28,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    minHeight: 36,
    marginBottom: 8,
  },
  side: { width: 40 },
  closeBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeX: {
    color: MUTED,
    fontSize: 18,
    fontWeight: '500',
  },
  title: {
    color: INK,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
    marginBottom: 18,
    paddingHorizontal: 12,
  },
  ovalWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    marginBottom: 22,
  },
  ovalWrapTall: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  oval: {
    width: OVAL_W,
    height: OVAL_H,
    borderRadius: OVAL_W,
    borderWidth: 2,
    borderColor: '#6E6E6E',
    overflow: 'hidden',
    backgroundColor: '#2A2A2A',
  },
  ovalInner: {
    flex: 1,
    backgroundColor: '#1C1C1C',
    opacity: 0.55,
  },
  ovalActive: {
    width: OVAL_W + 20,
    height: OVAL_H + 40,
    borderRadius: (OVAL_W + 20) / 1.1,
    borderWidth: 2,
    borderColor: '#5A5A5A',
    overflow: 'hidden',
    backgroundColor: '#1A1A1A',
    alignItems: 'center',
  },
  ovalFeed: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#222',
  },
  scanGlow: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '28%',
    height: 90,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  frameBadge: {
    marginTop: 28,
    backgroundColor: INK,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 4,
    zIndex: 2,
  },
  frameBadgeText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  hint: {
    color: MUTED,
    fontSize: 15,
    lineHeight: 21,
    marginBottom: 22,
  },
  scanningHint: {
    color: MUTED,
    fontSize: 15,
    marginBottom: 24,
  },
  cta: {
    alignSelf: 'center',
    minWidth: 220,
    height: 52,
    borderRadius: 28,
    backgroundColor: BTN,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    marginTop: 8,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
  },
  compareRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    marginTop: 12,
    marginBottom: 18,
  },
  compareCol: { width: 132, alignItems: 'center' },
  compareFrame: {
    width: 132,
    height: 176,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#2A2A2A',
  },
  compareBad: {
    backgroundColor: '#5A5A5A',
  },
  glare: {
    position: 'absolute',
    top: -20,
    left: -10,
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(255,255,255,0.55)',
  },
  compareImg: { width: '100%', height: '100%' },
  idealOval: {
    position: 'absolute',
    alignSelf: 'center',
    top: 18,
    width: 88,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.85)',
  },
  compareLabel: {
    marginTop: 8,
    color: MUTED,
    fontSize: 13,
  },
  retryHint: {
    color: INK,
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 20,
  },
  successWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  successRing: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#00ABBB',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  successCheck: { color: '#FFFFFF', fontSize: 40, fontWeight: '700' },
  error: {
    color: '#C0392B',
    fontSize: 13,
    marginBottom: 10,
  },
  skip: {
    marginTop: 16,
    alignItems: 'center',
    paddingVertical: 8,
  },
  skipSpacer: { height: 24 },
  skipText: { color: MUTED, fontSize: 14 },
  brand: {
    marginTop: 'auto',
    paddingTop: 18,
    color: INK,
    fontSize: 22,
    fontFamily: BrandFont.quote,
    fontWeight: '500',
  },
});

export default FaceVerifyScreen;
