import React, { useState } from 'react';
import {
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

const MatchConfirmModal = ({ visible, personName, content, onCancel, onMatch }) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [message, setMessage] = useState('');

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={[styles.backdrop, { backgroundColor: theme.colors.overlay }]}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface,
              marginBottom: insets.bottom + 24,
            },
          ]}
        >
          <View style={[styles.content, { backgroundColor: theme.colors.surfaceMuted }]}>
            <AppText variant="label" color={theme.colors.textSecondary}>
              {content?.prompt || 'Liked content'}
            </AppText>
            <AppText variant="prompt" style={styles.answer}>
              {content?.answer || content?.label || 'Start the conversation'}
            </AppText>
          </View>

          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="Write a message"
            placeholderTextColor={theme.colors.disabled}
            style={[
              styles.input,
              {
                borderColor: theme.colors.border,
                color: theme.colors.textPrimary,
              },
            ]}
          />

          <AppButton
            title={`Match with ${personName}`}
            onPress={() => onMatch?.(message)}
          />
          <Pressable onPress={onCancel} style={styles.cancel}>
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
    paddingHorizontal: 16,
  },
  card: {
    borderRadius: 24,
    padding: 18,
  },
  content: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
  },
  answer: { marginTop: 10 },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    minHeight: 52,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  cancel: { marginTop: 12, paddingVertical: 8 },
});

export default MatchConfirmModal;
