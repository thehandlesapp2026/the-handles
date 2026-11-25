import React, { useEffect, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import AppText from '../AppText';
import AppButton from '../AppButton';
import { IconRose } from '../icons/SvgIcon';
import { ACCENT, CANVAS, INK } from '../../theme/brand';

/** Compact send-like sheet — no prompt preview block. */
const LikeComposerSheet = ({ visible, item, onClose, onSend, loading = false }) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [comment, setComment] = useState('');

  useEffect(() => {
    if (!visible) setComment('');
  }, [visible]);

  if (!item) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={[styles.backdrop, { backgroundColor: theme.colors.overlay }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: INK,
              paddingBottom: insets.bottom + 18,
            },
          ]}
        >
          <View style={styles.handle} />
          <View style={styles.headerRow}>
            {item.type === 'photo' && item.uri ? (
              <Image source={{ uri: item.uri }} style={styles.thumb} />
            ) : (
              <View style={styles.thumbFallback}>
                <AppText color={CANVAS} style={styles.thumbInitial}>
                  {(item.name || 'H').charAt(0)}
                </AppText>
              </View>
            )}
            <View style={styles.headerCopy}>
              <AppText variant="subheading" color={CANVAS}>
                Like {item.name || 'them'}
              </AppText>
              <AppText color="rgba(249,254,255,0.55)" style={styles.hint}>
                Add a note to stand out — optional.
              </AppText>
            </View>
          </View>

          <TextInput
            value={comment}
            onChangeText={setComment}
            placeholder="Add a comment"
            placeholderTextColor="rgba(249,254,255,0.35)"
            style={styles.input}
            selectionColor={ACCENT}
          />

          <View style={styles.actions}>
            <Pressable
              style={styles.rose}
              onPress={() => onSend?.({ comment, rose: true })}
            >
              <IconRose color={ACCENT} />
              <AppText color={ACCENT} style={styles.roseText}>
                1
              </AppText>
            </Pressable>
            <AppButton
              title="Send Like"
              loading={loading}
              style={styles.send}
              onPress={() => onSend?.({ comment, rose: false })}
            />
          </View>

          <Pressable onPress={onClose} style={styles.cancel}>
            <AppText align="center" color="rgba(249,254,255,0.55)">
              Cancel
            </AppText>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  handle: {
    alignSelf: 'center',
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(249,254,255,0.25)',
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: 14,
  },
  thumbFallback: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbInitial: { fontSize: 22, fontWeight: '800' },
  headerCopy: { flex: 1 },
  hint: { marginTop: 4, fontSize: 13, lineHeight: 18 },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(249,254,255,0.2)',
    borderRadius: 14,
    minHeight: 52,
    paddingHorizontal: 14,
    marginBottom: 14,
    color: CANVAS,
    backgroundColor: 'rgba(249,254,255,0.06)',
  },
  actions: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  rose: {
    height: 56,
    minWidth: 72,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(0,171,187,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(0,171,187,0.45)',
  },
  roseText: { fontWeight: '700' },
  send: { flex: 1 },
  cancel: { marginTop: 14, paddingVertical: 8 },
});

export default LikeComposerSheet;
