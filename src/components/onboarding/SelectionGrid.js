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
}) => {
  const isActive = (id) =>
    multi ? Array.isArray(selected) && selected.includes(id) : selected === id;

  return (
    <View style={styles.wrap}>
      {options.map((option) => (
        <GridCell
          key={option.id}
          option={option}
          active={isActive(option.id)}
          columns={columns}
          onPress={() => onSelect?.(option)}
        />
      ))}
    </View>
  );
};

const GridCell = ({ option, active, columns, onPress }) => {
  const [failed, setFailed] = useState(false);
  const source = resolveSource(option.image);

  useEffect(() => {
    setFailed(false);
  }, [option.id, option.image]);

  const showPhoto = Boolean(source) && !failed;
  const Icon = GENDER_ICONS[option.icon];
  const showGlyph = Boolean(option.glyph) && !showPhoto && !Icon;
  const widthPct = `${100 / columns - (columns >= 3 ? 2 : 3)}%`;

  if (Icon) {
    return (
      <Pressable
        onPress={onPress}
        style={[styles.cell, styles.iconCell, { width: widthPct }]}
      >
        <View style={[styles.iconCard, active && styles.iconCardFilled]}>
          <Icon size={40} color={active ? '#FFFFFF' : undefined} />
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
          showGlyph && styles.tileOutline,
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
              option.glyph.length > 1 ? styles.glyphWide : null,
              {
                color: active ? '#FFFFFF' : INK,
                fontFamily: option.glyphFont || undefined,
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
              { color: active ? '#FFFFFF' : INK },
            ]}
            allowFontScaling={false}
          >
            {(option.label || '?').slice(0, 1)}
          </Text>
        )}
        {active && showPhoto ? <View style={styles.check} /> : null}
      </View>
      <AppText
        variant="caption"
        color={active ? INK : INK_MUTED}
        align="center"
        style={[styles.label, active && styles.labelActive]}
        numberOfLines={2}
      >
        {option.label}
      </AppText>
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
  cell: {
    alignItems: 'center',
    marginBottom: 2,
  },
  iconCell: {
    marginBottom: 14,
  },
  iconCard: {
    width: '100%',
    aspectRatio: 132 / 124,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#C7C7C7',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    marginBottom: 8,
    overflow: 'visible',
  },
  iconCardFilled: {
    borderColor: '#00ABBB',
    borderWidth: 2,
    backgroundColor: '#00ABBB',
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
  tileOutline: {
    backgroundColor: CANVAS,
    borderRadius: 20,
    overflow: 'visible',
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
    width: 44,
    height: 44,
    fontSize: 30,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 44,
    textAlign: 'center',
    includeFontPadding: false,
  },
  glyphWide: {
    fontSize: 26,
    lineHeight: 44,
  },
  glyphFallback: {
    width: 44,
    height: 44,
    fontSize: 26,
    fontWeight: '700',
    lineHeight: 44,
    textAlign: 'center',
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
    fontWeight: '600',
    lineHeight: 16,
  },
  labelActive: {
    fontWeight: '700',
  },
});

export default SelectionGrid;
