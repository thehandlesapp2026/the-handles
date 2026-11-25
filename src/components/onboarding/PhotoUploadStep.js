import React from 'react';
import {
  Image,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import AppText from '../AppText';
import { IconBack } from '../icons/SvgIcon';
import HandlesLockup from './HandlesLockup';

const SCREEN = '#F3F3F3';
const TEAL = '#00ABBB';
const INK = '#1C1C1C';

/**
 * Figma “Upload your Image” — 1 primary circle + 3 face/gallery slots.
 */
const PhotoUploadStep = ({
  photos = [],
  onChangePhotos,
  stepIndex = 0,
  stepCount = 0,
  onBack,
  onContinue,
  continueLabel = 'Upload',
  canContinue = true,
  loading = false,
  showProgress = true,
}) => {
  const insets = useSafeAreaInsets();
  const slots = [photos[0] || null, photos[1] || null, photos[2] || null, photos[3] || null];
  const progress = stepCount > 0 ? (stepIndex + 1) / stepCount : 0.95;

  const pick = (index, fromCamera) => {
    const launcher = fromCamera ? launchCamera : launchImageLibrary;
    launcher(
      {
        mediaType: 'photo',
        cameraType: 'front',
        selectionLimit: 1,
        quality: 0.7,
        maxWidth: 1200,
        maxHeight: 1200,
        includeBase64: false,
      },
      (result) => {
        if (result.didCancel || result.errorCode) return;
        const uri = result.assets?.[0]?.uri;
        if (!uri) return;
        const next = [...slots];
        next[index] = uri;
        onChangePhotos?.(next.filter(Boolean).length ? next : [uri]);
      },
    );
  };

  const chooseSource = (index) => {
    // Camera first for “show faces”, gallery also available via long-press alternate.
    pick(index, index === 0);
  };

  const filled = slots.filter(Boolean).length;

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom + 16 }]}>
      <StatusBar barStyle="dark-content" backgroundColor={SCREEN} />
      <View style={styles.topBar}>
        <Pressable onPress={onBack} hitSlop={12} style={styles.side}>
          <IconBack color={INK} size={22} />
        </Pressable>
        <View style={styles.brand} pointerEvents="none">
          <HandlesLockup />
        </View>
        <View style={styles.side} />
      </View>

      {showProgress ? (
        <View style={styles.progressRow}>
          <View style={styles.rail}>
            <View style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]} />
          </View>
          <AppText style={styles.percent}>{`${Math.round(progress * 100)}%`}</AppText>
        </View>
      ) : null}

      <AppText align="center" style={styles.title}>
        Upload your Image.
      </AppText>
      <AppText align="center" style={styles.subtitle}>
        Add a clear face photo — camera or gallery. You can add more shots below.
      </AppText>

      <Pressable onPress={() => chooseSource(0)} style={styles.primary}>
        {slots[0] ? (
          <Image source={{ uri: slots[0] }} style={styles.primaryImage} />
        ) : (
          <AppText style={styles.plus}>+</AppText>
        )}
      </Pressable>
      <Pressable onPress={() => pick(0, false)} style={styles.altLink}>
        <AppText style={styles.altText}>Choose from gallery</AppText>
      </Pressable>

      <View style={styles.row}>
        {[1, 2, 3].map((index) => (
          <Pressable key={index} onPress={() => pick(index, false)} style={styles.slot}>
            {slots[index] ? (
              <Image source={{ uri: slots[index] }} style={styles.slotImage} />
            ) : (
              <AppText style={styles.plusSmall}>+</AppText>
            )}
          </Pressable>
        ))}
      </View>

      <Pressable
        disabled={!filled || loading}
        onPress={onContinue}
        style={({ pressed }) => [
          styles.cta,
          filled && !loading ? styles.ctaOn : styles.ctaOff,
          { opacity: pressed && filled ? 0.88 : 1 },
        ]}
      >
        <AppText
          align="center"
          style={[styles.ctaText, filled && !loading ? styles.ctaTextOn : styles.ctaTextOff]}
        >
          {loading ? 'Saving…' : continueLabel}
        </AppText>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: SCREEN,
    paddingHorizontal: 24,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    marginTop: 4,
  },
  side: { width: 48, height: 40, justifyContent: 'center' },
  brand: {
    position: 'absolute',
    left: 48,
    right: 48,
    alignItems: 'center',
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
  },
  rail: {
    flex: 1,
    height: 6,
    borderRadius: 999,
    backgroundColor: '#D9D9D9',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: TEAL,
    borderRadius: 999,
  },
  percent: {
    fontSize: 12,
    color: '#424242',
    minWidth: 36,
    textAlign: 'right',
  },
  title: {
    marginTop: 36,
    fontSize: 28,
    fontWeight: '700',
    color: INK,
  },
  subtitle: {
    marginTop: 8,
    marginBottom: 28,
    fontSize: 14,
    lineHeight: 20,
    color: '#5F5F5F',
  },
  primary: {
    alignSelf: 'center',
    width: 168,
    height: 168,
    borderRadius: 84,
    borderWidth: 2,
    borderColor: '#BDBDBD',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  primaryImage: { width: '100%', height: '100%' },
  plus: { fontSize: 42, color: '#9E9E9E', fontWeight: '300' },
  altLink: { alignSelf: 'center', marginTop: 10, padding: 6 },
  altText: { color: TEAL, fontWeight: '600', fontSize: 14 },
  row: {
    marginTop: 28,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  slot: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#BDBDBD',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  slotImage: { width: '100%', height: '100%' },
  plusSmall: { fontSize: 28, color: '#9E9E9E', fontWeight: '300' },
  cta: {
    marginTop: 'auto',
    height: 59,
    borderRadius: 55,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaOn: { backgroundColor: INK },
  ctaOff: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#C7C7C7',
  },
  ctaText: { fontSize: 18, fontWeight: '600' },
  ctaTextOn: { color: '#FFFFFF' },
  ctaTextOff: { color: INK },
});

export default PhotoUploadStep;
