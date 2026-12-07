import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import {
  ICON_MEN,
  ICON_NONBINARY,
  ICON_SELF,
  ICON_WOMEN,
} from '../../assets/figma/svgs';

const ICON_EVERYONE =
  '<svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M20 2.5L24.045 14.455L36.5 15.09L26.75 23.545L29.59 35.5L20 28.75L10.41 35.5L13.25 23.545L3.5 15.09L15.955 14.455L20 2.5Z" fill="black" fill-opacity="0.7"/></svg>';

const recolor = (xml, color) => {
  if (!color) return xml;
  return xml
    .replace(/fill="black"/g, `fill="${color}"`)
    .replace(/fill-opacity="0\.7"/g, 'fill-opacity="1"');
};

/**
 * Figma exports use preserveAspectRatio="none", which squashes tall/narrow
 * gender glyphs into a square. Normalize so every icon keeps aspect ratio
 * and fills the same equal box.
 */
const normalizeXml = (xml) =>
  String(xml || '')
    .replace(/\spreserveAspectRatio="[^"]*"/g, '')
    .replace(/<svg\b/, '<svg preserveAspectRatio="xMidYMid meet"');

const renderEqual = (xml, size, color) => {
  const box = Math.max(24, size);
  return (
    <View style={[styles.box, { width: box, height: box }]}>
      <SvgXml
        xml={normalizeXml(recolor(xml, color))}
        width={box}
        height={box}
      />
    </View>
  );
};

export const IconWomen = ({ size = 44, color }) => renderEqual(ICON_WOMEN, size, color);
export const IconMen = ({ size = 44, color }) => renderEqual(ICON_MEN, size, color);
export const IconNonBinary = ({ size = 44, color }) => renderEqual(ICON_NONBINARY, size, color);
export const IconSelfDescribe = ({ size = 44, color }) => renderEqual(ICON_SELF, size, color);
export const IconEveryone = ({ size = 44, color }) =>
  renderEqual(ICON_EVERYONE, size, color || 'black');

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
});
