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
      : size === 'signup'
        ? { xml: HANDLES_H, markW: 56, markH: 60, word: styles.wordSignup }
        : { xml: HANDLES_H_HEADER, markW: 38, markH: 40, word: styles.wordHeader };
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
  wordSignup: {
    fontSize: 44,
    letterSpacing: -0.06 * 44,
    lineHeight: 60,
  },
  wordHeader: {
    fontSize: 34,
    letterSpacing: -0.06 * 34,
    lineHeight: 40,
  },
});

export default HandlesLockup;
