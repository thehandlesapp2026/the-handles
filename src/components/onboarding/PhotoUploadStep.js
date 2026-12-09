import React, { useCallback, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { launchImageLibrary } from 'react-native-image-picker';
import ImageCropPicker from 'react-native-image-crop-picker';
import ImageResizer from '@bam.tech/react-native-image-resizer';
import AppLoader from '../AppLoader';
import AppText from '../AppText';
import { IconBack } from '../icons/SvgIcon';
import { BrandFont } from '../../theme/fonts';
import HandlesLockup from './HandlesLockup';
import { showAppAlert } from '../AppAlertHost';

const SCREEN = '#FFFFFF';
const TEAL = '#00ABBB';
const INK = '#1C1C1C';
const MAX_BYTES_NOTE = 2_000_000;
const MAX_PHOTOS = 6;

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
      showAppAlert('Invalid file', 'Please choose an image file only.');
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
    const emptyFromStart = slots.filter((s, i) => i >= startIndex && !s).length;
    // Secondary + should always allow multi-select for remaining empty slots.
    const limit = Math.max(1, emptyFromStart || MAX_PHOTOS - startIndex);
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
        enableRotationGesture: true,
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
        enableRotationGesture: true,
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

  const [rotating, setRotating] = useState(false);
  const [actionIndex, setActionIndex] = useState(null);
  const closeActions = () => setActionIndex(null);

  const makePrimary = (index) => {
    const next = [...slots];
    const [chosen] = next.splice(index, 1);
    next.unshift(chosen);
    emit(next.filter(Boolean));
  };

  /** One tap = rotate 90° clockwise (uCrop's Rotate tab only exposes a drag wheel). */
  const rotatePhoto = async (index) => {
    const uri = slots[index];
    if (!uri || rotating) return;
    setRotating(true);
    try {
      const out = await ImageResizer.createResizedImage(uri, 1400, 1400, 'JPEG', 90, 90);
      if (!out?.uri) return;
      const next = [...slots];
      next[index] = out.uri.startsWith('file://') ? out.uri : `file://${out.path || out.uri}`;
      emit(next);
    } catch {
      setPickWarning('Could not rotate that photo. Try again.');
    } finally {
      setRotating(false);
    }
  };

  const onDelete = (index) => {
    const next = [...slots];
    next[index] = null;
    emit(next);
  };

  /** Empty secondary + opens multi-select and fills remaining empty slots. */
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
      {/* <AppText align="center" style={styles.subtitle}>
        Add several photos at once from the + tiles. Crop your main photo as a circle.
      </AppText> */}

      {pickWarning ? (
        <AppText align="center" style={styles.warn}>
          {pickWarning}
        </AppText>
      ) : null}

      <View style={styles.stage}>
        <View style={styles.primaryWrap}>
          <Pressable
            onPress={() => (slots[0] ? cropExistingDp() : editDp())}
            style={styles.primary}
            disabled={busy}
            accessibilityLabel={slots[0] ? 'Profile photo' : 'Add profile photo'}
          >
            {slots[0] ? (
              <Image source={{ uri: slots[0] }} style={styles.primaryImage} />
            ) : (
              <AppText style={styles.plus}>+</AppText>
            )}
          </Pressable>
          {slots[0] ? (
            <Pressable
              onPress={editDp}
              disabled={busy}
              style={styles.editBadge}
              hitSlop={8}
              accessibilityLabel="Change profile photo"
            >
              <AppText style={styles.editBadgeText}>✎</AppText>
            </Pressable>
          ) : null}
          {slots[0] ? (
            <Pressable
              onPress={() => rotatePhoto(0)}
              disabled={busy || rotating}
              style={[styles.editBadge, styles.rotateBadge]}
              hitSlop={8}
              accessibilityLabel="Rotate profile photo"
            >
              {rotating ? (
                <AppLoader size="small" style={{ padding: 0 }} />
              ) : (
                <AppText style={styles.rotateBadgeText}>↻</AppText>
              )}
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
                  if (slots[index]) setActionIndex(index);
                  else onEmptySecondary();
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

      <Modal
        transparent
        visible={actionIndex != null}
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeActions}
      >
        <Pressable style={styles.sheetBackdrop} onPress={closeActions}>
          <Pressable
            onPress={(event) => event.stopPropagation()}
            style={[styles.sheet, { paddingBottom: insets.bottom + 18 }]}
          >
            <View style={styles.sheetHandle} />
            {actionIndex != null && slots[actionIndex] ? (
              <Image source={{ uri: slots[actionIndex] }} style={styles.sheetThumb} />
            ) : null}
            <AppText align="center" style={styles.sheetTitle}>
              Photo
            </AppText>
            <AppText align="center" style={styles.sheetSubtitle}>
              Choose an action
            </AppText>

            {[
              { key: 'primary', label: 'Make primary', run: makePrimary },
              { key: 'rotate', label: 'Rotate', run: rotatePhoto },
              { key: 'delete', label: 'Delete', run: onDelete, danger: true },
            ].map((action) => (
              <Pressable
                key={action.key}
                onPress={() => {
                  const index = actionIndex;
                  closeActions();
                  if (index != null) action.run(index);
                }}
                style={({ pressed }) => [
                  styles.sheetBtn,
                  action.danger ? styles.sheetBtnDanger : styles.sheetBtnPlain,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <AppText
                  align="center"
                  style={[styles.sheetBtnText, action.danger && styles.sheetBtnTextDanger]}
                >
                  {action.label}
                </AppText>
              </Pressable>
            ))}

            <Pressable onPress={closeActions} style={styles.sheetCancel} hitSlop={8}>
              <AppText align="center" style={styles.sheetCancelText}>
                Cancel
              </AppText>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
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
  primaryWrap: {
    alignSelf: 'center',
    width: 156,
    height: 156,
    marginBottom: 8,
  },
  primary: {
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
  editBadge: {
    position: 'absolute',
    right: 2,
    top: 2,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    elevation: 2,
  },
  rotateBadge: {
    top: undefined,
    bottom: 2,
  },
  rotateBadgeText: {
    fontSize: 17,
    color: INK,
    lineHeight: 19,
    fontWeight: '700',
  },
  editBadgeText: {
    fontSize: 14,
    color: INK,
    lineHeight: 16,
  },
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
    // Exactly 3 slots per row → 3 on top, 2 centered below.
    width: 3 * 84 + 2 * 12,
  },
  slot: {
    width: 84,
    height: 84,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#BDBDBD',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  slotImage: { width: '100%', height: '100%' },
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
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 10,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D9D9D9',
    marginBottom: 16,
  },
  sheetThumb: {
    alignSelf: 'center',
    width: 72,
    height: 72,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: TEAL,
    marginBottom: 12,
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: INK,
    fontFamily: BrandFont.ui,
  },
  sheetSubtitle: {
    fontSize: 14,
    color: '#6B6B6B',
    marginTop: 4,
    marginBottom: 18,
  },
  sheetBtn: {
    height: 52,
    borderRadius: 55,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  sheetBtnPlain: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: INK,
  },
  sheetBtnDanger: {
    backgroundColor: '#FFF1F2',
    borderWidth: 2,
    borderColor: '#FF2D55',
  },
  sheetBtnText: { fontSize: 16, fontWeight: '600', color: INK },
  sheetBtnTextDanger: { color: '#FF2D55' },
  sheetCancel: { paddingVertical: 12, marginTop: 2 },
  sheetCancelText: { fontSize: 15, fontWeight: '600', color: TEAL },
});

export default PhotoUploadStep;
