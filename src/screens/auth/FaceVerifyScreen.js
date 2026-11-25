import React, { useEffect, useRef, useState } from 'react';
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
import { launchCamera } from 'react-native-image-picker';
import AppText from '../../components/AppText';
import AppToast from '../../components/AppToast';
import { IconBack } from '../../components/icons/SvgIcon';
import { skipFace, verifyFace } from '../../services/accountService';

const TEAL = '#00ABBB';
const INK = '#1C1C1C';
const SCAN_MS = 4500;

const FaceVerifyScreen = ({ navigation, onDone, onSkip, required = false }) => {
  const insets = useSafeAreaInsets();
  const scanLine = useRef(new Animated.Value(0)).current;
  const [stage, setStage] = useState('intro'); // intro | scanning | success
  const [loading, setLoading] = useState(false);
  const [previewUri, setPreviewUri] = useState(null);
  const [toast, setToast] = useState({ visible: false, title: '', message: '' });
  const mustVerify = Boolean(required || onDone);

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
          duration: 1200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(scanLine, {
          toValue: 0,
          duration: 1200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [scanLine, stage]);

  const finish = () => {
    if (onDone) {
      onDone();
      return;
    }
    navigation.goBack();
  };

  const skip = async () => {
    if (mustVerify) {
      setToast({
        visible: true,
        title: 'Face check required',
        message: 'Complete the short face video before opening Home.',
      });
      return;
    }
    setLoading(true);
    try {
      await skipFace();
      if (onSkip) onSkip();
      else navigation.goBack();
    } catch (error) {
      setToast({
        visible: true,
        title: 'Could not skip',
        message: error?.response?.data?.message || error?.message || 'Try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  const capturePhoto = () =>
    new Promise((resolve, reject) => {
      launchCamera(
        {
          mediaType: 'photo',
          cameraType: 'front',
          includeBase64: true,
          saveToPhotos: false,
          quality: 0.55,
          maxWidth: 900,
          maxHeight: 900,
        },
        (result) => {
          if (result.didCancel) {
            reject(new Error('cancelled'));
            return;
          }
          if (result.errorCode) {
            reject(new Error(result.errorMessage || 'Camera unavailable'));
            return;
          }
          const asset = result.assets?.[0];
          if (!asset?.base64) {
            reject(new Error('No photo captured'));
            return;
          }
          resolve(asset);
        },
      );
    });

  const recordLifeVideo = () =>
    new Promise((resolve, reject) => {
      launchCamera(
        {
          mediaType: 'video',
          cameraType: 'front',
          videoQuality: 'low',
          durationLimit: 5,
          saveToPhotos: false,
        },
        (result) => {
          if (result.didCancel) {
            reject(new Error('cancelled'));
            return;
          }
          if (result.errorCode) {
            reject(new Error(result.errorMessage || 'Camera unavailable'));
            return;
          }
          resolve(result.assets?.[0] || null);
        },
      );
    });

  const startLifeTest = async () => {
    setLoading(true);
    try {
      // Free 4–5s front-camera life video, then a still for server face check.
      await recordLifeVideo();
      const photo = await capturePhoto();
      setPreviewUri(photo.uri || null);
      setStage('scanning');
      setLoading(false);

      await new Promise((r) => setTimeout(r, SCAN_MS));
      await verifyFace({ imageBase64: photo.base64, consent: true });
      setStage('success');
    } catch (error) {
      setStage('intro');
      if (error?.message === 'cancelled') {
        setToast({
          visible: true,
          title: 'Scan cancelled',
          message: 'Start again when you are ready. The life video takes about 5 seconds.',
        });
      } else {
        setToast({
          visible: true,
          title: 'Not verified',
          message:
            error?.response?.data?.message ||
            error?.message ||
            'Keep your face uncovered with good lighting and try again.',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  if (stage === 'scanning') {
    const translateY = scanLine.interpolate({
      inputRange: [0, 1],
      outputRange: [24, 220],
    });
    return (
      <View style={[styles.root, { paddingTop: insets.top }]}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <View style={styles.scanHeader}>
          <AppText style={styles.scanTitle}>Face detection</AppText>
          <Pressable onPress={() => setStage('intro')} hitSlop={12} style={styles.closeBtn}>
            <AppText style={styles.closeX}>✕</AppText>
          </Pressable>
        </View>

        <View style={styles.viewfinder}>
          {previewUri ? (
            <Image source={{ uri: previewUri }} style={styles.preview} />
          ) : (
            <View style={styles.previewPlaceholder} />
          )}
          <Animated.View style={[styles.liveScanLine, { transform: [{ translateY }] }]} />
          <View style={[styles.corner, styles.tl]} />
          <View style={[styles.corner, styles.tr]} />
          <View style={[styles.corner, styles.bl]} />
          <View style={[styles.corner, styles.br]} />
        </View>

        <AppText align="center" style={styles.scanningLabel}>
          Scanning your face.
        </AppText>
        <AppText align="center" style={styles.scanningHint}>
          Please keep your face centered on the screen and facing forward.
        </AppText>
      </View>
    );
  }

  if (stage === 'success') {
    return (
      <View
        style={[
          styles.root,
          styles.successRoot,
          { paddingTop: insets.top, paddingBottom: insets.bottom + 18 },
        ]}
      >
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <View style={styles.scanHeader}>
          <AppText style={styles.scanTitle}>Face detection</AppText>
          <Pressable onPress={finish} hitSlop={12} style={styles.closeBtn}>
            <AppText style={styles.closeX}>✕</AppText>
          </Pressable>
        </View>

        <View style={styles.successBody}>
          <View style={styles.avatarWrap}>
            {previewUri ? (
              <Image source={{ uri: previewUri }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarPlaceholder]} />
            )}
            <View style={styles.checkBadge}>
              <AppText style={styles.checkMark}>✓</AppText>
            </View>
          </View>
          <AppText align="center" style={styles.successTitle}>
            Identity Verified.
          </AppText>
          <AppText align="center" style={styles.successCopy}>
            Your smile just unlocked a world of possibilities. You’re officially you, and that’s
            awesome!
          </AppText>
        </View>

        <Pressable
          onPress={finish}
          style={({ pressed }) => [styles.tealCta, { opacity: pressed ? 0.88 : 1 }]}
        >
          <AppText align="center" style={styles.tealCtaText}>
            Continue
          </AppText>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom + 18 }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.topBar}>
        {mustVerify ? (
          <View style={styles.sideSlot} />
        ) : (
          <Pressable onPress={() => navigation.goBack()} hitSlop={12} style={styles.sideSlot}>
            <IconBack color={INK} size={22} />
          </Pressable>
        )}
        <View style={styles.sideSlot} />
      </View>

      <AppText style={styles.introTitle}>Life face detection</AppText>
      <AppText style={styles.introSubtitle}>Scan your face to verify your identity.</AppText>

      <View style={styles.heroCard}>
        <Image
          source={require('../../assets/face/face-verify-guide.jpg')}
          style={styles.heroPhoto}
          resizeMode="cover"
        />
        <View style={styles.heroOval} pointerEvents="none" />
        <View style={styles.scanLine} />
        <AppText style={styles.heroHint}>Align your face like this</AppText>
      </View>

      <View style={styles.tips}>
        <View style={styles.tip}>
          <View style={styles.tipIcon}>
            <AppText style={styles.tipIconText}>◌</AppText>
          </View>
          <AppText style={styles.tipLabel}>Uncovered face.</AppText>
        </View>
        <View style={styles.tip}>
          <View style={styles.tipIcon}>
            <AppText style={styles.tipIconText}>☀</AppText>
          </View>
          <AppText style={styles.tipLabel}>Good lighting.</AppText>
        </View>
      </View>

      <View style={styles.footer}>
        <Pressable
          disabled={loading}
          onPress={startLifeTest}
          style={({ pressed }) => [
            styles.tealCta,
            { opacity: loading ? 0.5 : pressed ? 0.88 : 1 },
          ]}
        >
          <AppText align="center" style={styles.tealCtaText}>
            {loading ? 'Opening camera…' : 'Start life test.'}
          </AppText>
        </Pressable>
        <AppText align="center" style={styles.autoNote}>
          Free face video (~4–5 sec). We automatically detect the face.
        </AppText>
        {mustVerify ? null : (
          <Pressable disabled={loading} onPress={skip} style={styles.skip}>
            <AppText align="center" style={styles.skipText}>
              Skip for now
            </AppText>
          </Pressable>
        )}
      </View>

      <AppToast
        visible={toast.visible}
        title={toast.title}
        message={toast.message}
        onClose={() => setToast((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
  },
  successRoot: {
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 40,
    marginBottom: 8,
  },
  sideSlot: {
    width: 40,
    height: 40,
    justifyContent: 'center',
  },
  introTitle: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    color: INK,
    marginTop: 8,
  },
  introSubtitle: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 20,
    color: '#5F5F5F',
  },
  heroCard: {
    marginTop: 28,
    alignSelf: 'center',
    width: '86%',
    aspectRatio: 1,
    borderRadius: 28,
    backgroundColor: '#F3F6F7',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  heroPhoto: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  heroOval: {
    width: '62%',
    aspectRatio: 3 / 4,
    borderRadius: 999,
    borderWidth: 3,
    borderColor: TEAL,
    backgroundColor: 'transparent',
  },
  heroHint: {
    position: 'absolute',
    bottom: 14,
    left: 12,
    right: 12,
    textAlign: 'center',
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    textShadowColor: 'rgba(0,0,0,0.55)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  scanLine: {
    position: 'absolute',
    left: '18%',
    right: '18%',
    height: 3,
    borderRadius: 2,
    backgroundColor: TEAL,
    top: '48%',
    opacity: 0.9,
  },
  tips: {
    marginTop: 28,
    flexDirection: 'row',
    justifyContent: 'space-evenly',
  },
  tip: {
    alignItems: 'center',
    gap: 8,
  },
  tipIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EEF7F8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipIconText: {
    fontSize: 20,
    color: TEAL,
  },
  tipLabel: {
    fontSize: 13,
    color: '#5F5F5F',
    fontWeight: '500',
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 24,
  },
  tealCta: {
    height: 56,
    borderRadius: 16,
    backgroundColor: TEAL,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tealCtaText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
  autoNote: {
    marginTop: 12,
    fontSize: 13,
    color: '#8A8A8A',
  },
  skip: {
    marginTop: 14,
    paddingVertical: 8,
  },
  skipText: {
    color: '#8A8A8A',
    fontSize: 14,
  },
  scanHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    marginBottom: 12,
  },
  scanTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: INK,
  },
  closeBtn: {
    position: 'absolute',
    right: 0,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeX: {
    fontSize: 20,
    color: INK,
  },
  viewfinder: {
    alignSelf: 'center',
    width: '92%',
    aspectRatio: 3 / 4,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#111',
  },
  preview: {
    width: '100%',
    height: '100%',
  },
  previewPlaceholder: {
    flex: 1,
    backgroundColor: '#1E212D',
  },
  liveScanLine: {
    position: 'absolute',
    left: 18,
    right: 18,
    height: 3,
    borderRadius: 2,
    backgroundColor: TEAL,
  },
  corner: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderColor: '#FFFFFF',
  },
  tl: { top: 14, left: 14, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 8 },
  tr: { top: 14, right: 14, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 8 },
  bl: { bottom: 14, left: 14, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 8 },
  br: { bottom: 14, right: 14, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 8 },
  scanningLabel: {
    marginTop: 22,
    fontSize: 22,
    fontWeight: '700',
    color: INK,
  },
  scanningHint: {
    marginTop: 10,
    fontSize: 14,
    lineHeight: 20,
    color: '#5F5F5F',
    paddingHorizontal: 12,
  },
  successBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  avatarWrap: {
    width: 148,
    height: 148,
    marginBottom: 28,
  },
  avatar: {
    width: 148,
    height: 148,
    borderRadius: 74,
    backgroundColor: '#E8EEF0',
  },
  avatarPlaceholder: {
    backgroundColor: '#D9E4E7',
  },
  checkBadge: {
    position: 'absolute',
    right: 4,
    top: 4,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#22C55E',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  checkMark: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  successTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: INK,
    marginBottom: 12,
  },
  successCopy: {
    fontSize: 15,
    lineHeight: 22,
    color: '#5F5F5F',
    paddingHorizontal: 8,
  },
});

export default FaceVerifyScreen;
