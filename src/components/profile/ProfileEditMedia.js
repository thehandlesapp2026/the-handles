import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import AppLoader from '../AppLoader';
import AppText from '../AppText';
import ProfileVideoCard from './ProfileVideoCard';
import ProfileVoicePromptCard from './ProfileVoicePromptCard';
import { showAppAlert } from '../AppAlertHost';
import {
  cancelRecording,
  fileUriToDataUrl,
  formatClock,
  startRecording,
  stopRecording,
} from '../../services/chatAudioSession';
import { videoFileToDataUrl } from '../../services/profileMediaFile';
import {
  deleteProfileVideo,
  deleteProfileVoicePrompt,
  uploadProfileVideo,
  uploadProfileVoicePrompt,
} from '../../services/profileService';
import { IconMic, IconVideo } from '../icons/SvgIcon';
import { ACCENT, CANVAS, INK, INK_LINE, INK_MUTED } from '../../theme/brand';
import { BrandFont } from '../../theme/fonts';

const VOICE_TITLE = 'Hear my voice';

const SECTION_CARD_BORDER = 'rgba(0,0,0,0.08)';

const MediaTile = ({ icon, label, status, onPress, busy }) => (
  <Pressable
    onPress={onPress}
    disabled={busy}
    style={({ pressed }) => [styles.mediaTile, pressed && { opacity: 0.92 }]}
  >
    <View style={styles.iconCircle}>
      {busy ? <AppLoader size="small" style={{ padding: 0 }} /> : icon}
    </View>
    <AppText style={styles.tileLabel}>{label}</AppText>
    <AppText color={INK_MUTED} style={styles.tileStatus} numberOfLines={1}>
      {status}
    </AppText>
  </Pressable>
);

const ProfileEditMedia = ({
  videoUrl,
  videoPoster,
  voiceUrl,
  voiceDuration,
  voiceTitle,
  profilePhotoUrl,
  onProfileUpdated,
}) => {
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState('');
  const [sheet, setSheet] = useState(null);
  const [recording, setRecording] = useState(false);
  const [recordMs, setRecordMs] = useState(0);
  const [previewPath, setPreviewPath] = useState('');
  const [previewMs, setPreviewMs] = useState(0);
  const [previewVideo, setPreviewVideo] = useState(false);

  const closeSheet = () => {
    setSheet(null);
    setPreviewVideo(false);
  };

  const pickVideo = async (fromCamera) => {
    closeSheet();
    setBusy('video');
    try {
      const result = fromCamera
        ? await launchCamera({
            mediaType: 'video',
            durationLimit: 30,
            videoQuality: 'medium',
          })
        : await launchImageLibrary({
            mediaType: 'video',
            selectionLimit: 1,
            videoQuality: 'medium',
          });
      if (result.didCancel) return;
      const asset = result.assets?.[0];
      if (!asset?.uri) throw new Error('No video selected');
      const dataUrl = await videoFileToDataUrl(asset.uri);
      const payload = await uploadProfileVideo(dataUrl);
      onProfileUpdated?.(payload?.profile);
      showAppAlert('Video added', 'Your profile video is live for matches.');
    } catch (error) {
      showAppAlert(
        'Video not saved',
        error?.response?.data?.message || error?.message || 'Try again.',
      );
    } finally {
      setBusy('');
    }
  };

  const pickVoiceFile = async () => {
    closeSheet();
    setBusy('voice');
    try {
      const result = await launchImageLibrary({
        mediaType: 'mixed',
        selectionLimit: 1,
      });
      if (result.didCancel) return;
      const asset = result.assets?.[0];
      if (!asset?.uri) throw new Error('No audio selected');
      const dataUrl = await fileUriToDataUrl(asset.uri, {
        mime: asset.type || 'audio/mp4',
      });
      const duration = Math.max(0.5, Number(asset.duration) || 12);
      const payload = await uploadProfileVoicePrompt({
        audioBase64: dataUrl,
        audioDuration: duration,
        audioFormat: 'm4a',
        title: VOICE_TITLE,
      });
      onProfileUpdated?.(payload?.profile);
    } catch (error) {
      showAppAlert(
        'Voice not saved',
        error?.response?.data?.message || error?.message || 'Try again.',
      );
    } finally {
      setBusy('');
    }
  };

  const removeVideo = async () => {
    closeSheet();
    setBusy('video');
    try {
      const payload = await deleteProfileVideo();
      onProfileUpdated?.(payload?.profile);
    } catch (error) {
      showAppAlert('Could not remove', error?.response?.data?.message || 'Try again.');
    } finally {
      setBusy('');
    }
  };

  const startVoice = async () => {
    closeSheet();
    try {
      setRecording(true);
      setRecordMs(0);
      setPreviewPath('');
      await startRecording(({ position }) => {
        if (Number.isFinite(Number(position))) setRecordMs(Number(position));
      });
    } catch (error) {
      setRecording(false);
      showAppAlert(
        'Microphone',
        error?.code === 'MIC_DENIED'
          ? 'Allow microphone access in Settings.'
          : error?.message || 'Could not record.',
      );
    }
  };

  const stopVoice = async () => {
    try {
      const path = await stopRecording();
      setPreviewPath(path);
      setPreviewMs(recordMs);
      setRecording(false);
    } catch (error) {
      await cancelRecording();
      setRecording(false);
      showAppAlert('Recording failed', error?.message || 'Try again.');
    }
  };

  const publishVoice = async () => {
    if (!previewPath) return;
    setBusy('voice');
    try {
      const dataUrl = await fileUriToDataUrl(previewPath, { mime: 'audio/mp4' });
      const duration = Math.max(0.5, previewMs / 1000);
      const payload = await uploadProfileVoicePrompt({
        audioBase64: dataUrl,
        audioDuration: duration,
        audioFormat: 'm4a',
        title: VOICE_TITLE,
      });
      setPreviewPath('');
      setPreviewMs(0);
      onProfileUpdated?.(payload?.profile);
    } catch (error) {
      showAppAlert(
        'Voice not saved',
        error?.response?.data?.message || error?.message || 'Try again.',
      );
    } finally {
      setBusy('');
    }
  };

  const removeVoice = async () => {
    closeSheet();
    setBusy('voice');
    try {
      const payload = await deleteProfileVoicePrompt();
      onProfileUpdated?.(payload?.profile);
    } catch (error) {
      showAppAlert('Could not remove', error?.response?.data?.message || 'Try again.');
    } finally {
      setBusy('');
    }
  };

  const voiceStatus = voiceUrl
    ? `Added · ${voiceDuration > 0 ? formatClock(voiceDuration * 1000) : 'Ready'}`
    : recording
      ? `Recording ${formatClock(recordMs)}`
      : previewPath
        ? 'Review recording'
        : 'Tap to add';

  const videoStatus = videoUrl
    ? 'Added · tap to manage'
    : busy === 'video'
      ? 'Saving…'
      : 'Tap to add';

  const sheetTitle =
    sheet === 'voice' ? 'Voice prompt' : sheet === 'video' ? 'Profile video' : '';

  const renderSheetActions = () => {
    if (sheet === 'video' && previewVideo) {
      return (
        <>
          <View style={styles.previewWrap}>
            <ProfileVideoCard
              videoUrl={videoUrl}
              posterUrl={videoPoster}
              height={280}
              autoPlayWhenVisible
              showControls
            />
          </View>
          <SheetBtn label="Close preview" onPress={closeSheet} />
        </>
      );
    }

    const isVoice = sheet === 'voice';
    const hasMedia = isVoice ? Boolean(voiceUrl) : Boolean(videoUrl);

    return (
      <>
        {isVoice && hasMedia ? (
          <View style={styles.previewVoice}>
            <ProfileVoicePromptCard
              title={VOICE_TITLE}
              audioUrl={voiceUrl}
              durationSec={voiceDuration}
              avatarUrl={profilePhotoUrl}
            />
          </View>
        ) : null}

        <SheetBtn
          label="Record"
          primary
          onPress={() => {
            if (isVoice) startVoice();
            else pickVideo(true);
          }}
        />
        <SheetBtn
          label="Upload"
          onPress={() => {
            if (isVoice) pickVoiceFile();
            else pickVideo(false);
          }}
        />
        {hasMedia && !isVoice ? (
          <SheetBtn
            label="Preview"
            onPress={() => setPreviewVideo(true)}
          />
        ) : null}
        {hasMedia ? (
          <SheetBtn label="Remove" danger onPress={isVoice ? removeVoice : removeVideo} />
        ) : null}
        <Pressable onPress={closeSheet} style={styles.sheetCancel} hitSlop={8}>
          <AppText align="center" style={styles.sheetCancelText}>
            Cancel
          </AppText>
        </Pressable>
      </>
    );
  };

  return (
    <View style={styles.wrap}>
      <AppText variant="label" color={INK_MUTED} style={styles.sectionLabel}>
        VOICE & VIDEO
      </AppText>
      <AppText color={INK_MUTED} style={styles.hint}>
        Add a voice note and a short clip others see on your profile.
      </AppText>

      <View style={styles.tileRow}>
        <MediaTile
          icon={<IconMic color={voiceUrl ? ACCENT : INK_MUTED} size={22} />}
          label="Voice"
          status={voiceStatus}
          busy={busy === 'voice' && !recording && !previewPath}
          onPress={() => setSheet('voice')}
        />
        <MediaTile
          icon={<IconVideo color={videoUrl ? ACCENT : INK_MUTED} size={22} />}
          label="Video"
          status={videoStatus}
          busy={busy === 'video'}
          onPress={() => setSheet('video')}
        />
      </View>

      {recording ? (
        <View style={styles.recordCard}>
          <AppText style={styles.recordTime}>{formatClock(recordMs)}</AppText>
          <AppText color={INK_MUTED} style={styles.hint}>
            {VOICE_TITLE}
          </AppText>
          <Pressable onPress={stopVoice} style={styles.primaryBtn}>
            <AppText style={styles.primaryBtnText}>Stop</AppText>
          </Pressable>
        </View>
      ) : previewPath ? (
        <View style={styles.recordCard}>
          <AppText style={styles.recordTime}>{formatClock(previewMs)}</AppText>
          <View style={styles.row}>
            <Pressable
              onPress={() => {
                setPreviewPath('');
                setPreviewMs(0);
              }}
              style={[styles.outlineBtn, { flex: 1 }]}
            >
              <AppText style={styles.outlineBtnText}>Re-record</AppText>
            </Pressable>
            <Pressable
              onPress={publishVoice}
              disabled={busy === 'voice'}
              style={[styles.primaryBtn, { flex: 1 }]}
            >
              {busy === 'voice' ? (
                <AppLoader size="small" style={{ padding: 0 }} />
              ) : (
                <AppText style={styles.primaryBtnText}>Add to profile</AppText>
              )}
            </Pressable>
          </View>
        </View>
      ) : null}

      <Modal
        transparent
        visible={sheet != null}
        animationType="slide"
        statusBarTranslucent
        onRequestClose={closeSheet}
      >
        <Pressable style={styles.sheetBackdrop} onPress={closeSheet}>
          <Pressable
            onPress={(event) => event.stopPropagation()}
            style={[styles.sheet, { paddingBottom: insets.bottom + 18 }]}
          >
            <View style={styles.sheetHandle} />
            <AppText align="center" style={styles.sheetTitle}>
              {sheetTitle}
            </AppText>
            {renderSheetActions()}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

const SheetBtn = ({ label, onPress, primary, danger }) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [
      styles.sheetBtn,
      primary && styles.sheetBtnPrimary,
      danger && styles.sheetBtnDanger,
      pressed && { opacity: 0.88 },
    ]}
  >
    <AppText
      align="center"
      style={[
        styles.sheetBtnText,
        primary && styles.sheetBtnTextPrimary,
        danger && styles.sheetBtnTextDanger,
      ]}
    >
      {label}
    </AppText>
  </Pressable>
);

const styles = StyleSheet.create({
  wrap: { marginTop: 8 },
  sectionLabel: {
    letterSpacing: 0.6,
    marginBottom: 4,
    fontFamily: BrandFont.ui,
  },
  hint: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 12,
    fontFamily: BrandFont.uiRegular,
  },
  tileRow: { flexDirection: 'row', gap: 10 },
  mediaTile: {
    flex: 1,
    maxWidth: '48%',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: SECTION_CARD_BORDER,
    backgroundColor: CANVAS,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(30,33,45,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  tileLabel: {
    fontWeight: '600',
    fontSize: 14,
    color: INK,
    fontFamily: BrandFont.ui,
  },
  tileStatus: {
    marginTop: 2,
    fontSize: 11,
    textAlign: 'center',
    fontFamily: BrandFont.uiRegular,
  },
  row: { flexDirection: 'row', gap: 10 },
  recordCard: {
    marginTop: 14,
    padding: 16,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: INK_LINE,
    backgroundColor: CANVAS,
    gap: 10,
  },
  recordTime: {
    fontSize: 28,
    fontWeight: '700',
    color: INK,
    fontFamily: BrandFont.uiBold,
  },
  primaryBtn: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  primaryBtnText: {
    color: CANVAS,
    fontWeight: '700',
    fontSize: 15,
    fontFamily: BrandFont.ui,
  },
  outlineBtn: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    backgroundColor: CANVAS,
  },
  outlineBtnText: {
    color: INK,
    fontWeight: '600',
    fontSize: 14,
    textAlign: 'center',
    fontFamily: BrandFont.ui,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: CANVAS,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: INK_LINE,
    marginBottom: 14,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: INK,
    marginBottom: 8,
    fontFamily: BrandFont.uiBold,
  },
  sheetBtn: {
    minHeight: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    borderWidth: 1.5,
    borderColor: INK,
    backgroundColor: CANVAS,
  },
  sheetBtnPrimary: {
    backgroundColor: ACCENT,
    borderColor: ACCENT,
  },
  sheetBtnDanger: {
    borderColor: '#E8B4B0',
    backgroundColor: '#FFF5F4',
  },
  sheetBtnText: {
    fontWeight: '600',
    fontSize: 16,
    color: INK,
    fontFamily: BrandFont.ui,
  },
  sheetBtnTextPrimary: { color: CANVAS },
  sheetBtnTextDanger: { color: '#C0392B' },
  sheetCancel: { marginTop: 14, paddingVertical: 12 },
  sheetCancelText: {
    color: INK_MUTED,
    fontSize: 16,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
  },
  previewWrap: { marginTop: 4, marginBottom: 4 },
  previewVoice: { marginBottom: 4 },
});

export default ProfileEditMedia;