import React, { useCallback, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { launchImageLibrary } from 'react-native-image-picker';
import ImageCropPicker from 'react-native-image-crop-picker';
import AppLoader from '../AppLoader';
import AppText from '../AppText';
import { IconBack } from '../icons/SvgIcon';
import { BrandFont } from '../../theme/fonts';
import HandlesLockup from './HandlesLockup';

const SCREEN = '#FFFFFF';
const TEAL = '#00ABBB';
const INK = '#1C1C1C';
const MAX_BYTES_NOTE = 2_000_000;
const MAX_PHOTOS = 8;

/**
 * Upload step — multi-select gallery fill + circular DP edit/crop outside controls.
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
  const slots = Array.from({ length: MAX_PHOTOS }, (_, index) => photos[index] || null);
  const progress = stepCount > 0 ? (stepIndex + 1) / stepCount : 0.95;

  const emit = useCallback(
    (next) => {
      onChangePhotos?.(next.slice(0, MAX_PHOTOS));
    },
    [onChangePhotos],
  );

  const validateAsset = (asset) => {
    if (!asset?.uri && !asset?.path) {
      setPickWarning('That file had no image path. Try another photo.');
      return false;
    }
    if (asset.type && !String(asset.type).startsWith('image/') && !asset.mime?.startsWith('image/')) {
      Alert.alert('Invalid file', 'Please choose an image file only.');
      return false;
    }
    const size = asset.fileSize || asset.size;
    if (size && size > MAX_BYTES_NOTE) {
      setPickWarning('Large photo — uploads may take longer (under 1.5 MB is ideal).');
    } else {
      setPickWarning('');
    }
    return true;
  };

  const fillFromUris = (uris, startIndex = 0) => {
    const next = [...slots];
    let cursor = startIndex;
    uris.forEach((uri) => {
      while (cursor < MAX_PHOTOS && next[cursor]) cursor += 1;
      if (cursor >= MAX_PHOTOS) return;
      next[cursor] = uri;
      cursor += 1;
    });
    emit(next);
  };

  /** Pick multiple photos at once and fill empty slots (or replace from startIndex). */
  const pickMultiple = (startIndex = 0) => {
    const emptyCount = slots.filter((s, i) => i >= startIndex && !s).length || 1;
    const limit = Math.max(1, Math.min(MAX_PHOTOS - startIndex, emptyCount === 0 ? MAX_PHOTOS - startIndex : emptyCount));
    launchImageLibrary(
      {
        mediaType: 'photo',
        selectionLimit: limit,
        quality: 0.75,
        maxWidth: 1400,
        maxHeight: 1400,
        includeBase64: false,
      },
      (result) => {
        if (result.didCancel || result.errorCode) return;
        const assets = result.assets || [];
        const uris = [];
        assets.forEach((asset) => {
          if (!validateAsset(asset)) return;
          if (asset.uri) uris.push(asset.uri);
        });
        if (!uris.length) return;
        if (startIndex === 0 && !slots[0] && uris.length === 1) {
          // Single primary: open circular crop immediately.
          openCircleCrop(uris[0], 0);
          return;
        }
        fillFromUris(uris, startIndex);
      },
    );
  };

  const openCircleCrop = async (sourceUri, index = 0) => {
    try {
      const cropped = await ImageCropPicker.openCropper({
        path: sourceUri,
        width: 800,
        height: 800,
        cropping: true,
        cropperCircleOverlay: true,
        compressImageQuality: 0.85,
        mediaType: 'photo',
        cropperToolbarTitle: 'Crop profile photo',
        cropperChooseText: 'Use',
        cropperCancelText: 'Cancel',
      });
      const uri = cropped?.path
        ? cropped.path.startsWith('file://')
          ? cropped.path
          : `file://${cropped.path}`
        : null;
      if (!uri) return;
      const next = [...slots];
      next[index] = uri;
      emit(next);
      setPickWarning('');
    } catch (error) {
      if (String(error?.code || error?.message || '').includes('CANCEL')) return;
      // Fallback: keep original if cropper fails.
      if (sourceUri && !slots[index]) {
        const next = [...slots];
        next[index] = sourceUri;
        emit(next);
      }
    }
  };

  const editDp = async () => {
    try {
      const picked = await ImageCropPicker.openPicker({
        width: 800,
        height: 800,
        cropping: true,
        cropperCircleOverlay: true,
        compressImageQuality: 0.85,
        mediaType: 'photo',
        cropperToolbarTitle: 'Edit profile photo',
        cropperChooseText: 'Use',
        cropperCancelText: 'Cancel',
      });
      const uri = picked?.path
        ? picked.path.startsWith('file://')
          ? picked.path
          : `file://${picked.path}`
        : null;
      if (!uri) return;
      const next = [...slots];
      next[0] = uri;
      emit(next);
      setPickWarning('');
    } catch (error) {
      if (String(error?.code || error?.message || '').includes('CANCEL')) return;
      // If cropper picker fails, fall back to multi gallery.
      pickMultiple(0);
    }
  };

  const cropExistingDp = () => {
    if (!slots[0]) {
      editDp();
      return;
    }
    openCircleCrop(slots[0], 0);
  };

  const onDelete = (index) => {
    const next = [...slots];
    next[index] = null;
    emit(next);
  };

  const onEmptySecondary = () => {
    const firstEmpty = slots.findIndex((s, i) => i > 0 && !s);
    pickMultiple(firstEmpty > 0 ? firstEmpty : 1);
  };

  const filled = slots.filter(Boolean).length;
  const busy = loading;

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
      <AppText align="center" style={styles.subtitle}>
        Up to {MAX_PHOTOS} photos. Your first photo is the primary profile image.
      </AppText>

      {pickWarning ? (
        <AppText align="center" style={styles.warn}>
          {pickWarning}
        </AppText>
      ) : null}

      <View style={styles.stage}>
        <Pressable
          onPress={() => (slots[0] ? cropExistingDp() : editDp())}
          style={styles.primary}
          disabled={busy}
        >
          {slots[0] ? (
            <Image source={{ uri: slots[0] }} style={styles.primaryImage} />
          ) : (
            <AppText style={styles.plus}>+</AppText>
          )}
        </Pressable>

        {/* Actions outside the circle — distinct outline style */}
        <View style={styles.dpActions}>
          <Pressable
            onPress={editDp}
            disabled={busy}
            style={({ pressed }) => [styles.actionOut, styles.actionEdit, { opacity: pressed ? 0.85 : 1 }]}
          >
            <AppText style={styles.actionEditText}>{slots[0] ? 'Edit / Crop' : 'Add DP'}</AppText>
          </Pressable>
          {slots[0] ? (
            <Pressable
              onPress={() => onDelete(0)}
              disabled={busy}
              style={({ pressed }) => [
                styles.actionOut,
                styles.actionDelete,
                { opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <AppText style={styles.actionDeleteText}>Delete</AppText>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.grid}>
          {Array.from({ length: MAX_PHOTOS - 1 }, (_, offset) => {
            const index = offset + 1;
            return (
              <Pressable
                key={index}
                onPress={() => {
                  if (slots[index]) {
                    Alert.alert('Photo', 'Choose an action', [
                      {
                        text: 'Make primary',
                        onPress: () => {
                          const next = [...slots];
                          const [chosen] = next.splice(index, 1);
                          next.unshift(chosen);
                          emit(next.filter(Boolean));
                        },
                      },
                      { text: 'Delete', style: 'destructive', onPress: () => onDelete(index) },
                      { text: 'Cancel', style: 'cancel' },
                    ]);
                  } else onEmptySecondary();
                }}
                style={styles.slot}
                disabled={busy}
              >
                {slots[index] ? (
                  <Image source={{ uri: slots[index] }} style={styles.slotImage} />
                ) : (
                  <AppText style={styles.plus}>+</AppText>
                )}
              </Pressable>
            );
          })}
        </View>

        <Pressable
          onPress={() => pickMultiple(slots[0] ? 1 : 0)}
          disabled={busy || filled >= MAX_PHOTOS}
          style={({ pressed }) => [
            styles.multiBtn,
            { opacity: pressed || busy || filled >= MAX_PHOTOS ? 0.7 : 1 },
          ]}
        >
          <AppText style={styles.multiBtnText}>Add multiple photos</AppText>
        </Pressable>

        {busy ? (
          <View style={styles.uploadingRow}>
            <AppLoader size="small" style={{ padding: 0 }} />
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
    marginTop: 18,
    marginBottom: 6,
    fontSize: 30,
    lineHeight: 36,
    fontFamily: BrandFont.uiBold,
    fontWeight: '600',
    color: INK,
    paddingHorizontal: 4,
    textAlign: 'center',
  },
  subtitle: {
    marginBottom: 10,
    fontSize: 14,
    lineHeight: 18,
    fontFamily: BrandFont.uiRegular,
    color: '#5F5F5F',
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
    paddingVertical: 8,
  },
  primary: {
    alignSelf: 'center',
    width: 156,
    height: 156,
    borderRadius: 78,
    borderWidth: 2,
    borderColor: '#BDBDBD',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  primaryImage: { width: '100%', height: '100%' },
  plus: {
    fontSize: 28,
    color: '#9E9E9E',
    fontWeight: '300',
    lineHeight: 30,
    textAlign: 'center',
  },
  dpActions: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  actionOut: {
    minWidth: 110,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  actionEdit: {
    borderColor: TEAL,
  },
  actionEditText: {
    color: TEAL,
    fontSize: 13,
    fontWeight: '700',
    fontFamily: BrandFont.ui,
  },
  actionDelete: {
    borderColor: '#E4574C',
  },
  actionDeleteText: {
    color: '#E4574C',
    fontSize: 13,
    fontWeight: '700',
    fontFamily: BrandFont.ui,
  },
  grid: {
    marginTop: 22,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: 12,
    width: '100%',
    maxWidth: 340,
  },
  slot: {
    width: 72,
    height: 72,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#BDBDBD',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  slotImage: { width: '100%', height: '100%' },
  multiBtn: {
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(0,171,187,0.12)',
  },
  multiBtnText: {
    color: TEAL,
    fontWeight: '700',
    fontSize: 13,
    fontFamily: BrandFont.ui,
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
