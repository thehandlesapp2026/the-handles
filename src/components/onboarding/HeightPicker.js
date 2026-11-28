import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import AppText from '../AppText';
import { INK, INK_LINE, INK_MUTED } from '../../theme/brand';

const ITEM_H = 40;
const VISIBLE = 5;
const PAD = ITEM_H * Math.floor(VISIBLE / 2);
const FEET = [4, 5, 6, 7];
const INCHES = Array.from({ length: 12 }, (_, i) => i);

const parseHeight = (value) => {
  if (!value || typeof value !== 'string') {
    return { feet: 5, inches: 8 };
  }
  const match = value.trim().match(/^(\d+)\s*['′]\s*(\d+)\s*["″]?$/);
  if (!match) {
    return { feet: 5, inches: 8 };
  }
  const feet = Math.min(7, Math.max(4, parseInt(match[1], 10)));
  let inches = Math.min(11, Math.max(0, parseInt(match[2], 10)));
  if (feet === 7) inches = 0;
  if (feet === 4 && inches < 0) inches = 0;
  return { feet, inches };
};

const formatHeight = (feet, inches) => `${feet}'${inches}"`;

const totalInches = (feet, inches) => feet * 12 + inches;
const toCm = (feet, inches) => Math.round(totalInches(feet, inches) * 2.54);

const inchesForFeet = (feet) => (feet === 7 ? [0] : INCHES);

const Wheel = ({ data, value, onChange }) => {
  const ref = useRef(null);
  const index = Math.max(0, data.indexOf(value));

  useEffect(() => {
    const timer = setTimeout(() => {
      ref.current?.scrollTo({ y: index * ITEM_H, animated: false });
    }, 16);
    return () => clearTimeout(timer);
  }, [index, data]);

  const commit = (y) => {
    const next = Math.round(y / ITEM_H);
    const clamped = Math.min(Math.max(next, 0), data.length - 1);
    onChange(data[clamped]);
  };

  return (
    <View style={styles.wheel}>
      <ScrollView
        ref={ref}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_H}
        decelerationRate="fast"
        nestedScrollEnabled
        onMomentumScrollEnd={(e) => commit(e.nativeEvent.contentOffset.y)}
        onScrollEndDrag={(e) => commit(e.nativeEvent.contentOffset.y)}
        contentContainerStyle={{ paddingVertical: PAD }}
      >
        {data.map((item, i) => {
          const active = i === index;
          return (
            <Pressable
              key={`${item}-${i}`}
              onPress={() => {
                onChange(item);
                ref.current?.scrollTo({ y: i * ITEM_H, animated: false });
              }}
              style={styles.item}
            >
              <AppText
                align="center"
                color={active ? INK : INK_MUTED}
                style={[styles.itemText, active && styles.itemTextActive]}
              >
                {item}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
};

const HeightPicker = ({ value, onChange }) => {
  const initial = parseHeight(value);
  const [feet, setFeet] = useState(initial.feet);
  const [inches, setInches] = useState(initial.inches);

  const inchOptions = useMemo(() => inchesForFeet(feet), [feet]);
  const safeInches = inchOptions.includes(inches) ? inches : inchOptions[0];

  useEffect(() => {
    if (!inchOptions.includes(inches)) {
      setInches(inchOptions[0]);
    }
  }, [feet, inchOptions, inches]);

  useEffect(() => {
    const next = formatHeight(feet, safeInches);
    if (next !== value) onChange?.(next);
  }, [feet, safeInches, onChange, value]);

  const cm = toCm(feet, safeInches);

  return (
    <View style={styles.shell}>
      <View style={styles.preview}>
        <AppText color={INK} style={styles.previewMain}>
          {formatHeight(feet, safeInches)}
        </AppText>
        <AppText color={INK_MUTED} style={styles.cmText}>
          {cm} cm
        </AppText>
      </View>

      <View style={styles.pickerCard}>
        <View pointerEvents="none" style={styles.selectionBand} />
        <View style={styles.columnLabels}>
          <AppText style={styles.columnLabel} color={INK_MUTED}>
            Feet
          </AppText>
          <AppText style={styles.columnLabel} color={INK_MUTED}>
            Inches
          </AppText>
        </View>
        <View style={styles.wheels}>
          <Wheel data={FEET} value={feet} onChange={setFeet} />
          <Wheel data={inchOptions} value={safeInches} onChange={setInches} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  shell: { marginTop: 4 },
  preview: {
    alignItems: 'flex-start',
    marginBottom: 16,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: INK_LINE,
  },
  previewMain: {
    fontSize: 26,
    fontWeight: '600',
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  cmText: {
    fontWeight: '500',
    fontSize: 14,
  },
  pickerCard: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: INK_LINE,
    overflow: 'hidden',
    position: 'relative',
  },
  columnLabels: {
    flexDirection: 'row',
    paddingTop: 10,
    paddingBottom: 4,
  },
  columnLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  wheels: {
    height: ITEM_H * VISIBLE,
    flexDirection: 'row',
  },
  wheel: { flex: 1 },
  item: {
    height: ITEM_H,
    justifyContent: 'center',
  },
  itemText: {
    fontSize: 17,
    fontWeight: '400',
  },
  itemTextActive: {
    fontSize: 18,
    fontWeight: '600',
  },
  selectionBand: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 28 + PAD,
    height: ITEM_H,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: INK_LINE,
    backgroundColor: 'rgba(0,171,187,0.06)',
    zIndex: 0,
  },
});

export default HeightPicker;