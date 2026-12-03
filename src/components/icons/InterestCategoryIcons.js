import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

const Box = ({ children, size = 18, ...rest }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...rest}>
    {children}
  </Svg>
);

export const IconCatMusic = ({ color = '#1C1C1C', size = 18 }) => (
  <Box size={size}>
    <Path
      d="M9 18a3 3 0 100-6 3 3 0 000 6zM9 15V5l10-2v10"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Circle cx="19" cy="15" r="3" stroke={color} strokeWidth={1.7} />
  </Box>
);

export const IconCatMovies = ({ color = '#1C1C1C', size = 18 }) => (
  <Box size={size}>
    <Rect x="3.5" y="6" width="17" height="12" rx="2" stroke={color} strokeWidth={1.7} />
    <Path d="M8 6l2 3M12 6l2 3M16 6l2 3M8 18l2-3M12 18l2-3M16 18l2-3" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
  </Box>
);

export const IconCatSports = ({ color = '#1C1C1C', size = 18 }) => (
  <Box size={size}>
    <Path
      d="M6.5 10h11M8 7.5h8M8 16.5h8M9.5 10v6.5M14.5 10v6.5"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
    />
    <Circle cx="12" cy="5.5" r="1.6" stroke={color} strokeWidth={1.5} />
  </Box>
);

export const IconCatFood = ({ color = '#1C1C1C', size = 18 }) => (
  <Box size={size}>
    <Path
      d="M5 10c0-3.5 3.1-6 7-6s7 2.5 7 6v1H5v-1z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
    <Path d="M7 11v6.5a2 2 0 002 2h6a2 2 0 002-2V11" stroke={color} strokeWidth={1.7} />
  </Box>
);

export const IconCatTravel = ({ color = '#1C1C1C', size = 18 }) => (
  <Box size={size}>
    <Path
      d="M3.5 12.5l17-7-4.2 15.2-4-5.5-4.8 2.2.5-7.2z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
  </Box>
);

export const IconCatArts = ({ color = '#1C1C1C', size = 18 }) => (
  <Box size={size}>
    <Path
      d="M12 4.5c-4.2 0-7.5 2.8-7.5 6.2 0 2.4 1.6 4.4 4 5.4l-.4 3.4L12 17.8l3.9 1.7-.4-3.4c2.4-1 4-3 4-5.4 0-3.4-3.3-6.2-7.5-6.2z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
    <Circle cx="9.2" cy="10.2" r="1" fill={color} />
    <Circle cx="12" cy="8.8" r="1" fill={color} />
    <Circle cx="14.8" cy="10.2" r="1" fill={color} />
  </Box>
);

export const IconCatTech = ({ color = '#1C1C1C', size = 18 }) => (
  <Box size={size}>
    <Rect x="7" y="3.5" width="10" height="17" rx="2" stroke={color} strokeWidth={1.7} />
    <Path d="M10.5 18.5h3" stroke={color} strokeWidth={1.7} strokeLinecap="round" />
  </Box>
);

export const IconCatBooks = ({ color = '#1C1C1C', size = 18 }) => (
  <Box size={size}>
    <Path
      d="M5 5.5h6.5a2 2 0 012 2V20l-2.2-1.4L9 20V7.5a2 2 0 00-2-2H5z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
    <Path
      d="M19 5.5h-6.5a2 2 0 00-2 2V20l2.2-1.4L15 20V7.5a2 2 0 012-2H19z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
  </Box>
);

export const IconCatLifestyle = ({ color = '#1C1C1C', size = 18 }) => (
  <Box size={size}>
    <Path
      d="M8 8.5l1.5-4h5L16 8.5M7 8.5h10l-1.2 11H8.2L7 8.5z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
  </Box>
);

export const IconCatGaming = ({ color = '#1C1C1C', size = 18 }) => (
  <Box size={size}>
    <Path
      d="M5.5 10.5h13a3 3 0 010 6H14l-2 2-2-2H5.5a3 3 0 010-6z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
    <Path d="M8.5 13.5v2M7.5 14.5h2" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
    <Circle cx="15.5" cy="13.2" r="0.9" fill={color} />
    <Circle cx="17.2" cy="14.8" r="0.9" fill={color} />
  </Box>
);

export const IconCatAnimals = ({ color = '#1C1C1C', size = 18 }) => (
  <Box size={size}>
    <Circle cx="12" cy="13" r="5.5" stroke={color} strokeWidth={1.7} />
    <Circle cx="7" cy="7.5" r="2.2" stroke={color} strokeWidth={1.5} />
    <Circle cx="17" cy="7.5" r="2.2" stroke={color} strokeWidth={1.5} />
    <Circle cx="10.2" cy="12.5" r="0.9" fill={color} />
    <Circle cx="13.8" cy="12.5" r="0.9" fill={color} />
  </Box>
);

export const IconCatSocial = ({ color = '#1C1C1C', size = 18 }) => (
  <Box size={size}>
    <Circle cx="8.5" cy="9" r="2.3" stroke={color} strokeWidth={1.6} />
    <Circle cx="15.5" cy="9" r="2.3" stroke={color} strokeWidth={1.6} />
    <Path
      d="M4.5 18.5c.4-2.8 2.4-4.5 4.8-4.5s4.4 1.7 4.8 4.5M10.5 18.5c.4-2.8 2.4-4.5 4.8-4.5s4.4 1.7 4.8 4.5"
      stroke={color}
      strokeWidth={1.6}
      strokeLinecap="round"
    />
  </Box>
);

export const IconCatPersonality = ({ color = '#1C1C1C', size = 18 }) => (
  <Box size={size}>
    <Path
      d="M12 20.2l-7.1-7.2C3.2 11.3 3.3 8.2 5.3 6.6c1.6-1.3 3.9-1.1 5.3.5L12 8.5l1.4-1.4c1.4-1.6 3.7-1.8 5.3-.5 2 1.6 2.1 4.7.4 6.4L12 20.2z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
  </Box>
);

export const IconCatRelationships = ({ color = '#1C1C1C', size = 18 }) => (
  <Box size={size}>
    <Circle cx="9" cy="8.5" r="2.4" stroke={color} strokeWidth={1.6} />
    <Circle cx="15.5" cy="8.5" r="2.4" stroke={color} strokeWidth={1.6} />
    <Path
      d="M5.5 18c.5-2.6 2.2-4 4.2-4 1.3 0 2.4.6 3.3 1.6.9-1 2-1.6 3.3-1.6 2 0 3.7 1.4 4.2 4"
      stroke={color}
      strokeWidth={1.6}
      strokeLinecap="round"
    />
  </Box>
);

export const IconCatCars = ({ color = '#1C1C1C', size = 18 }) => (
  <Box size={size}>
    <Path
      d="M4 14.5l1.5-4.2A2 2 0 017.4 9h9.2a2 2 0 011.9 1.3l1.5 4.2"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
    <Path d="M3.5 14.5h17v3.2a1.3 1.3 0 01-1.3 1.3H4.8a1.3 1.3 0 01-1.3-1.3v-3.2z" stroke={color} strokeWidth={1.7} />
    <Circle cx="7.5" cy="16.2" r="1.1" fill={color} />
    <Circle cx="16.5" cy="16.2" r="1.1" fill={color} />
  </Box>
);

export const IconCatWeekend = ({ color = '#1C1C1C', size = 18 }) => (
  <Box size={size}>
    <Path
      d="M18.5 14.5A6.5 6.5 0 119.2 5.8 5.2 5.2 0 0018.5 14.5z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
  </Box>
);

export const IconCatEntertainment = ({ color = '#1C1C1C', size = 18 }) => (
  <Box size={size}>
    <Circle cx="12" cy="12" r="8" stroke={color} strokeWidth={1.7} />
    <Path d="M8.5 10.2c.4-.6 1-.9 1.6-.9M14 9.3c.6 0 1.2.3 1.6.9" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
    <Path d="M8.8 14.2c.9 1.3 2 2 3.2 2s2.3-.7 3.2-2" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
  </Box>
);

export const IconCatCulture = ({ color = '#1C1C1C', size = 18 }) => (
  <Box size={size}>
    <Path
      d="M5 9.5c0-1.5 1.3-2.5 3.2-3.2C9.4 4.8 10.6 4 12 4s2.6.8 3.8 2.3c1.9.7 3.2 1.7 3.2 3.2v8.8H5V9.5z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
    <Path d="M9 18.3V12M15 18.3V12" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
  </Box>
);

export const IconCatAdventure = ({ color = '#1C1C1C', size = 18 }) => (
  <Box size={size}>
    <Path
      d="M12 4.5l2.2 4.4 4.8.7-3.5 3.4.8 4.8L12 15.6 7.7 17.8l.8-4.8-3.5-3.4 4.8-.7L12 4.5z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
  </Box>
);

export const IconCatWellness = ({ color = '#1C1C1C', size = 18 }) => (
  <Box size={size}>
    <Path
      d="M12 20c-3.2-2.4-7.5-5.4-7.5-10A4.5 4.5 0 0112 7a4.5 4.5 0 017.5 3c0 4.6-4.3 7.6-7.5 10z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
    <Path d="M12 7V4.5M9.5 5.5l1 1.2M14.5 5.5l-1 1.2" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
  </Box>
);

export const IconCatIntellectual = ({ color = '#1C1C1C', size = 18 }) => (
  <Box size={size}>
    <Path
      d="M9.2 14.5c-.9-.7-1.7-1.8-1.7-3.3A4.5 4.5 0 0112 6.7a4.5 4.5 0 014.5 4.5c0 1.5-.8 2.6-1.7 3.3"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
    />
    <Path d="M9.2 14.5h5.6v1.6a1.4 1.4 0 01-1.4 1.4h-2.8a1.4 1.4 0 01-1.4-1.4v-1.6z" stroke={color} strokeWidth={1.6} />
    <Path d="M11 19.2h2" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
  </Box>
);

export const IconCatCreativity = ({ color = '#1C1C1C', size = 18 }) => (
  <Box size={size}>
    <Path
      d="M12 4.5l1.1 3.3 3.5.2-2.7 2.2.9 3.4L12 11.8 9.2 13.6l.9-3.4-2.7-2.2 3.5-.2L12 4.5z"
      stroke={color}
      strokeWidth={1.6}
      strokeLinejoin="round"
    />
    <Path d="M6.5 17.5h11" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
    <Path d="M8 19.5h8" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
  </Box>
);

export const IconCatCommunity = ({ color = '#1C1C1C', size = 18 }) => (
  <Box size={size}>
    <Path
      d="M8 13.5l2.2 2.2L16.5 9.4"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Circle cx="12" cy="12" r="8" stroke={color} strokeWidth={1.7} />
  </Box>
);

const INTEREST_CATEGORY_ICONS = {
  music: IconCatMusic,
  movies: IconCatMovies,
  sports: IconCatSports,
  food: IconCatFood,
  travel: IconCatTravel,
  arts: IconCatArts,
  tech: IconCatTech,
  books: IconCatBooks,
  lifestyle: IconCatLifestyle,
  gaming: IconCatGaming,
  animals: IconCatAnimals,
  social: IconCatSocial,
  personality: IconCatPersonality,
  relationships: IconCatRelationships,
  cars: IconCatCars,
  weekend: IconCatWeekend,
  entertainment: IconCatEntertainment,
  culture: IconCatCulture,
  adventure: IconCatAdventure,
  wellness: IconCatWellness,
  intellectual: IconCatIntellectual,
  creativity: IconCatCreativity,
  community: IconCatCommunity,
};

export const InterestCategoryIcon = ({ id, color = '#1C1C1C', size = 18 }) => {
  const Comp = INTEREST_CATEGORY_ICONS[id] || IconCatPersonality;
  return <Comp color={color} size={size} />;
};

export default InterestCategoryIcon;
