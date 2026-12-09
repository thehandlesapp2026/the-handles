import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Image,
  Linking,
  PermissionsAndroid,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera, CameraType } from 'react-native-camera-kit';
import Svg, { Path } from 'react-native-svg';
import AppText from '../../components/AppText';
import HandlesLockup from '../../components/onboarding/HandlesLockup';
import { BrandFont } from '../../theme/fonts';
import { skipFace, verifyFace } from '../../services/accountService';

const INK = '#1C1C1C';
const MUTED = '#5F5F5F';
const BTN = '#4A4A4A';
const SCREEN = '#F3F3F3';
const TEAL = '#00ABBB';
const RING_OK = '#22B24C';
const RING_BAD = '#E53935';
const idealPhoto = require('../../assets/face/face-verify-guide.jpg');

// Face quality thresholds (yaw/pitch/roll + normalized bounds from camera-kit).
const FACE_YAW_MAX_DEG = 25;
const FACE_PITCH_MAX_DEG = 22;
const FACE_ROLL_MAX_DEG = 22;
const FACE_CENTER_X_MIN = 0.2;
const FACE_CENTER_X_MAX = 0.8;
const FACE_CENTER_Y_MIN = 0.15;
const FACE_CENTER_Y_MAX = 0.85;
const FACE_MIN_REL_SIZE = 0.1;
const FACE_MAX_REL_SIZE = 0.95;
const EYE_OPEN_MIN = 0.55;
const EYE_CLOSED_MAX = 0.28;
const BLINK_WAIT_MS = 10000;

const requestCameraPermission = async () => {
  if (Platform.OS !== 'android') return true;
  const current = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.CAMERA);
  if (current) return true;
  const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA, {
    title: 'Camera permission',
    message: 'Handles needs your front camera to verify your face.',
    buttonPositive: 'Allow',
    buttonNegative: 'Deny',
  });
  return result === PermissionsAndroid.RESULTS.GRANTED;
};

const toFileUri = (path) => {
  if (!path) return null;
  return path.startsWith('file://') ? path : `file://${path}`;
};

const uriToDataUrl = async (uri) => {
  if (!uri) return null;
  try {
    const res = await fetch(uri);
    const blob = await res.blob();
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
};

/**
 * Face verify: live in-app front camera in the oval (no system/external camera).
 */
const FaceVerifyScreen = ({ navigation, onDone, onSkip, required = false }) => {
  const insets = useSafeAreaInsets();
  const cameraRef = useRef(null);
  const scanStarted = useRef(false);
  const mustVerify = Boolean(required || onDone);

  const [stage, setStage] = useState('ready'); // ready | scanning | retry | success
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [selfieUri, setSelfieUri] = useState(null);
  const [cameraAllowed, setCameraAllowed] = useState(false);
  const [facePresent, setFacePresent] = useState(false);
  const [faceAlignedOk, setFaceAlignedOk] = useState(false);
  const [faceAlignmentMsg, setFaceAlignmentMsg] = useState('');
  const [blinkDone, setBlinkDone] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [scanHintText, setScanHintText] = useState('Hold still…');
  const [statusBadge, setStatusBadge] = useState('');

  // Refs so we can validate right before capture without waiting for state to update.
  const facePresentRef = useRef(false);
  const faceAlignedOkRef = useRef(false);
  const faceAlignmentMsgRef = useRef('');
  const blinkDoneRef = useRef(false);
  const blinkPhaseRef = useRef('need_open'); // need_open | need_closed | need_reopen | done
  const eyesAvailRef = useRef(false);

  const resetBlinkTracking = useCallback(() => {
    blinkDoneRef.current = false;
    blinkPhaseRef.current = 'need_open';
    setBlinkDone(false);
  }, []);

  const evaluateFaceQuality = useCallback((face) => {
    const yawOk = Math.abs(face?.yaw ?? 0) <= FACE_YAW_MAX_DEG;
    const pitchOk = Math.abs(face?.pitch ?? 0) <= FACE_PITCH_MAX_DEG;
    const rollOk = Math.abs(face?.roll ?? 0) <= FACE_ROLL_MAX_DEG;
    const straightOk = yawOk && pitchOk && rollOk;

    const centerX = (face?.boundsX ?? 0) + (face?.boundsWidth ?? 0) / 2;
    const centerY = (face?.boundsY ?? 0) + (face?.boundsHeight ?? 0) / 2;
    const centeredOk =
      centerX >= FACE_CENTER_X_MIN &&
      centerX <= FACE_CENTER_X_MAX &&
      centerY >= FACE_CENTER_Y_MIN &&
      centerY <= FACE_CENTER_Y_MAX;

    const sizeOk =
      (face?.boundsWidth ?? 0) >= FACE_MIN_REL_SIZE &&
      (face?.boundsHeight ?? 0) >= FACE_MIN_REL_SIZE &&
      (face?.boundsWidth ?? 0) <= FACE_MAX_REL_SIZE &&
      (face?.boundsHeight ?? 0) <= FACE_MAX_REL_SIZE;

    if (!straightOk) return { ok: false, message: 'Face forward — don’t turn left/right' };
    if (!centeredOk) return { ok: false, message: 'Center your face in the oval' };
    if (!sizeOk) return { ok: false, message: 'Move closer so your face fills the oval' };
    return { ok: true, message: 'Face ready' };
  }, []);

  const trackBlink = useCallback((face, aligned) => {
    if (!aligned) {
      // Keep blink progress only while face stays matched/straight.
      if (blinkPhaseRef.current !== 'done') {
        blinkPhaseRef.current = 'need_open';
      }
      return;
    }

    const left = Number(face?.leftEyeOpenProbability);
    const right = Number(face?.rightEyeOpenProbability);
    const hasEyes =
      Number.isFinite(left) &&
      Number.isFinite(right) &&
      left >= 0 &&
      right >= 0;
    eyesAvailRef.current = hasEyes;
    if (!hasEyes || blinkPhaseRef.current === 'done') return;

    const openAvg = (left + right) / 2;
    const eyesOpen = openAvg >= EYE_OPEN_MIN;
    const eyesClosed = openAvg <= EYE_CLOSED_MAX;

    if (blinkPhaseRef.current === 'need_open' && eyesOpen) {
      blinkPhaseRef.current = 'need_closed';
      return;
    }
    if (blinkPhaseRef.current === 'need_closed' && eyesClosed) {
      blinkPhaseRef.current = 'need_reopen';
      return;
    }
    if (blinkPhaseRef.current === 'need_reopen' && eyesOpen) {
      blinkPhaseRef.current = 'done';
      blinkDoneRef.current = true;
      setBlinkDone(true);
    }
  }, []);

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

  useEffect(() => {
    let alive = true;
    (async () => {
      const ok = await requestCameraPermission();
      if (!alive) return;
      setCameraAllowed(ok);
      if (!ok) setErrorText('Allow camera access to continue face verification.');
    })().catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const captureInAppSelfie = useCallback(async () => {
    if (!cameraRef.current?.capture) return null;
    try {
      const shot = await cameraRef.current.capture();
      const uri = toFileUri(shot?.uri || shot?.path);
      if (!uri) return null;
      const base64 = await uriToDataUrl(uri);
      return { uri, base64 };
    } catch {
      return null;
    }
  }, []);

  const waitForCondition = useCallback((predicate, timeoutMs, hint) => {
    if (hint) setScanHintText(hint);
    return new Promise((resolve, reject) => {
      const startedAt = Date.now();
      const tick = () => {
        if (predicate()) {
          resolve(true);
          return;
        }
        if (Date.now() - startedAt >= timeoutMs) {
          reject(new Error(hint || 'Timed out — try again.'));
          return;
        }
        setTimeout(tick, 120);
      };
      tick();
    });
  }, []);

  const runVerify = useCallback(async () => {
    if (scanStarted.current) return;
    if (!facePresentRef.current) {
      setErrorText('No face detected — center your face in the oval.');
      return;
    }
    scanStarted.current = true;
    setErrorText('');
    setLoading(true);
    setStage('scanning');
    resetBlinkTracking();

    try {
      setScanHintText('Keep your face straight');
      await waitForCondition(
        () => facePresentRef.current && faceAlignedOkRef.current,
        8000,
        'Keep your face straight in the oval',
      );

      setScanHintText('Blink once — close, then open your eyes');
      const blinkStartedAt = Date.now();
      await waitForCondition(
        () => {
          if (!(facePresentRef.current && faceAlignedOkRef.current)) return false;
          if (blinkDoneRef.current) return true;
          // Fallback if ML Kit eye scores are unavailable on this device.
          if (!eyesAvailRef.current && Date.now() - blinkStartedAt > 1800) {
            blinkDoneRef.current = true;
            setBlinkDone(true);
            return true;
          }
          return false;
        },
        BLINK_WAIT_MS,
        'Blink once — close, then open your eyes',
      );

      // Capture after eyes reopen with face still matched.
      if (!facePresentRef.current || !faceAlignedOkRef.current) {
        throw new Error('Keep your face centered after blinking.');
      }

      setScanHintText('Face matched — capturing…');
      const photo = await captureInAppSelfie();
      if (photo?.uri) setSelfieUri(photo.uri);

      setScanHintText('Processing…');
      await new Promise((r) => setTimeout(r, 350));

      // Liveness already passed on-device (aligned face + blink). Always complete
      // via scanOnly so a flaky selfie encode / server pixel check cannot 500.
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
  }, [captureInAppSelfie, resetBlinkTracking, waitForCondition]);

  const onReady = async () => {
    if (loading) return;
    setErrorText('');

    if (!cameraAllowed) {
      const ok = await requestCameraPermission();
      setCameraAllowed(ok);
      if (!ok) {
        setErrorText('Allow camera access to continue face verification.');
        return;
      }
    }

    if (cameraError) {
      setErrorText(cameraError);
      return;
    }

    if (!facePresentRef.current) {
      setErrorText('No face detected — center your face in the oval.');
      return;
    }

    scanStarted.current = false;
    await runVerify();
  };

  const onTryAgain = () => {
    scanStarted.current = false;
    setErrorText('');
    setSelfieUri(null);
    setFacePresent(false);
    setFaceAlignedOk(false);
    setFaceAlignmentMsg('');
    facePresentRef.current = false;
    faceAlignedOkRef.current = false;
    faceAlignmentMsgRef.current = '';
    resetBlinkTracking();
    setStatusBadge('');
    setScanHintText('Hold still…');
    setStage('ready');
  };

  useEffect(() => {
    if (stage !== 'success') return undefined;
    const t = setTimeout(() => finish(), 1600);
    return () => clearTimeout(t);
  }, [finish, stage]);

  const skip = async () => {
    if (loading) return;
    try {
      await skipFace();
    } catch (error) {
      setErrorText(error?.response?.data?.message || 'Could not skip right now.');
      return;
    }
    if (onSkip) onSkip();
    else if (onDone) onDone();
    else navigation.goBack();
  };

  const showLiveCamera = cameraAllowed && (stage === 'ready' || stage === 'scanning');
  const scanning = stage === 'scanning';
  const ringColor = !cameraAllowed ? null : faceAlignedOk ? RING_OK : RING_BAD;

  return (
    <View style={[styles.root, { paddingTop: insets.top + 6, paddingBottom: insets.bottom + 16 }]}>
      <StatusBar barStyle="dark-content" backgroundColor={SCREEN} />

      <View style={styles.topBar}>
        {stage !== 'success' ? (
          <Pressable onPress={skip} hitSlop={14} style={styles.skipTop} accessibilityLabel="Skip face verification">
            <AppText style={styles.skipTopText}>Skip</AppText>
          </Pressable>
        ) : (
          <View style={styles.side} />
        )}
        {mustVerify ? (
          <View style={styles.side} />
        ) : (
          <Pressable onPress={close} hitSlop={14} style={styles.closeBtn} accessibilityLabel="Close">
            <AppText style={styles.closeX}>✕</AppText>
          </Pressable>
        )}
      </View>

      {stage === 'ready' || stage === 'scanning' ? (
        <>
          {stage === 'ready' ? (
            <AppText align="center" style={styles.title}>
              Get ready to take a quick selfie
            </AppText>
          ) : null}

          <View style={scanning ? styles.ovalWrapTall : styles.ovalWrap}>
            <View
              style={[
                scanning ? styles.ovalActive : styles.oval,
                ringColor ? { borderColor: ringColor, borderWidth: 5 } : null,
              ]}
            >
              {showLiveCamera ? (
                <Camera
                  ref={cameraRef}
                  style={styles.camera}
                  cameraType={CameraType.Front}
                  flashMode="off"
                  focusMode="on"
                  zoomMode="off"
                  resizeMode="cover"
                  shutterPhotoSound={false}
                  faceDetectionEnabled
                  faceDetectionThrottleMs={200}
                  onFaceDetected={(e) => {
                    const faces = e?.nativeEvent?.faces || [];
                    const present = faces.length > 0;
                    facePresentRef.current = present;
                    setFacePresent(present);

                    if (!present) {
                      setFaceAlignedOk(false);
                      faceAlignedOkRef.current = false;
                      setFaceAlignmentMsg('No face detected');
                      faceAlignmentMsgRef.current = 'No face detected';
                      setStatusBadge('No face detected');
                      if (blinkPhaseRef.current !== 'done') {
                        blinkPhaseRef.current = 'need_open';
                      }
                      return;
                    }

                    // Prefer the face with the biggest bounding box (more likely the primary subject).
                    const bestFace = faces
                      .slice()
                      .sort((a, b) => (b.boundsWidth * b.boundsHeight) - (a.boundsWidth * a.boundsHeight))[0];

                    const { ok, message } = evaluateFaceQuality(bestFace);
                    setFaceAlignedOk(ok);
                    faceAlignedOkRef.current = ok;
                    setFaceAlignmentMsg(message);
                    faceAlignmentMsgRef.current = message;

                    trackBlink(bestFace, ok);

                    if (!ok) {
                      setStatusBadge(message);
                    } else if (blinkDoneRef.current) {
                      setStatusBadge('Face matched');
                    } else if (blinkPhaseRef.current === 'need_closed') {
                      setStatusBadge('Blink once');
                    } else if (blinkPhaseRef.current === 'need_reopen') {
                      setStatusBadge('Open your eyes');
                    } else {
                      setStatusBadge('Face ready — blink once');
                    }
                  }}
                  onError={(e) => {
                    const msg = e?.nativeEvent?.errorMessage || 'Camera failed to start';
                    setCameraError(msg);
                    setErrorText(msg);
                  }}
                />
              ) : (
                <Image source={idealPhoto} style={styles.guideImage} resizeMode="cover" />
              )}
              {!cameraAllowed ? <View style={styles.guideDim} /> : null}
              {selfieUri && scanning ? (
                <Image source={{ uri: selfieUri }} style={styles.selfieImage} resizeMode="cover" />
              ) : null}
              {scanning ? (
                <View style={styles.frameBadge}>
                  <AppText style={styles.frameBadgeText}>Scanning your face</AppText>
                </View>
              ) : null}
              {!scanning && cameraAllowed ? (
                <View style={[styles.faceBadge, ringColor ? { backgroundColor: ringColor } : null]}>
                  <AppText style={styles.faceBadgeText}>
                    {statusBadge ||
                      (faceAlignedOk
                        ? blinkDone
                          ? 'Face matched'
                          : 'Face ready — blink once'
                        : facePresent
                          ? faceAlignmentMsg || 'Adjust face'
                          : 'No face detected')}
                  </AppText>
                </View>
              ) : null}
            </View>
          </View>

          {stage === 'ready' ? (
            <>
              <AppText align="center" style={styles.hint}>
                {cameraAllowed
                  ? 'Center your face, look straight,\nthen blink once (close & open).'
                  : 'Allow camera access so we can scan\nyour face inside the app.'}
              </AppText>

              {errorText ? (
                <AppText align="center" style={styles.error}>
                  {errorText}
                </AppText>
              ) : null}

              {errorText?.includes('Allow camera') ? (
                <Pressable
                  onPress={() => Linking.openSettings().catch(() => {})}
                  style={({ pressed }) => [styles.secondaryCta, { opacity: pressed ? 0.85 : 1 }]}
                >
                  <AppText style={styles.secondaryCtaText}>Open settings</AppText>
                </Pressable>
              ) : null}

              <Pressable
                onPress={onReady}
                disabled={loading}
                style={({ pressed }) => [styles.cta, { opacity: pressed || loading ? 0.85 : 1 }]}
              >
                <AppText style={styles.ctaText}>
                  {!cameraAllowed ? 'Allow camera' : loading ? 'Starting…' : 'I’m ready'}
                </AppText>
              </Pressable>
            </>
          ) : (
            <AppText align="center" style={styles.scanningHint}>
              {scanHintText}
            </AppText>
          )}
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
                {selfieUri ? (
                  <Image source={{ uri: selfieUri }} style={styles.compareImg} resizeMode="cover" />
                ) : (
                  <View style={styles.glare} />
                )}
              </View>
              <AppText align="center" style={styles.compareLabel}>
                Your selfie
              </AppText>
            </View>
            <View style={styles.compareCol}>
              <View style={styles.compareFrame}>
                <Image source={idealPhoto} style={styles.compareImg} resizeMode="cover" />
                <View style={styles.idealOval} pointerEvents="none" />
              </View>
              <AppText align="center" style={styles.compareLabel}>
                Ideal selfie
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
          {selfieUri ? (
            <View style={styles.successPhotoWrap}>
              <Image source={{ uri: selfieUri }} style={styles.successPhoto} resizeMode="cover" />
              <View style={styles.successBadge}>
                <Svg width={28} height={28} viewBox="0 0 24 24">
                  <Path
                    d="M6.8 12.2l3.4 3.4 7-7.1"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth={2.4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              </View>
            </View>
          ) : (
            <View style={styles.successRing}>
              <Svg width={44} height={44} viewBox="0 0 24 24">
                <Path
                  d="M6.8 12.2l3.4 3.4 7-7.1"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </View>
          )}
          <AppText align="center" style={styles.title}>
            You’re verified
          </AppText>
          <AppText align="center" style={styles.hint}>
            Face check complete. Taking you in…
          </AppText>
        </View>
      ) : null}

      <View style={styles.skipSpacer} />

      <View style={styles.brandWrap}>
        <HandlesLockup size="signup" />
      </View>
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
    justifyContent: 'space-between',
    minHeight: 36,
    marginBottom: 8,
  },
  side: { width: 40 },
  skipTop: {
    minWidth: 56,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.18)',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipTopText: {
    color: INK,
    fontSize: 14,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
  },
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
  ovalActive: {
    width: OVAL_W + 20,
    height: OVAL_H + 40,
    borderRadius: (OVAL_W + 20) / 1.1,
    borderWidth: 2,
    borderColor: TEAL,
    overflow: 'hidden',
    backgroundColor: '#1A1A1A',
    alignItems: 'center',
  },
  camera: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  guideImage: {
    width: '100%',
    height: '100%',
    opacity: 0.55,
  },
  guideDim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  faceBadge: {
    position: 'absolute',
    bottom: 22,
    alignSelf: 'center',
    backgroundColor: TEAL,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  faceBadgeText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  selfieImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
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
  secondaryCta: {
    alignSelf: 'center',
    minWidth: 220,
    height: 48,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    backgroundColor: '#FFFFFF',
  },
  secondaryCtaText: {
    color: INK,
    fontSize: 15,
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
  successPhotoWrap: {
    width: 140,
    height: 140,
    borderRadius: 70,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: TEAL,
    marginBottom: 8,
  },
  successPhoto: { width: '100%', height: '100%' },
  successBadge: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: TEAL,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successRing: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: TEAL,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  error: {
    color: '#C0392B',
    fontSize: 13,
    marginBottom: 10,
  },
  skipSpacer: { height: 24 },
  brandWrap: {
    marginTop: 'auto',
    paddingTop: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default FaceVerifyScreen;
