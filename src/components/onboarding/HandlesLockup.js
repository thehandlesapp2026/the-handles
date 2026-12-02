import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { HANDLES_H, HANDLES_H_HEADER } from '../../assets/figma/svgs';
import { BrandFont } from '../../theme/fonts';

const TEAL = '#00ABBB';

/** Figma wordmark: H + “andles” (Shantell Sans). */
const HandlesLockup = ({ size = 'header', hideWord = false }) => {
  const large = size === 'hero';
  const xml = large ? HANDLES_H : HANDLES_H_HEADER;
  const markW = large ? 54 : 38;
  const markH = large ? 58 : 40;
  return (
    <View style={styles.row} accessibilityRole="header">
      <SvgXml xml={xml} width={markW} height={markH} />
      {hideWord ? null : (
        <Text style={[styles.word, large ? styles.wordHero : styles.wordHeader]}>
          andles
        </Text>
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
  wordHeader: {
    fontSize: 34,
    letterSpacing: -0.06 * 34,
    lineHeight: 40,
  },
});

export default HandlesLockup;
