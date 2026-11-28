import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { HANDLES_H, HANDLES_H_HEADER } from '../../assets/figma/svgs';

const TEAL = '#00ABBB';

/**
 * Figma wordmark: drawn H mark + “andles” (same as splash / previous landing).
 * Do not use the circular PNG badge here — that is for the app icon only.
 */
const HandlesLockup = ({ size = 'header' }) => {
  const large = size === 'hero';
  const xml = large ? HANDLES_H : HANDLES_H_HEADER;
  const markW = large ? 54 : 38;
  const markH = large ? 58 : 40;
  return (
    <View style={styles.row} accessibilityRole="header">
      <SvgXml xml={xml} width={markW} height={markH} />
      <Text
        style={[
          styles.word,
          large ? styles.wordHero : styles.wordHeader,
        ]}
      >
        andles
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  word: {
    color: TEAL,
    fontWeight: '500',
    marginLeft: -2,
    // Keep “andles” on the same optical midline as the H mark (no upward float).
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  wordHero: {
    fontSize: 52,
    letterSpacing: -3.2,
    lineHeight: 58,
    marginTop: 0,
  },
  wordHeader: {
    fontSize: 34,
    letterSpacing: -2,
    lineHeight: 40,
    marginTop: 0,
  },
});

export default HandlesLockup;
