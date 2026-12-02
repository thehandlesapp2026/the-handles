import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BrandFont } from '../../theme/fonts';

const ITEM_H = 48;
const VISIBLE = 5;
const PAD = ITEM_H * Math.floor(VISIBLE / 2);
const FEET = [3, 4, 5, 6, 7];
const INCHES = Array.from({ length: 12 }, (_, i) => i);
const CM_OPTIONS = Array.from({ length: 81 }, (_, i) => 140 + i);

const parseHeight = (value) => {
  if (!value || typeof value !== 'string') {
    return { feet: 5, inches: 5, unit: 'ft' };
  }
  const cmMatch = value.trim().match(/^(\d+)\s*cm$/i);
  if (cmMatch) {
    const cm = Math.min(220, Math.max(140, parseInt(cmMatch[1], 10)));
    const total = Math.round(cm / 2.54);
    return {
      feet: Math.min(7, Math.max(3, Math.floor(total / 12))),
      inches: total % 12,
      cm,
      unit: 'cm',
    };
  }
  const match = value.trim().match(/^(\d+)\s*['′]\s*(\d+)\s*["″]?$/);
  if (!match) {
    return { feet: 5, inches: 5, unit: 'ft' };
  }
  const feet = Math.min(7, Math.max(3, parseInt(match[1], 10)));
  let inches = Math.min(11, Math.max(0, parseInt(match[2], 10)));
  if (feet === 7) inches = 0;
  return { feet, inches, unit: 'ft' };
};

const formatFt = (feet, inches) => `${feet}'${inches}"`;
const totalInches = (feet, inches) => feet * 12 + inches;
const toCm = (feet, inches) => Math.round(totalInches(feet, inches) * 2.54);
const fromCm = (cm) => {
  const total = Math.round(cm / 2.54);
  return { feet: Math.floor(total / 12), inches: total % 12 };
};

const Wheel = ({ data, value, onChange }) => {
  const ref = useRef(null);
  const index = Math.max(0, data.indexOf(value));
  const scrolling = useRef(false);

  useEffect(() => {
    if (scrolling.current) return undefined;
    const timer = setTimeout(() => {
      ref.current?.scrollTo({ y: index * ITEM_H, animated: false });
    }, 40);
    return () => clearTimeout(timer);
  }, [index, data]);

  const commit = (y) => {
    const next = Math.round(y / ITEM_H);
    const clamped = Math.min(Math.max(next, 0), data.length - 1);
    scrolling.current = false;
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
        disableIntervalMomentum
        onScrollBeginDrag={() => {
          scrolling.current = true;
        }}
        onMomentumScrollEnd={(e) => commit(e.nativeEvent.contentOffset.y)}
        onScrollEndDrag={(e) => {
          const y = e.nativeEvent.contentOffset.y;
          if (!e.nativeEvent.velocity || Math.abs(e.nativeEvent.velocity.y) < 0.05) {
            commit(y);
          }
        }}
        contentContainerStyle={{ paddingVertical: PAD }}
      >
        {data.map((item, i) => {
          const dist = Math.abs(i - index);
          const active = dist === 0;
          const opacity = active ? 1 : Math.max(0.22, 1 - dist * 0.35);
          return (
            <Pressable
              key={`${item}-${i}`}
              onPress={() => {
                onChange(item);
                scrolling.current = false;
                ref.current?.scrollTo({ y: i * ITEM_H, animated: true });
              }}
              style={styles.item}
            >
              <Text
                style={[
                  styles.itemText,
                  { opacity },
                  active && styles.itemTextActive,
                ]}
              >
                {item}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
};

const HeightPicker = ({ value, onChange }) => {
  const initial = parseHeight(value);
  const [unit, setUnit] = useState(initial.unit === 'cm' ? 'cm' : 'ft');
  const [feet, setFeet] = useState(initial.feet);
  const [inches, setInches] = useState(initial.inches);
  const [cm, setCm] = useState(initial.cm || toCm(initial.feet, initial.inches));

  const inchOptions = useMemo(() => (feet === 7 ? [0] : INCHES), [feet]);
  const safeInches = inchOptions.includes(inches) ? inches : inchOptions[0];

  useEffect(() => {
    if (!inchOptions.includes(inches)) setInches(inchOptions[0]);
  }, [feet, inchOptions, inches]);

  useEffect(() => {
    if (unit === 'ft') {
      const next = formatFt(feet, safeInches);
      if (next !== value) onChange?.(next);
      setCm(toCm(feet, safeInches));
    } else {
      const next = `${cm} cm`;
      if (next !== value) onChange?.(next);
      const converted = fromCm(cm);
      setFeet(converted.feet);
      setInches(converted.inches);
    }
  }, [unit, feet, safeInches, cm, onChange, value]);

  const switchUnit = (next) => {
    if (next === unit) return;
    if (next === 'cm') {
      setCm(toCm(feet, safeInches));
    } else {
      const converted = fromCm(cm);
      setFeet(Math.min(7, Math.max(3, converted.feet)));
      setInches(converted.inches);
    }
    setUnit(next);
  };

  return (
    <View style={styles.shell}>
      <View style={styles.pickerArea}>
        <View pointerEvents="none" style={styles.centerGuide} />
        {unit === 'ft' ? (
          <View style={styles.wheels}>
            <Wheel data={FEET} value={feet} onChange={setFeet} />
            <Wheel data={inchOptions} value={safeInches} onChange={setInches} />
          </View>
        ) : (
          <View style={styles.wheels}>
            <Wheel data={CM_OPTIONS} value={cm} onChange={setCm} />
          </View>
        )}
        {unit === 'ft' ? (
          <View pointerEvents="none" style={styles.unitHints}>
            <Text style={styles.unitHint}>ft</Text>
            <Text style={styles.unitHint}>in</Text>
          </View>
        ) : (
          <View pointerEvents="none" style={styles.unitHintsSingle}>
            <Text style={styles.unitHint}>cm</Text>
          </View>
        )}
      </View>

      <View style={styles.unitToggle}>
        <Pressable
          onPress={() => switchUnit('ft')}
          style={[styles.unitBtn, unit === 'ft' && styles.unitBtnActive]}
        >
          <Text style={[styles.unitText, unit === 'ft' && styles.unitTextActive]}>FT</Text>
        </Pressable>
        <Pressable
          onPress={() => switchUnit('cm')}
          style={[styles.unitBtn, unit === 'cm' && styles.unitBtnActive]}
        >
          <Text style={[styles.unitText, unit === 'cm' && styles.unitTextActive]}>CM</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  shell: {
    marginTop: 8,
    alignItems: 'center',
  },
  pickerArea: {
    width: '100%',
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.03)',
    overflow: 'hidden',
    position: 'relative',
  },
  centerGuide: {
    position: 'absolute',
    left: 12,
    right: 12,
    top: PAD,
    height: ITEM_H,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0,0,0,0.12)',
    zIndex: 1,
  },
  wheels: {
    height: ITEM_H * VISIBLE,
    flexDirection: 'row',
    width: '100%',
    zIndex: 2,
  },
  wheel: {
    flex: 1,
  },
  unitHints: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: PAD,
    height: ITEM_H,
    flexDirection: 'row',
    zIndex: 3,
    pointerEvents: 'none',
  },
  unitHintsSingle: {
    position: 'absolute',
    right: 28,
    top: PAD,
    height: ITEM_H,
    justifyContent: 'center',
    zIndex: 3,
  },
  unitHint: {
    flex: 1,
    textAlign: 'right',
    paddingRight: 18,
    marginTop: 14,
    fontSize: 13,
    color: 'rgba(0,0,0,0.35)',
    fontFamily: BrandFont.uiRegular,
  },
  item: {
    height: ITEM_H,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemText: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '500',
    color: '#1C1C1C',
    fontFamily: BrandFont.uiRegular,
    textAlign: 'center',
  },
  itemTextActive: {
    fontSize: 24,
    fontWeight: '700',
    fontFamily: BrandFont.ui,
  },
  unitToggle: {
    marginTop: 22,
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.06)',
    borderRadius: 999,
    padding: 3,
  },
  unitBtn: {
    minWidth: 52,
    height: 34,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  unitBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  unitText: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(0,0,0,0.35)',
    fontFamily: BrandFont.ui,
  },
  unitTextActive: {
    color: '#1C1C1C',
  },
});

export default HeightPicker;
