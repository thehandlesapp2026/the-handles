import colors from '../../../../shared/design-tokens/colors.json';
import typography from '../../../../shared/design-tokens/typography.json';
import spacing from '../../../../shared/design-tokens/spacing.json';
import radius from '../../../../shared/design-tokens/radius.json';
import shadows from '../../../../shared/design-tokens/shadows.json';

export const designTokens = {
  colors,
  typography,
  spacing,
  radius,
  shadows,
};

export const getTheme = (mode = 'light') => {
  const palette = mode === 'dark' ? colors.dark : colors.light;
  const elevation = mode === 'dark' ? shadows.dark : shadows.light;

  return {
    mode,
    brand: colors.brand,
    colors: palette,
    typography,
    spacing,
    radius,
    shadows: elevation,
  };
};
