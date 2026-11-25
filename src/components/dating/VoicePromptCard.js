import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme';
import AppText from '../AppText';
import CircleControl from './CircleControl';
import { IconHeart, IconPlay } from '../icons/SvgIcon';

const BARS = [8, 14, 22, 12, 28, 18, 24, 10, 20, 16, 26, 12, 18, 22, 14];

const VoicePromptCard = ({ prompt, onLike }) => {
  const { theme } = useTheme();
  const [playing, setPlaying] = useState(false);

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
      <View style={styles.row}>
        <Pressable
          onPress={() => setPlaying((value) => !value)}
          style={[styles.play, { backgroundColor: theme.colors.primary }]}
        >
          <IconPlay color={theme.colors.textOnPrimary} size={16} />
        </Pressable>
        <View style={styles.wave}>
          {BARS.map((height, index) => (
            <View
              key={`bar-${index}`}
              style={{
                width: 3,
                height: playing ? height + (index % 3) * 2 : height,
                borderRadius: 2,
                backgroundColor: theme.colors.primary,
                marginHorizontal: 2,
                opacity: playing ? 1 : 0.75,
              }}
            />
          ))}
        </View>
        {onLike ? (
          <CircleControl size={40} onPress={onLike}>
            <IconHeart size={18} color={theme.colors.textPrimary} />
          </CircleControl>
        ) : null}
      </View>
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
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  play: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wave: {
    flex: 1,
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default VoicePromptCard;
