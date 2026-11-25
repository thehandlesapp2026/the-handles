import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme';
import AppText from '../AppText';
import AppButton from '../AppButton';

const EmptyState = ({ title, body, actionLabel, onAction }) => {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.wrap,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
        },
      ]}
    >
      <AppText variant="subheading" align="center">
        {title}
      </AppText>
      {body ? (
        <AppText
          color={theme.colors.textSecondary}
          align="center"
          style={styles.body}
        >
          {body}
        </AppText>
      ) : null}
      {actionLabel && onAction ? (
        <AppButton title={actionLabel} onPress={onAction} style={styles.cta} />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    marginTop: 24,
    borderWidth: 1,
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
  },
  body: { marginTop: 10, maxWidth: 280 },
  cta: { marginTop: 20 },
});

export default EmptyState;
