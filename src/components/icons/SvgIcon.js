import React from 'react';
import Svg, { Circle, Mask, Path, Rect } from 'react-native-svg';

const SvgIcon = ({ children, size = 22, ...rest }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...rest}>
    {children}
  </Svg>
);

/** Full heart (Figma-aligned). Filled = solid; outline = stroke only — no broken look. */
export const IconHeart = ({ color = '#1A1C24', size = 22, filled = false }) => (
  <SvgIcon size={size}>
    <Path
      d="M12.001 20.727c-.28 0-.55-.1-.76-.29L3.96 13.05C1.55 10.55 1.69 6.55 4.28 4.27c1.98-1.74 4.9-1.5 6.72.42l1 1.08 1-1.08c1.82-1.92 4.74-2.16 6.72-.42 2.59 2.28 2.73 6.28.32 8.78l-7.28 7.39c-.21.19-.48.29-.76.29z"
      fill={filled ? color : 'none'}
      stroke={color}
      strokeWidth={filled ? 0 : 1.7}
      strokeLinejoin="round"
    />
  </SvgIcon>
);

export const IconClose = ({ color = '#1A1C24', size = 22 }) => (
  <SvgIcon size={size}>
    <Path d="M6 6l12 12M18 6L6 18" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </SvgIcon>
);

/** Envelope — verify email affordance. */
export const IconEmail = ({ color = '#00ABBB', size = 22 }) => (
  <SvgIcon size={size}>
    <Path
      d="M4 6.5A2.5 2.5 0 016.5 4h11A2.5 2.5 0 0120 6.5v11a2.5 2.5 0 01-2.5 2.5h-11A2.5 2.5 0 014 17.5v-11z"
      stroke={color}
      strokeWidth={1.7}
    />
    <Path
      d="M5.2 7.2L12 12.2l6.8-5"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </SvgIcon>
);

/** Circle question mark — unverified / help info. */
export const IconQuestion = ({ color = '#00ABBB', size = 22 }) => (
  <SvgIcon size={size}>
    <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={1.7} />
    <Path
      d="M9.6 9.2a2.5 2.5 0 014.7.9c0 1.5-1.5 2-1.9 2.4-.3.3-.4.6-.4 1.1"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Circle cx={12} cy={17} r={1.1} fill={color} />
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

const CHAT_BUBBLE =
  'M14 4C7.37188 4 2 8.36406 2 13.75C2 16.075 3.00313 18.2031 4.67188 19.8766C4.08594 22.2391 2.12656 24.3438 2.10313 24.3672C2 24.475 1.97188 24.6344 2.03281 24.775C2.09375 24.9156 2.225 25 2.375 25C5.48281 25 7.8125 23.5094 8.96563 22.5906C10.4984 23.1672 12.2 23.5 14 23.5C20.6281 23.5 26 19.1359 26 13.75C26 8.36406 20.6281 4 14 4Z';

/** Figma chat tab SVG — oval bubble, inner 2px stroke, three dots. */
export const IconChat = ({ color = '#979797', size = 28 }) => {
  const h = Math.round((size * 30) / 28);
  return (
    <Svg width={size} height={h} viewBox="0 0 28 30" fill="none">
      <Mask id="chatTabStroke" fill="white">
        <Path d={CHAT_BUBBLE} fill="white" />
      </Mask>
      <Path
        d={CHAT_BUBBLE}
        fill="none"
        stroke={color}
        strokeWidth={4}
        mask="url(#chatTabStroke)"
      />
      <Circle cx="8" cy="14" r="2" fill={color} />
      <Circle cx="14" cy="14" r="2" fill={color} />
      <Circle cx="20" cy="14" r="2" fill={color} />
    </Svg>
  );
};

/** Elite tab — same boost thunder as Boost. */
export const IconElite = ({ color = '#979797', size = 26 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M13.2 1.6 4.4 13.2h5.4l-1.5 9.2 9.4-13.4h-5.6L13.2 1.6z" fill={color} />
  </Svg>
);

/** Greeting / note card — paired with greeting prompts on Likes and Discover. */
export const IconGreetingNote = ({ color = '#00ABBB', size = 18 }) => (
  <SvgIcon size={size}>
    <Path
      d="M6 4h10l4 4v12a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
    <Path
      d="M16 4v4h4M8 11h8M8 14h5"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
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

/** WhatsApp-style vertical overflow. */
export const IconMoreVertical = ({ color = '#1A1C24', size = 22 }) => (
  <SvgIcon size={size}>
    <Circle cx="12" cy="5" r="1.6" fill={color} />
    <Circle cx="12" cy="12" r="1.6" fill={color} />
    <Circle cx="12" cy="19" r="1.6" fill={color} />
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
      d="M7.2 12.2l3.1 3.1 6.5-6.6"
      fill="none"
      stroke="#FFFFFF"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/** Premium / high-likes badge — circle with plus. */
export const IconPremiumPlus = ({ color = '#00ABBB', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx="12" cy="12" r="10" fill={color} />
    <Path
      d="M12 7.5v9M7.5 12h9"
      stroke="#F9FEFF"
      strokeWidth={2}
      strokeLinecap="round"
    />
  </Svg>
);

/** Handles H mark for Discover tab (not the old “Pa” monogram). */
export const IconDiscoverMark = ({ color = '#00ABBB', size = 26 }) => (
  <Svg width={size} height={size} viewBox="0 0 56 60" fill="none">
    <Path
      d="M15.6516 27.6159L16.7566 21.6782C13.7081 19.9602 11.6495 17.8436 10.9011 14.3048C9.49386 7.64989 14.9712 1.24279 21.8027 2.01957C23.8598 2.25321 25.7525 3.22011 27.2514 4.61439C31.2655 8.34779 31.7056 15.0934 27.9266 19.1774C26.4976 20.7216 24.7082 21.6238 22.7276 22.2456L21.4539 27.4642L42.0595 27.0114C43.3392 22.4414 44.4168 17.801 45.5674 13.1971C46.2393 10.5092 47.1406 7.80495 47.5617 5.06837C46.5927 5.54895 44.6833 6.89396 43.6143 6.7909C43.2773 6.75856 42.9753 6.53277 42.6867 6.3756C42.6308 5.85936 42.6132 5.45283 42.6918 4.94233C43.7993 4.18943 49.4275 -0.0901335 50.3085 0.00144829C51.1385 0.0872874 51.6553 1.07776 52.0093 1.73425C52.7791 3.16147 53.7509 4.58749 54.6513 5.94369C55.0158 6.49258 55.5643 7.0874 55.6892 7.74752C55.7563 8.10327 55.6091 8.44179 55.3673 8.6984C54.2979 9.83486 53.322 8.14558 52.6371 7.44859C52.1069 6.90908 51.6535 6.18337 51.1666 5.5955L44.9451 39.6428C47.8216 41.8444 49.8742 44.1738 50.1278 47.9834C50.6129 55.27 43.76 60.742 36.8031 58.3617C35.2066 57.8156 33.8326 56.6767 32.7605 55.4166C27.4125 49.1322 31.1038 39.8084 39.16 38.5235L40.5171 33.1214L20.176 32.2667C19.1281 36.5453 17.9934 40.8043 16.9201 45.0775C16.2174 47.8758 15.6184 50.7323 14.7902 53.4955C14.348 54.972 14.0158 57.8736 13.1662 59.0451C12.9362 59.3619 12.4417 59.5816 12.0588 59.6031C11.4597 59.6366 10.8966 59.2355 10.3864 58.9801C10.2909 58.6468 10.1401 58.2847 10.1295 57.9325C10.1098 57.2739 10.355 56.5739 10.4632 55.9274C10.7585 54.1668 11.11 52.415 11.4328 50.6589C12.5789 44.4286 13.7758 38.2056 14.863 31.9644C10.9764 31.9644 7.10729 31.5249 3.22458 31.5113C1.97689 31.5071 -0.149738 31.4083 0.00833882 29.6401C0.184551 27.6688 2.26373 27.9188 3.72118 27.9182C7.69638 27.9161 11.674 27.6159 15.6516 27.6159ZM17.0474 11.8067C16.7092 16.9069 23.8918 17.4289 24.2171 12.329C24.4549 8.59503 19.7834 7.05264 17.6948 10.0863C17.3321 10.6132 17.0912 11.1487 17.0474 11.8067ZM36.6254 48.3802C36.0577 53.1476 43.2319 54.1308 43.8098 48.9714C44.3379 44.2578 37.219 43.3979 36.6254 48.3802Z"
      fill={color}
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

/** Single person silhouette — Figma Profile tab */
export const IconProfile = ({ color = '#1A1C24', size = 22, filled = false }) => (
  <SvgIcon size={size}>
    <Circle
      cx="12"
      cy="8"
      r="3.4"
      fill={filled ? color : 'none'}
      stroke={color}
      strokeWidth={filled ? 0 : 1.7}
    />
    <Path
      d="M5 19.2c0-3.4 3.1-5.2 7-5.2s7 1.8 7 5.2"
      fill={filled ? color : 'none'}
      stroke={color}
      strokeWidth={filled ? 0 : 1.7}
      strokeLinecap="round"
    />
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

export const IconMic = ({ color = '#1A1C24', size = 22 }) => (
  <SvgIcon size={size}>
    <Path
      d="M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
    <Path
      d="M5 11a7 7 0 0014 0M12 18v3"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
    />
  </SvgIcon>
);

export const IconVideo = ({ color = '#1A1C24', size = 22 }) => (
  <SvgIcon size={size}>
    <Path
      d="M4 7.5A2.5 2.5 0 016.5 5h7A2.5 2.5 0 0116 7.5v9A2.5 2.5 0 0113.5 19h-7A2.5 2.5 0 014 16.5v-9z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
    <Path
      d="M16 9.5l5-2.5v11l-5-2.5"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  </SvgIcon>
);

export const IconTrash = ({ color = '#C0392B', size = 20 }) => (
  <SvgIcon size={size}>
    <Path
      d="M5 7h14M10 7V5h4v2M8 7l1 12h6l1-12"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </SvgIcon>
);

export const IconBolt = ({ color = '#1A1C24', size = 16 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M13.2 1.6 4.4 13.2h5.4l-1.5 9.2 9.4-13.4h-5.6L13.2 1.6z" fill={color} />
  </Svg>
);

/** Undo last pass — circular arrow, drawn clockwise-back so it reads as rewind. */
export const IconRewind = ({ color = '#FFFFFF', size = 22 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M7.2 8.2A6.8 6.8 0 1 1 6.4 15"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
    />
    <Path
      d="M7.4 4.8v4.2H3.2"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const IconEye = ({ color = '#1A1C24', size = 22 }) => (
  <SvgIcon size={size}>
    <Path
      d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
    <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth={1.7} />
  </SvgIcon>
);

export const IconEyeOff = ({ color = '#1A1C24', size = 22 }) => (
  <SvgIcon size={size}>
    <Path
      d="M3 3l18 18M10.6 10.6a2.5 2.5 0 003.4 3.4M7.5 7.7C5.7 8.8 4.2 10.4 3 12c1.5 2.7 5 7 9 7 1.2 0 2.3-.3 3.3-.8M15.7 15.7C14.5 16.3 13.3 16.6 12 16.6c-4 0-7.5-4.3-9-7 .7-1.2 1.7-2.5 3-3.6"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </SvgIcon>
);

/** Sexual orientation — two overlapping hearts. */
export const IconOrientation = ({ color = '#6B7280', size = 18 }) => (
  <SvgIcon size={size}>
    <Path
      d="M8.2 16.4l-3.4-3.5C3.2 11.3 3.3 8.7 4.9 7.3c1.3-1.1 3.2-1 4.4.3l.7.7"
      stroke={color}
      strokeWidth={1.6}
      strokeLinejoin="round"
    />
    <Path
      d="M12 18.6c-.2 0-.4-.08-.55-.22L6.2 13.1C4.4 11.2 4.5 8.2 6.4 6.5c1.5-1.3 3.6-1.1 5 .3l.6.7.6-.7c1.4-1.4 3.5-1.6 5-.3 1.9 1.7 2 4.7.2 6.6l-5.25 5.28c-.15.14-.35.22-.55.22z"
      stroke={color}
      strokeWidth={1.6}
      strokeLinejoin="round"
    />
  </SvgIcon>
);

export const IconWine = ({ color = '#6B7280', size = 18 }) => (
  <SvgIcon size={size}>
    <Path
      d="M7.5 4h9l-1.5 8.5c-.4 2.2-2.2 3.8-4.5 3.8s-4.1-1.6-4.5-3.8L7.5 4z"
      stroke={color}
      strokeWidth={1.6}
      strokeLinejoin="round"
    />
    <Path
      d="M12 16.5V21M9.5 21h5M8.2 9.5h7.6"
      stroke={color}
      strokeWidth={1.6}
      strokeLinecap="round"
    />
  </SvgIcon>
);

export const IconSmoke = ({ color = '#6B7280', size = 18 }) => (
  <SvgIcon size={size}>
    <Path
      d="M3 16.5h12.5a1.5 1.5 0 001.5-1.5v-1a1.5 1.5 0 00-1.5-1.5H3v4z"
      stroke={color}
      strokeWidth={1.6}
      strokeLinejoin="round"
    />
    <Path d="M17 13.5h2.5" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
    <Path
      d="M19 9.2c.8-.6.8-1.6 0-2.2M21 7.6c.9-.7.9-1.9 0-2.6"
      stroke={color}
      strokeWidth={1.5}
      strokeLinecap="round"
    />
  </SvgIcon>
);

export const IconFaith = ({ color = '#6B7280', size = 18 }) => (
  <SvgIcon size={size}>
    <Path
      d="M12 3.5l7 6.2V20H5V9.7L12 3.5z"
      stroke={color}
      strokeWidth={1.6}
      strokeLinejoin="round"
    />
    <Path
      d="M12 3.5V8M9.5 20v-5h5v5"
      stroke={color}
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </SvgIcon>
);

export const IconLanguage = ({ color = '#6B7280', size = 18 }) => (
  <SvgIcon size={size}>
    <Circle cx="12" cy="12" r="8.2" stroke={color} strokeWidth={1.6} />
    <Path
      d="M4.5 12h15M12 3.8c2.2 2.4 3.3 5.2 3.3 8.2S14.2 17.8 12 20.2M12 3.8C9.8 6.2 8.7 9 8.7 12s1.1 5.8 3.3 8.2"
      stroke={color}
      strokeWidth={1.5}
      strokeLinecap="round"
    />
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
