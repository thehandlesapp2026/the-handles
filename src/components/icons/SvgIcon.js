import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

const SvgIcon = ({ children, size = 22, ...rest }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...rest}>
    {children}
  </Svg>
);

export const IconHeart = ({ color = '#1A1C24', size = 22, filled = false }) => (
  <SvgIcon size={size}>
    <Path
      d="M12 21s-6.7-4.35-9.33-8.1C.4 9.9 1.1 6.2 4.05 4.7 6.1 3.65 8.55 4.2 10 5.85 11.45 4.2 13.9 3.65 15.95 4.7c2.95 1.5 3.65 5.2 1.38 8.2C18.7 16.65 12 21 12 21z"
      stroke={color}
      strokeWidth={1.8}
      fill={filled ? color : 'none'}
      strokeLinejoin="round"
    />
  </SvgIcon>
);

export const IconClose = ({ color = '#1A1C24', size = 22 }) => (
  <SvgIcon size={size}>
    <Path d="M6 6l12 12M18 6L6 18" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </SvgIcon>
);

export const IconStar = ({ color = '#F9FEFF', size = 22, filled = false }) => (
  <SvgIcon size={size}>
    <Path
      d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.8 6.7 19.6l1-5.8L3.5 9.7l5.9-.9L12 3.5z"
      stroke={color}
      strokeWidth={1.6}
      fill={filled ? color : 'none'}
      strokeLinejoin="round"
    />
  </SvgIcon>
);

export const IconChat = ({ color = '#F9FEFF', size = 22 }) => (
  <SvgIcon size={size}>
    <Path
      d="M5 5.5h14a2 2 0 012 2V14a2 2 0 01-2 2H10l-4.5 3.2V16H5a2 2 0 01-2-2V7.5a2 2 0 012-2z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
  </SvgIcon>
);

export const IconMore = ({ color = '#1A1C24', size = 22 }) => (
  <SvgIcon size={size}>
    <Circle cx="6" cy="12" r="1.5" fill={color} />
    <Circle cx="12" cy="12" r="1.5" fill={color} />
    <Circle cx="18" cy="12" r="1.5" fill={color} />
  </SvgIcon>
);

export const IconFlag = ({ color = '#1A1C24', size = 20 }) => (
  <SvgIcon size={size}>
    <Path
      d="M5 21V4h9l-1.2 3.5L17 11H5"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
  </SvgIcon>
);

export const IconVerified = ({ color = '#00ABBB', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx="12" cy="12" r="10" fill={color} />
    <Path
      d="M8 12.2l2.4 2.4L16.2 9"
      stroke="#F9FEFF"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const IconDiscoverMark = ({ color = '#F9FEFF', size = 22 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Rect x="3" y="3" width="18" height="18" rx="5" stroke={color} strokeWidth={1.8} />
    <Path
      d="M8 16V8h2.2c1.7 0 2.8 1 2.8 2.4S11.9 13 10.2 13H8.8M13.8 16l2.8-8h.2l2.8 8M14.6 13.4h3.4"
      stroke={color}
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const IconBack = ({ color = '#1A1C24', size = 22 }) => (
  <SvgIcon size={size}>
    <Path d="M15 5l-7 7 7 7" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </SvgIcon>
);

/** Enter / open profile (chevron into card). */
export const IconEnterProfile = ({ color = '#FFFFFF', size = 22 }) => (
  <SvgIcon size={size}>
    <Path
      d="M9 5l7 7-7 7"
      stroke={color}
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </SvgIcon>
);

export const IconSend = ({ color = '#F9FEFF', size = 20 }) => (
  <SvgIcon size={size}>
    <Path d="M4 12l15-7-4 16-3.5-6.5L4 12z" fill={color} />
  </SvgIcon>
);

export const IconCake = ({ color = '#6B7280', size = 18 }) => (
  <SvgIcon size={size}>
    <Path d="M12 3v3M7 10h10v8H7v-8zM5 18h14M9 10V8M15 10V8" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
  </SvgIcon>
);

export const IconBriefcase = ({ color = '#6B7280', size = 18 }) => (
  <SvgIcon size={size}>
    <Rect x="3" y="8" width="18" height="11" rx="2" stroke={color} strokeWidth={1.6} />
    <Path d="M9 8V6a2 2 0 012-2h2a2 2 0 012 2v2M3 13h18" stroke={color} strokeWidth={1.6} />
  </SvgIcon>
);

export const IconRuler = ({ color = '#6B7280', size = 18 }) => (
  <SvgIcon size={size}>
    <Path d="M5 19L19 5l2 2L7 21 5 19zM10 16l1.5 1.5M13 13l1.5 1.5M16 10l1.5 1.5" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
  </SvgIcon>
);

export const IconPin = ({ color = '#6B7280', size = 18 }) => (
  <SvgIcon size={size}>
    <Path d="M12 21s6-5.2 6-10a6 6 0 10-12 0c0 4.8 6 10 6 10z" stroke={color} strokeWidth={1.6} />
    <Circle cx="12" cy="11" r="2" stroke={color} strokeWidth={1.6} />
  </SvgIcon>
);

export const IconSearch = ({ color = '#6B7280', size = 18 }) => (
  <SvgIcon size={size}>
    <Circle cx="11" cy="11" r="6" stroke={color} strokeWidth={1.6} />
    <Path d="M16 16l4 4" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
  </SvgIcon>
);

export const IconPeople = ({ color = '#6B7280', size = 18 }) => (
  <SvgIcon size={size}>
    <Circle cx="9" cy="8" r="3" stroke={color} strokeWidth={1.6} />
    <Path d="M3.5 19a5.5 5.5 0 0111 0" stroke={color} strokeWidth={1.6} />
    <Circle cx="17" cy="9" r="2.5" stroke={color} strokeWidth={1.5} />
  </SvgIcon>
);

export const IconSchool = ({ color = '#6B7280', size = 18 }) => (
  <SvgIcon size={size}>
    <Path d="M3 10l9-5 9 5-9 5-9-5zM7 12.5V17c0 1 2.2 2.5 5 2.5s5-1.5 5-2.5v-4.5" stroke={color} strokeWidth={1.5} strokeLinejoin="round" />
  </SvgIcon>
);

export const IconPlay = ({ color = '#F9FEFF', size = 16 }) => (
  <SvgIcon size={size}>
    <Path d="M9 7l8 5-8 5V7z" fill={color} />
  </SvgIcon>
);

export const IconBolt = ({ color = '#1A1C24', size = 16 }) => (
  <SvgIcon size={size}>
    <Path d="M13 2L4 14h6l-1 8 10-14h-6l0-6z" fill={color} />
  </SvgIcon>
);

export const IconRose = ({ color = '#00ABBB', size = 18 }) => (
  <SvgIcon size={size}>
    <Path
      d="M12 20s-6-3.8-6-8a4 4 0 017.2-2.4A4 4 0 0118 12c0 4.2-6 8-6 8z"
      stroke={color}
      strokeWidth={1.6}
      fill="none"
    />
    <Path d="M12 12c0-3 1.5-5 3.5-6" stroke={color} strokeWidth={1.4} strokeLinecap="round" />
  </SvgIcon>
);

export default SvgIcon;
