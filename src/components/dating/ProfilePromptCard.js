import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme';
import AppText from '../AppText';
import CircleControl from './CircleControl';
import { IconHeart } from '../icons/SvgIcon';

const ProfilePromptCard = ({ prompt, answer, onLike }) => {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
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
        <CircleControl onPress={onLike} size={44} style={styles.like}>
          <IconHeart size={20} color={theme.colors.textPrimary} />
        </CircleControl>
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
    minHeight: 140,
  },
  answer: {
    marginTop: 12,
    paddingRight: 48,
  },
  like: {
    position: 'absolute',
    right: 14,
    bottom: 14,
  },
});

export default ProfilePromptCard;
