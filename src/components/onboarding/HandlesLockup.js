import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { HANDLES_H, HANDLES_H_HEADER } from '../../assets/figma/svgs';

const TEAL = '#00ABBB';

/** Teal Handles wordmark from Figma (drawn H + “andles”). */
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
  },
  wordHero: {
    fontSize: 52,
    letterSpacing: -3.2,
    marginTop: 4,
  },
  wordHeader: {
    fontSize: 34,
    letterSpacing: -2,
    marginTop: 2,
  },
});

export default HandlesLockup;
