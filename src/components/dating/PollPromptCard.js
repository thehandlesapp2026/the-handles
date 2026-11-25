import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme';
import AppText from '../AppText';
import CircleControl from './CircleControl';
import { IconHeart } from '../icons/SvgIcon';

const PollPromptCard = ({ prompt, options = [], onLikeOption }) => {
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
      {options.map((option) => (
        <View key={option.id} style={styles.row}>
          <Pressable
            style={[
              styles.option,
              {
                backgroundColor: theme.colors.surfaceSoft,
                borderColor: theme.colors.border,
              },
            ]}
            onPress={() => onLikeOption?.(option)}
          >
            <AppText style={styles.optionText}>{option.label}</AppText>
          </Pressable>
          <CircleControl size={40} onPress={() => onLikeOption?.(option)}>
            <IconHeart size={18} color={theme.colors.textPrimary} />
          </CircleControl>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  option: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  optionText: {
    fontWeight: '600',
  },
});

export default PollPromptCard;
