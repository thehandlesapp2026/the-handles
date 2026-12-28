import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import AppText from '../AppText';
import {
  IconEveryone,
  IconMen,
  IconNonBinary,
  IconSelfDescribe,
  IconWomen,
} from '../icons/GenderIcons';
import { IconMore } from '../icons/SvgIcon';
import { ACCENT, CANVAS, INK, INK_LINE, INK_MUTED } from '../../theme/brand';

const GENDER_ICONS = {
  women: IconWomen,
  men: IconMen,
  nonbinary: IconNonBinary,
  self: IconSelfDescribe,
  everyone: IconEveryone,
};

const resolveSource = (image) => {
  if (!image) return null;
  if (typeof image === 'number') return image;
  if (typeof image === 'string') return { uri: image };
  return image;
};

/**
 * Signup selection grid — photos for cities; outline tiles for glyphs/symbols.
 */
const SelectionGrid = ({
  options = [],
  selected,
  multi = false,
  onSelect,
  columns = 3,
  compact = false,
  rows = false,
}) => {
  const isActive = (id) =>
    multi ? Array.isArray(selected) && selected.includes(id) : selected === id;

  if (rows) {
    return (
      <View style={styles.rowsWrap}>
        {options.map((option) => {
          const active = isActive(option.id);
          return (
            <Pressable
              key={option.id}
              onPress={() => onSelect?.(option)}
              style={[styles.rowCard, active && styles.rowCardActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              {option.icon === 'more' ? (
                <IconMore color={active ? '#FFFFFF' : INK} size={34} />
              ) : (
                <Text
                  style={[styles.rowGlyph, { color: active ? '#FFFFFF' : INK }]}
                  allowFontScaling={false}
                >
                  {option.glyph || (option.label || '?').slice(0, 1)}
                </Text>
              )}
              <Text
                style={[styles.rowLabel, { color: active ? '#FFFFFF' : INK }]}
                numberOfLines={1}
                allowFontScaling={false}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    );
  }

  return (
    <View style={[styles.wrap, compact && styles.wrapCompact]}>
      {options.map((option) => (
        <GridCell
          key={option.id}
          option={option}
          active={isActive(option.id)}
          columns={columns}
          compact={compact}
          onPress={() => onSelect?.(option)}
        />
      ))}
    </View>
  );
};

const GridCell = ({ option, active, columns, compact, onPress }) => {
  const [failed, setFailed] = useState(false);
  const source = resolveSource(option.image);

  useEffect(() => {
    setFailed(false);
  }, [option.id, option.image]);

  const showPhoto = Boolean(source) && !failed;
  const Icon = GENDER_ICONS[option.icon];
  const showGlyph = Boolean(option.glyph) && !showPhoto && !Icon;
  const widthPct = `${100 / columns - (columns >= 3 ? 1.8 : 3)}%`;

  if (Icon) {
    return (
      <Pressable
        onPress={onPress}
        style={[styles.cell, styles.iconCell, { width: widthPct }]}
      >
        <View style={[styles.iconCard, active && styles.iconCardFilled]}>
          <View style={styles.iconFrame}>
            <Icon size={48} color={active ? '#FFFFFF' : undefined} />
          </View>
        </View>
        <AppText
          align="center"
          style={[styles.iconLabel, active && styles.iconLabelActive]}
        >
          {option.label}
        </AppText>
      </Pressable>
    );
  }

  return (
    <Pressable onPress={onPress} style={[styles.cell, { width: widthPct }]}>
      <View
        style={[
          styles.tile,
          compact && styles.tileCompact,
          showGlyph && styles.tileOutline,
          showGlyph && compact && styles.tileOutlineCompact,
          showGlyph && !active && styles.tileOutlineIdle,
          showGlyph && active && styles.tileFilled,
          showPhoto && active && styles.tileActive,
          showPhoto && styles.tilePhoto,
        ]}
      >
        {showPhoto ? (
          <Image
            source={source}
            style={styles.image}
            resizeMode="cover"
            onError={() => setFailed(true)}
            accessibilityIgnoresInvertColors
          />
        ) : showGlyph ? (
          <Text
            style={[
              styles.glyph,
              compact && styles.glyphCompact,
              option.glyph.length > 1 ? styles.glyphWide : null,
              option.glyph.length > 1 && compact ? styles.glyphWideCompact : null,
              option.glyphFont ? styles.glyphScript : styles.glyphLatin,
              compact && !option.glyphFont ? styles.glyphLatinCompact : null,
              {
                color: active ? '#FFFFFF' : INK,
                // Custom script fonts are Regular-only; fontWeight can break Android
                // glyph lookup (… fallback). Use faux-bold via shadow instead.
                ...(option.glyphFont
                  ? {
                      fontFamily: option.glyphFont,
                      fontWeight: 'normal',
                      textShadowColor: active ? '#FFFFFF' : INK,
                      textShadowOffset: { width: 0.7, height: 0 },
                      textShadowRadius: 0.4,
                    }
                  : { fontWeight: '700' }),
              },
            ]}
            numberOfLines={1}
            allowFontScaling={false}
          >
            {option.glyph}
          </Text>
        ) : (
          <Text
            style={[
              styles.glyphFallback,
              compact && styles.glyphFallbackCompact,
              { color: active ? '#FFFFFF' : INK },
            ]}
            allowFontScaling={false}
          >
            {(option.label || '?').slice(0, 1)}
          </Text>
        )}
        {active && showPhoto ? <View style={styles.check} /> : null}
      </View>
      <Text
        style={[
          styles.label,
          showGlyph ? styles.labelBold : null,
          compact && styles.labelCompact,
          active ? styles.labelActive : showGlyph ? styles.labelBoldIdle : styles.labelIdle,
        ]}
        numberOfLines={2}
        allowFontScaling={false}
      >
        {option.label}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 16,
  },
  wrapCompact: {
    rowGap: 10,
  },
  rowsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignSelf: 'center',
    // Two fixed squares per row so 3 rows fit on screen without scrolling.
    width: 2 * 124 + 16,
    gap: 16,
  },
  rowCard: {
    width: 124,
    height: 124,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 8,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: INK_LINE,
    backgroundColor: CANVAS,
  },
  rowCardActive: {
    backgroundColor: '#00ABBB',
    borderColor: '#00ABBB',
  },
  rowGlyph: {
    width: 44,
    fontSize: 30,
    lineHeight: 40,
    fontWeight: '700',
    textAlign: 'center',
    includeFontPadding: false,
  },
  rowLabel: {
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 19,
    fontFamily: 'Gabarito-600',
    fontWeight: '700',
  },
  cell: {
    alignItems: 'center',
    marginBottom: 2,
  },
  iconCell: {
    marginBottom: 14,
  },
  iconCard: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#C7C7C7',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    marginBottom: 8,
    overflow: 'hidden',
  },
  iconCardFilled: {
    borderColor: '#00ABBB',
    borderWidth: 2,
    backgroundColor: '#00ABBB',
  },
  iconFrame: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconLabel: {
    color: '#000000',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  iconLabelActive: {
    color: '#00ABBB',
    fontWeight: '700',
  },
  tile: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#EEF3F5',
    borderWidth: 1.5,
    borderColor: 'transparent',
    marginBottom: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  tileCompact: {
    aspectRatio: 1,
    borderRadius: 14,
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  tileOutline: {
    backgroundColor: CANVAS,
    borderRadius: 20,
    overflow: 'visible',
  },
  tileOutlineCompact: {
    borderRadius: 14,
  },
  tileOutlineIdle: {
    borderColor: INK_LINE,
  },
  tileActive: {
    borderColor: ACCENT,
    borderWidth: 2,
  },
  tilePhoto: {
    alignItems: 'stretch',
    justifyContent: 'flex-start',
    paddingHorizontal: 0,
    backgroundColor: '#DDE5E8',
  },
  tileFilled: {
    backgroundColor: '#00ABBB',
    borderColor: '#00ABBB',
    borderWidth: 2,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  glyph: {
    width: 52,
    height: 52,
    fontSize: 34,
    letterSpacing: 0,
    lineHeight: 52,
    textAlign: 'center',
    includeFontPadding: false,
  },
  glyphCompact: {
    width: 36,
    height: 36,
    fontSize: 24,
    lineHeight: 36,
  },
  glyphLatin: {
    fontSize: 38,
    fontWeight: '700',
  },
  glyphLatinCompact: {
    fontSize: 26,
  },
  glyphScript: {
    fontSize: 36,
  },
  glyphWide: {
    fontSize: 30,
    lineHeight: 52,
  },
  glyphWideCompact: {
    fontSize: 22,
    lineHeight: 36,
  },
  glyphFallback: {
    width: 48,
    height: 48,
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 48,
    textAlign: 'center',
  },
  glyphFallbackCompact: {
    width: 34,
    height: 34,
    fontSize: 20,
    lineHeight: 34,
  },
  check: {
    position: 'absolute',
    right: 8,
    top: 8,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: ACCENT,
    borderWidth: 2,
    borderColor: '#fff',
  },
  label: {
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 17,
    fontFamily: 'Gabarito-600',
    fontWeight: '700',
  },
  labelBold: {
    fontSize: 14,
    lineHeight: 18,
    fontFamily: 'Gabarito-600',
    fontWeight: '700',
  },
  labelCompact: {
    fontSize: 12,
    lineHeight: 15,
  },
  labelBoldIdle: {
    color: INK,
  },
  labelIdle: {
    color: INK_MUTED,
  },
  labelActive: {
    color: ACCENT,
  },
});

export default SelectionGrid;
