import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';
import AppText from './AppText';
import CircleIconButton from './CircleIconButton';
import { IconHeart } from './icons';

const PromptCard = ({ prompt, answer, onLike }) => {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          shadowColor: theme.shadows.sm.shadowColor,
          shadowOpacity: theme.shadows.sm.shadowOpacity,
          shadowRadius: theme.shadows.sm.shadowRadius,
          shadowOffset: theme.shadows.sm.shadowOffset,
          elevation: theme.shadows.sm.elevation,
        },
      ]}
    >
      <AppText variant="label" color={theme.colors.textSecondary}>
        {prompt}
      </AppText>
      <AppText variant="prompt" style={styles.answer}>
        {answer}
      </AppText>
      {onLike ? (
        <CircleIconButton
          onPress={onLike}
          size={44}
          style={styles.like}
        >
          <IconHeart size={20} />
        </CircleIconButton>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 20,
    marginBottom: 16,
    position: 'relative',
  },
  answer: {
    marginTop: 12,
    paddingRight: 44,
  },
  like: {
    position: 'absolute',
    right: 14,
    bottom: 14,
  },
});

export default PromptCard;
