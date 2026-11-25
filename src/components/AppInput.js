import React from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { useTheme } from '../theme';
import AppText from './AppText';

const AppInput = ({ label, error, style, ...rest }) => {
  const { theme } = useTheme();

  return (
    <View style={styles.wrap}>
      {label ? (
        <AppText variant="label" color={theme.colors.textSecondary} style={styles.label}>
          {label}
        </AppText>
      ) : null}
      <TextInput
        placeholderTextColor={theme.colors.disabled}
        style={[
          styles.input,
          {
            borderColor: error ? theme.colors.danger : theme.colors.border,
            backgroundColor: theme.colors.surface,
            color: theme.colors.textPrimary,
            borderRadius: theme.radius.semantic.input,
            paddingHorizontal: theme.spacing.semantic.md,
            paddingVertical: theme.spacing.semantic.sm,
          },
          style,
        ]}
        {...rest}
      />
      {error ? (
        <AppText variant="caption" color={theme.colors.danger} style={styles.error}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { width: '100%' },
  label: { marginBottom: 8 },
  input: { borderWidth: 1, minHeight: 48 },
  error: { marginTop: 6 },
});

export default AppInput;
