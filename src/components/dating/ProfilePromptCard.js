import React from 'react';
import { StyleSheet, View } from 'react-native';
import AppText from '../AppText';
import CircleControl from './CircleControl';
import { IconHeart } from '../icons/SvgIcon';
import { INK, INK_MUTED } from '../../theme/brand';
import { BrandFont } from '../../theme/fonts';

/** Hinge-style prompt: small question label + large answer + optional like. */
const ProfilePromptCard = ({ prompt, answer, onLike }) => {
  if (!answer && !prompt) return null;

  return (
    <View style={styles.card}>
      <AppText style={styles.question}>{prompt || 'A little more about me'}</AppText>
      <AppText style={styles.answer}>{answer}</AppText>
      {onLike ? (
        <CircleControl onPress={onLike} size={44} style={styles.like} background="#FFFFFF">
          <IconHeart size={20} color={INK} />
        </CircleControl>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    padding: 20,
    marginBottom: 16,
    minHeight: 140,
  },
  question: {
    fontSize: 13,
    fontWeight: '600',
    color: INK_MUTED,
    fontFamily: BrandFont.ui,
  },
  answer: {
    marginTop: 14,
    paddingRight: 56,
    fontSize: 26,
    lineHeight: 34,
    fontWeight: '700',
    color: INK,
    fontFamily: BrandFont.uiBold,
  },
  like: {
    position: 'absolute',
    right: 14,
    bottom: 14,
  },
});

export default ProfilePromptCard;
