import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { launchImageLibrary } from 'react-native-image-picker';
import AppText from '../AppText';
import { IconBack } from '../icons/SvgIcon';
import { BrandFont } from '../../theme/fonts';
import HandlesLockup from './HandlesLockup';

const SCREEN = '#FFFFFF';
const TEAL = '#00ABBB';
const INK = '#1C1C1C';
const MAX_BYTES_NOTE = 1_500_000;

/**
 * Figma “Upload your Image” — 1 primary circle + 3 smaller slots.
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
  const [pickWarning, setPickWarning] = useState('');
  const slots = [photos[0] || null, photos[1] || null, photos[2] || null, photos[3] || null];
  const progress = stepCount > 0 ? (stepIndex + 1) / stepCount : 0.95;

  const emit = useCallback(
    (next) => {
      onChangePhotos?.(next);
    },
    [onChangePhotos],
  );

  const validateAsset = (asset) => {
    if (!asset?.uri) {
      setPickWarning('That file had no image path. Try another photo.');
      return false;
    }
    if (asset.type && !String(asset.type).startsWith('image/')) {
      Alert.alert('Invalid file', 'Please choose an image file only.');
      return false;
    }
    if (asset.fileSize && asset.fileSize > MAX_BYTES_NOTE) {
      setPickWarning('Large photo — uploads may take longer (under 1.5 MB is ideal).');
    } else {
      setPickWarning('');
    }
    return true;
  };

  const pick = (index) => {
    launchImageLibrary(
      {
        mediaType: 'photo',
        selectionLimit: 1,
        quality: 0.7,
        maxWidth: 1200,
        maxHeight: 1200,
        includeBase64: false,
      },
      (result) => {
        if (result.didCancel || result.errorCode) return;
        const asset = result.assets?.[0];
        if (!validateAsset(asset)) return;
        const uri = asset.uri;
        const next = [...slots];
        next[index] = uri;
        emit(next);
      },
    );
  };

  const onDelete = (index) => {
    const next = [...slots];
    next[index] = null;
    emit(next);
  };

  // Direct gallery pick — no Camera/Gallery/Cancel chooser dialog.
  const onReplace = (index) => pick(index);

  const onEmptyPress = (index) => pick(index);

  const filled = slots.filter(Boolean).length;
  const busy = loading;

  const renderSlotOverlay = (index, large) => (
    <View style={[styles.slotOverlay, large && styles.slotOverlayLarge]} pointerEvents="box-none">
      <Pressable
        onPress={() => onReplace(index)}
        style={({ pressed }) => [styles.overlayBtn, { opacity: pressed ? 0.85 : 1 }]}
      >
        <AppText style={styles.overlayBtnText}>Replace</AppText>
      </Pressable>
      <Pressable
        onPress={() => onDelete(index)}
        style={({ pressed }) => [styles.overlayBtn, styles.overlayBtnDanger, { opacity: pressed ? 0.85 : 1 }]}
      >
        <AppText style={styles.overlayBtnText}>Delete</AppText>
      </Pressable>
    </View>
  );

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom + 16 }]}>
      <StatusBar barStyle="dark-content" backgroundColor={SCREEN} />
      <View style={styles.topBar}>
        <Pressable onPress={onBack} hitSlop={12} style={styles.side} disabled={busy}>
          <IconBack color={INK} size={22} />
        </Pressable>
        <View style={styles.brand} pointerEvents="none">
          <HandlesLockup size="signup" />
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

      <AppText
        align="center"
        style={styles.title}
        numberOfLines={2}
        adjustsFontSizeToFit
        minimumFontScale={0.85}
      >
        Upload your image
      </AppText>

      {pickWarning ? (
        <AppText align="center" style={styles.warn}>
          {pickWarning}
        </AppText>
      ) : null}

      <View style={styles.stage}>
        <Pressable
          onPress={() => (slots[0] ? onReplace(0) : onEmptyPress(0))}
          style={styles.primary}
          disabled={busy}
        >
          {slots[0] ? (
            <>
              <Image source={{ uri: slots[0] }} style={styles.primaryImage} />
              {renderSlotOverlay(0, true)}
            </>
          ) : (
            <AppText style={styles.plus}>+</AppText>
          )}
        </Pressable>

        <View style={styles.row}>
          {[1, 2, 3].map((index) => (
            <Pressable
              key={index}
              onPress={() => (slots[index] ? onReplace(index) : onEmptyPress(index))}
              style={styles.slot}
              disabled={busy}
            >
              {slots[index] ? (
                <>
                  <Image source={{ uri: slots[index] }} style={styles.slotImage} />
                  {renderSlotOverlay(index, false)}
                </>
              ) : (
                <AppText style={styles.plusSmall}>+</AppText>
              )}
            </Pressable>
          ))}
        </View>

        {busy ? (
          <View style={styles.uploadingRow}>
            <ActivityIndicator color={TEAL} />
            <AppText style={styles.uploadingText}>Uploading photos…</AppText>
          </View>
        ) : null}
      </View>

      <Pressable
        disabled={!filled || busy || !canContinue}
        onPress={onContinue}
        style={({ pressed }) => [
          styles.cta,
          filled && !busy ? styles.ctaOn : styles.ctaOff,
          { opacity: pressed && filled && !busy ? 0.88 : 1 },
        ]}
      >
        <AppText
          align="center"
          style={[styles.ctaText, filled && !busy ? styles.ctaTextOn : styles.ctaTextOff]}
        >
          {busy ? 'Uploading…' : continueLabel}
        </AppText>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFFFFF',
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
    marginTop: 28,
    marginBottom: 8,
    fontSize: 34,
    lineHeight: 41,
    fontFamily: BrandFont.uiBold,
    fontWeight: '600',
    color: INK,
    paddingHorizontal: 4,
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 8,
    marginBottom: 22,
    fontSize: 16,
    lineHeight: 19,
    fontFamily: BrandFont.uiRegular,
    fontWeight: '400',
    color: '#5F5F5F',
    letterSpacing: -0.06 * 16,
    textAlign: 'center',
  },
  warn: {
    marginBottom: 8,
    fontSize: 12,
    color: '#B25E00',
    lineHeight: 16,
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  primary: {
    alignSelf: 'center',
    width: 172,
    height: 172,
    borderRadius: 86,
    borderWidth: 2,
    borderColor: '#BDBDBD',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  primaryImage: { width: '100%', height: '100%' },
  plus: { fontSize: 42, color: '#9E9E9E', fontWeight: '300' },
  row: {
    marginTop: 24,
    flexDirection: 'row',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: 14,
    width: '100%',
    maxWidth: 320,
  },
  slot: {
    width: 88,
    height: 88,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#BDBDBD',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  slotImage: { width: '100%', height: '100%' },
  plusSmall: { fontSize: 26, color: '#9E9E9E', fontWeight: '300' },
  slotOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.42)',
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 6,
    paddingBottom: 8,
    paddingHorizontal: 4,
  },
  slotOverlayLarge: {
    paddingBottom: 14,
    gap: 10,
  },
  overlayBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: TEAL,
  },
  overlayBtnDanger: {
    backgroundColor: 'rgba(228, 87, 76, 0.95)',
  },
  overlayBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  uploadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 16,
  },
  uploadingText: {
    fontSize: 14,
    color: '#5F5F5F',
  },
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