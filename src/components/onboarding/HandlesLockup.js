import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { HANDLES_H, HANDLES_H_HEADER } from '../../assets/figma/svgs';
import { BrandFont } from '../../theme/fonts';

const TEAL = '#00ABBB';

/** Figma wordmark: H + “andles” (Shantell Sans). */
const HandlesLockup = ({ size = 'header', hideWord = false }) => {
  const dims =
    size === 'hero'
      ? { xml: HANDLES_H, markW: 54, markH: 58, word: styles.wordHero }
      : size === 'welcome'
        ? { xml: HANDLES_H, markW: 40, markH: 43, word: styles.wordWelcome }
      : size === 'signup'
        ? { xml: HANDLES_H, markW: 34, markH: 36, word: styles.wordSignup }
        : size === 'chat'
          ? { xml: HANDLES_H_HEADER, markW: 22, markH: 24, word: styles.wordChat }
          : { xml: HANDLES_H_HEADER, markW: 26, markH: 28, word: styles.wordHeader };
  return (
    <View style={styles.row} accessibilityRole="header">
      <SvgXml xml={dims.xml} width={dims.markW} height={dims.markH} />
      {hideWord ? null : (
        <Text style={[styles.word, dims.word]}>andles</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  word: {
    color: TEAL,
    fontFamily: BrandFont.wordmark,
    fontWeight: '500',
    marginLeft: -2,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  wordHero: {
    fontSize: 52,
    letterSpacing: -0.06 * 52,
    lineHeight: 58,
  },
  wordWelcome: {
    fontSize: 38,
    letterSpacing: -0.06 * 38,
    lineHeight: 43,
  },
  wordSignup: {
    fontSize: 28,
    letterSpacing: -0.06 * 28,
    lineHeight: 36,
  },
  wordHeader: {
    fontSize: 22,
    letterSpacing: -0.06 * 22,
    lineHeight: 28,
  },
  wordChat: {
    fontSize: 16,
    letterSpacing: -0.06 * 16,
    lineHeight: 20,
  },
});

export default HandlesLockup;
