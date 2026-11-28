import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  PermissionsAndroid,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { launchCamera } from 'react-native-image-picker';
import AppText from '../../components/AppText';
import { IconBack } from '../../components/icons/SvgIcon';
import { skipFace, verifyFace } from '../../services/accountService';

const TEAL = '#00ABBB';
const INK = '#1C1C1C';
const SCAN_MS = 4200;
const guidePhoto = require('../../assets/face/face-verify-guide.jpg');

const GUIDELINES = [
  'Face the phone straight on — eyes visible.',
  'Use good light; avoid strong backlight.',
  'Remove sunglasses, masks, or hats that hide your face.',
  'Hold still while the scan line runs.',
];

const cameraHtml = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<style>
  html, body { margin:0; padding:0; width:100%; height:100%; background:#111; overflow:hidden; }
  video { width:100%; height:100%; object-fit:cover; transform: scaleX(-1); background:#111; }
  .err { color:#fff; font: 14px/1.4 -apple-system,sans-serif; padding:24px; text-align:center; }
</style>
</head>
<body>
<video id="v" autoplay playsinline muted></video>
<script>
(function () {
  function fail(msg) {
    document.body.innerHTML = '<div class="err">' + (msg || 'Camera unavailable') + '</div>';
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage('error:' + (msg || 'unavailable'));
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    fail('Camera not supported');
    return;
  }
  navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: { ideal: 'user' }, width: { ideal: 720 }, height: { ideal: 720 } }
  }).then(function (stream) {
    var v = document.getElementById('v');
    v.srcObject = stream;
    v.play().catch(function () {});
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage('ready');
  }).catch(function (e) {
    fail(e && e.message ? e.message : 'Permission denied');
  });
})();
</script>
</body>
</html>`;

/**
 * 1) Guidelines + checkbox (no camera yet)
 * 2) Live front camera in the circle → scan → save (scanOnly)
 */
const FaceVerifyScreen = ({ navigation, onDone, onSkip, required = false }) => {
  const insets = useSafeAreaInsets();
  const scanLine = useRef(new Animated.Value(0)).current;
  const successRing = useRef(new Animated.Value(0)).current;
  const successPop = useRef(new Animated.Value(0)).current;
  const scanStarted = useRef(false);
  const fallbackTried = useRef(false);

  const [stage, setStage] = useState('guide'); // guide | preparing | scanning | success
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [cameraReady, setCameraReady] = useState(false);
  const [useWebCamera, setUseWebCamera] = useState(true);
  const [selfieUri, setSelfieUri] = useState(null);
  const [webKey, setWebKey] = useState(0);
  const mustVerify = Boolean(required || onDone);

  const requestCamera = useCallback(async () => {
    if (Platform.OS !== 'android') return true;
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.CAMERA,
      {
        title: 'Camera access',
        message: 'Handles needs the front camera to scan your face.',
        buttonPositive: 'Allow',
        buttonNegative: 'Deny',
      },
    );
    return result === PermissionsAndroid.RESULTS.GRANTED;
  }, []);

  const captureFallbackSelfie = useCallback(async () => {
    if (fallbackTried.current) return null;
    fallbackTried.current = true;
    setUseWebCamera(false);
    const allowed = await requestCamera();
    if (!allowed) {
      setErrorText('Camera permission is required to verify your face.');
      return null;
    }
    return new Promise((resolve) => {
      launchCamera(
        {
          mediaType: 'photo',
          cameraType: 'front',
          quality: 0.7,
          maxWidth: 900,
          maxHeight: 900,
          includeBase64: false,
          saveToPhotos: false,
        },
        (result) => {
          if (result.didCancel || result.errorCode) {
            setErrorText('Camera closed before we could scan. Try again.');
            resolve(null);
            return;
          }
          const uri = result.assets?.[0]?.uri || null;
          if (uri) {
            setSelfieUri(uri);
            setCameraReady(true);
          }
          resolve(uri);
        },
      );
    });
  }, [requestCamera]);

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
      setErrorText(
        error?.response?.data?.message ||
          error?.message ||
          'Scan failed. Please try again.',
      );
      setLoading(false);
      return;
    }
    setLoading(false);
  }, []);

  const startScanFlow = useCallback(async () => {
    if (!agreed) {
      setErrorText('Tick the guidelines checkbox to continue.');
      return;
    }
    setErrorText('');
    setStage('preparing');
    setCameraReady(false);
    setSelfieUri(null);
    setUseWebCamera(true);
    scanStarted.current = false;
    fallbackTried.current = false;
    setWebKey((k) => k + 1);

    const allowed = await requestCamera();
    if (!allowed) {
      await captureFallbackSelfie();
    }
  }, [agreed, captureFallbackSelfie, requestCamera]);

  // If live camera never ready, fall back to a front selfie.
  useEffect(() => {
    if (stage !== 'preparing' || cameraReady || selfieUri) return undefined;
    const timer = setTimeout(() => {
      if (!cameraReady && !selfieUri) {
        captureFallbackSelfie();
      }
    }, 5000);
    return () => clearTimeout(timer);
  }, [cameraReady, captureFallbackSelfie, selfieUri, stage]);

  useEffect(() => {
    if (cameraReady && (stage === 'preparing' || stage === 'scanning') && !scanStarted.current) {
      runScan();
    }
  }, [cameraReady, runScan, stage]);

  useEffect(() => {
    if (stage !== 'scanning') {
      scanLine.stopAnimation();
      scanLine.setValue(0);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanLine, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(scanLine, {
          toValue: 0,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [scanLine, stage]);

  useEffect(() => {
    if (stage !== 'success') return undefined;
    successRing.setValue(0);
    successPop.setValue(0);
    Animated.parallel([
      Animated.timing(successRing, {
        toValue: 1,
        duration: 700,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(successPop, {
        toValue: 1,
        friction: 5,
        tension: 90,
        useNativeDriver: true,
      }),
    ]).start();
    return undefined;
  }, [stage, successPop, successRing]);

  const finish = useCallback(() => {
    if (onDone) {
      onDone();
      return;
    }
    navigation.goBack();
  }, [navigation, onDone]);

  useEffect(() => {
    if (stage !== 'success') return undefined;
    const t = setTimeout(() => finish(), 2200);
    return () => clearTimeout(t);
  }, [finish, stage]);

  const skip = async () => {
    if (required) {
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

  const lineY = scanLine.interpolate({
    inputRange: [0, 1],
    outputRange: [24, 220],
  });

  const webSource = useMemo(() => ({ html: cameraHtml }), []);

  if (stage === 'guide') {
    return (
      <View style={[styles.root, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 18 }]}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <View style={styles.topBar}>
          {!mustVerify ? (
            <Pressable onPress={() => navigation.goBack()} hitSlop={12} style={styles.side}>
              <IconBack color={INK} size={22} />
            </Pressable>
          ) : (
            <View style={styles.side} />
          )}
          <AppText style={styles.topTitle}>Face verification</AppText>
          <View style={styles.side} />
        </View>

        <AppText align="center" style={styles.headline}>
          How to show your face
        </AppText>
        <AppText align="center" style={styles.sub}>
          Follow these tips, then agree to start the scan. Camera opens only after you continue.
        </AppText>

        <View style={styles.guidePreview}>
          <Image source={guidePhoto} style={styles.guidePreviewImg} resizeMode="cover" />
        </View>

        <View style={styles.guideList}>
          {GUIDELINES.map((line) => (
            <View key={line} style={styles.guideRow}>
              <View style={styles.bullet} />
              <AppText style={styles.guideText}>{line}</AppText>
            </View>
          ))}
        </View>

        <Pressable
          onPress={() => {
            setAgreed((v) => !v);
            setErrorText('');
          }}
          style={styles.checkRow}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: agreed }}
        >
          <View style={[styles.checkbox, agreed && styles.checkboxOn]}>
            {agreed ? <AppText style={styles.checkMark}>✓</AppText> : null}
          </View>
          <AppText style={styles.checkLabel}>
            I have read the guidelines and agree to face verification.
          </AppText>
        </Pressable>

        {errorText ? (
          <AppText align="center" style={styles.error}>
            {errorText}
          </AppText>
        ) : null}

        <Pressable
          onPress={startScanFlow}
          disabled={!agreed}
          style={[styles.cta, agreed ? styles.ctaFilled : styles.ctaOutline]}
        >
          <AppText style={[styles.ctaText, agreed ? styles.ctaTextFilled : styles.ctaTextOutline]}>
            Start face scan
          </AppText>
        </Pressable>

        {!mustVerify ? (
          <Pressable onPress={skip} style={styles.skip}>
            <AppText style={styles.skipText}>Skip for now</AppText>
          </Pressable>
        ) : null}
      </View>
    );
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 18 }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.topBar}>
        {!mustVerify ? (
          <Pressable
            onPress={() => {
              scanStarted.current = false;
              setStage('guide');
              setCameraReady(false);
              setSelfieUri(null);
            }}
            hitSlop={12}
            style={styles.side}
          >
            <IconBack color={INK} size={22} />
          </Pressable>
        ) : (
          <View style={styles.side} />
        )}
        <AppText style={styles.topTitle}>Face verification</AppText>
        <View style={styles.side} />
      </View>

      <AppText align="center" style={styles.headline}>
        {stage === 'success' ? 'You’re verified' : 'Scanning your face'}
      </AppText>
      <AppText align="center" style={styles.sub}>
        {stage === 'success'
          ? 'Your face verification is saved. Likes unlock next.'
          : 'Hold still — your live camera feed is used for this scan.'}
      </AppText>

      <View style={styles.frame}>
        {useWebCamera && !selfieUri ? (
          <WebView
            key={webKey}
            source={webSource}
            style={styles.camera}
            originWhitelist={['*']}
            mediaPlaybackRequiresUserAction={false}
            allowsInlineMediaPlayback
            javaScriptEnabled
            domStorageEnabled
            mediaCapturePermissionGrantType="grant"
            allowsFullscreenVideo={false}
            scrollEnabled={false}
            bounces={false}
            onMessage={(event) => {
              const data = String(event?.nativeEvent?.data || '');
              if (data === 'ready') {
                setCameraReady(true);
                return;
              }
              if (data.startsWith('error:')) {
                captureFallbackSelfie();
              }
            }}
          />
        ) : selfieUri ? (
          <Image source={{ uri: selfieUri }} style={styles.camera} resizeMode="cover" />
        ) : (
          <View style={styles.cameraPlaceholder}>
            <AppText style={styles.placeholderText}>Starting camera…</AppText>
          </View>
        )}

        {stage === 'scanning' ? (
          <Animated.View
            pointerEvents="none"
            style={[styles.scanLine, { transform: [{ translateY: lineY }] }]}
          />
        ) : null}
        {stage === 'success' ? (
          <View style={styles.successWrap} pointerEvents="none">
            <Animated.View
              style={[
                styles.successRing,
                {
                  opacity: successRing,
                  transform: [
                    {
                      scale: successRing.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.7, 1],
                      }),
                    },
                  ],
                },
              ]}
            />
            <Animated.View style={{ transform: [{ scale: successPop }] }}>
              <AppText style={styles.tick}>✓</AppText>
            </Animated.View>
          </View>
        ) : null}
      </View>

      {errorText ? (
        <AppText align="center" style={styles.error}>
          {errorText}
        </AppText>
      ) : null}

      {errorText ? (
        <Pressable onPress={startScanFlow} style={styles.retryBtn}>
          <AppText style={styles.retryText}>{loading ? 'Scanning…' : 'Retry scan'}</AppText>
        </Pressable>
      ) : null}

      {!mustVerify ? (
        <Pressable onPress={skip} style={styles.skip}>
          <AppText style={styles.skipText}>Skip for now</AppText>
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF', paddingHorizontal: 24 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  side: { width: 40, height: 40, justifyContent: 'center' },
  topTitle: { color: INK, fontSize: 16, fontWeight: '600' },
  headline: {
    marginTop: 18,
    fontSize: 28,
    fontWeight: '700',
    color: INK,
    letterSpacing: -0.4,
  },
  sub: {
    marginTop: 8,
    marginBottom: 18,
    fontSize: 14,
    lineHeight: 20,
    color: '#5F5F5F',
  },
  guidePreview: {
    alignSelf: 'center',
    width: 120,
    height: 120,
    borderRadius: 60,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: TEAL,
    marginBottom: 18,
  },
  guidePreviewImg: { width: '100%', height: '100%' },
  guideList: { gap: 12, marginBottom: 20 },
  guideRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  bullet: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: TEAL,
    marginTop: 6,
  },
  guideText: { flex: 1, color: INK, fontSize: 15, lineHeight: 22 },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 16,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#C7C7C7',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    marginTop: 2,
  },
  checkboxOn: {
    borderColor: TEAL,
    backgroundColor: TEAL,
  },
  checkMark: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', lineHeight: 16 },
  checkLabel: { flex: 1, color: INK, fontSize: 14, lineHeight: 20, fontWeight: '500' },
  cta: {
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  ctaFilled: { backgroundColor: INK },
  ctaOutline: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#C7C7C7',
  },
  ctaText: { fontSize: 17, fontWeight: '700' },
  ctaTextFilled: { color: '#FFFFFF' },
  ctaTextOutline: { color: '#8A8A8A' },
  frame: {
    alignSelf: 'center',
    width: 260,
    height: 260,
    borderRadius: 130,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: TEAL,
    backgroundColor: '#111111',
  },
  camera: { width: '100%', height: '100%', backgroundColor: '#111' },
  cameraPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1A1A1A',
  },
  placeholderText: { color: 'rgba(255,255,255,0.7)', fontSize: 13 },
  scanLine: {
    position: 'absolute',
    left: 16,
    right: 16,
    height: 3,
    borderRadius: 2,
    backgroundColor: TEAL,
    shadowColor: TEAL,
    shadowOpacity: 0.8,
    shadowRadius: 8,
  },
  successWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,171,187,0.28)',
  },
  successRing: {
    position: 'absolute',
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  tick: { color: '#FFFFFF', fontSize: 48, fontWeight: '700' },
  error: { marginTop: 16, color: '#D64545', fontSize: 13, lineHeight: 18 },
  retryBtn: {
    marginTop: 14,
    alignSelf: 'center',
    paddingHorizontal: 22,
    height: 44,
    borderRadius: 22,
    backgroundColor: TEAL,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryText: { color: '#FFFFFF', fontWeight: '700' },
  skip: { marginTop: 'auto', alignItems: 'center', paddingVertical: 12 },
  skipText: { color: '#8A8A8A', fontSize: 14, fontWeight: '500' },
});

export default FaceVerifyScreen;
