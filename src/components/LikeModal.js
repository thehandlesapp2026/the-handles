import React, { useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import AppText from './AppText';
import AppButton from './AppButton';

const LikeModal = ({ visible, item, onClose, onSend }) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [comment, setComment] = useState('');

  if (!item) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.backdrop, { backgroundColor: theme.colors.overlay }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.colors.surface,
              paddingBottom: insets.bottom + 16,
            },
          ]}
        >
          {item.type === 'photo' ? (
            <Image source={{ uri: item.uri }} style={styles.preview} />
          ) : (
            <View style={[styles.promptPreview, { backgroundColor: theme.colors.surfaceMuted }]}>
              <AppText variant="label" color={theme.colors.textSecondary}>
                {item.prompt}
              </AppText>
              <AppText variant="prompt" style={styles.promptAnswer}>
                {item.answer}
              </AppText>
            </View>
          )}

          <TextInput
            value={comment}
            onChangeText={setComment}
            placeholder="Add a comment"
            placeholderTextColor={theme.colors.disabled}
            style={[
              styles.input,
              {
                borderColor: theme.colors.border,
                color: theme.colors.textPrimary,
                backgroundColor: theme.colors.surfaceSoft,
              },
            ]}
          />

          <View style={styles.row}>
            <Pressable
              style={[styles.rose, { backgroundColor: theme.colors.likeSoft }]}
              onPress={() => onSend?.({ comment, rose: true })}
            >
              <AppText color={theme.colors.primary}>🌹 1</AppText>
            </Pressable>
            <AppButton
              title="Send Like"
              style={styles.send}
              onPress={() => {
                onSend?.({ comment, rose: false });
                setComment('');
              }}
            />
          </View>

          <Pressable onPress={onClose} style={styles.cancel}>
            <AppText align="center" color={theme.colors.textSecondary}>
              Cancel
            </AppText>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
  },
  preview: {
    width: '100%',
    height: 220,
    borderRadius: 16,
    marginBottom: 14,
  },
  promptPreview: {
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
  },
  promptAnswer: {
    marginTop: 10,
  },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    minHeight: 48,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rose: {
    height: 56,
    borderRadius: 999,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  send: {
    flex: 1,
  },
  cancel: {
    marginTop: 14,
    paddingVertical: 8,
  },
});

export default LikeModal;
