import React from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useTheme } from '../theme';

const AppModal = ({ visible, onClose, children }) => {
  const { theme } = useTheme();

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        style={{
          flex: 1,
          backgroundColor: theme.colors.overlay,
          justifyContent: 'center',
          padding: theme.spacing.semantic.lg,
        }}
      >
        <Pressable
          onPress={(event) => event.stopPropagation()}
          style={{
            backgroundColor: theme.colors.surface,
            borderRadius: theme.radius.semantic.modal,
            padding: theme.spacing.semantic.lg,
          }}
        >
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

export default AppModal;
