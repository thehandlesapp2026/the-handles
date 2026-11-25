import React from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';

const AppBottomSheet = ({ visible, onClose, children }) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <Pressable
        style={{ flex: 1, backgroundColor: theme.colors.overlay, justifyContent: 'flex-end' }}
        onPress={onClose}
      >
        <Pressable
          onPress={(event) => event.stopPropagation()}
          style={{
            backgroundColor: theme.colors.surface,
            borderTopLeftRadius: theme.radius.semantic.sheet,
            borderTopRightRadius: theme.radius.semantic.sheet,
            padding: theme.spacing.semantic.lg,
            paddingBottom: insets.bottom + theme.spacing.semantic.lg,
          }}
        >
          <View
            style={{
              alignSelf: 'center',
              width: 42,
              height: 4,
              borderRadius: 999,
              backgroundColor: theme.colors.border,
              marginBottom: theme.spacing.semantic.md,
            }}
          />
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

export default AppBottomSheet;
