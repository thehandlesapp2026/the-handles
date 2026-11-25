import React from 'react';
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

export const IconWomen = ({ size = 40, color }) => (
  <SvgXml xml={recolor(ICON_WOMEN, color)} width={size * 0.64} height={size} />
);

export const IconMen = ({ size = 40, color }) => (
  <SvgXml xml={recolor(ICON_MEN, color)} width={size} height={size} />
);

export const IconNonBinary = ({ size = 40, color }) => (
  <SvgXml xml={recolor(ICON_NONBINARY, color)} width={size * 0.53} height={size} />
);

export const IconSelfDescribe = ({ size = 40, color }) => (
  <SvgXml xml={recolor(ICON_SELF, color)} width={size} height={size * 0.95} />
);

export const IconEveryone = ({ size = 40, color }) => (
  <SvgXml xml={recolor(ICON_EVERYONE, color || 'black')} width={size} height={size} />
);
