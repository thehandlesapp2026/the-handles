import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BrandFont } from '../../theme/fonts';

const ITEM_H = 48;
const VISIBLE = 5;
const PAD = ITEM_H * Math.floor(VISIBLE / 2);
const YEARS = Array.from({ length: 60 }, (_, i) => new Date().getFullYear() - 18 - i);
const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const pad = (n) => String(n).padStart(2, '0');
const daysInMonth = (year, monthIndex) => new Date(year, monthIndex + 1, 0).getDate();

/** Clean centered wheel — no white boxes; selected row is bold + dark. */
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

const BirthdayPicker = ({ value, onChange }) => {
  const initial =
    value && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? new Date(`${value}T12:00:00`)
      : new Date(new Date().getFullYear() - 25, 0, 1);

  const [year, setYear] = useState(initial.getFullYear());
  const [month, setMonth] = useState(MONTHS[initial.getMonth()]);
  const [day, setDay] = useState(initial.getDate());

  const monthIndex = MONTHS.indexOf(month);
  const days = useMemo(
    () => Array.from({ length: daysInMonth(year, monthIndex) }, (_, i) => i + 1),
    [year, monthIndex],
  );

  const safeDay = Math.min(day, days.length);

  const age = useMemo(() => {
    const birth = new Date(year, monthIndex, safeDay);
    const now = new Date();
    let next = now.getFullYear() - birth.getFullYear();
    const m = now.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) next -= 1;
    return next;
  }, [year, monthIndex, safeDay]);

  useEffect(() => {
    if (day > days.length) setDay(days.length);
  }, [day, days.length]);

  useEffect(() => {
    const next = `${year}-${pad(monthIndex + 1)}-${pad(safeDay)}`;
    if (next !== value) onChange?.(next);
  }, [year, monthIndex, safeDay, onChange, value]);

  return (
    <View style={styles.shell}>
      <Text style={styles.ageHint}>{age} years old</Text>
      <View style={styles.pickerArea}>
        {/* Shared center guide lines — no boxes */}
        <View pointerEvents="none" style={styles.centerGuide} />
        <View style={styles.wheels}>
          <Wheel data={days} value={safeDay} onChange={setDay} />
          <Wheel data={MONTHS} value={month} onChange={setMonth} />
          <Wheel data={YEARS} value={year} onChange={setYear} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  shell: {
    marginTop: 8,
    alignItems: 'center',
  },
  ageHint: {
    marginBottom: 14,
    fontSize: 15,
    color: 'rgba(0,0,0,0.4)',
    fontFamily: BrandFont.uiRegular,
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
    color: '#1C1C1C',
  },
});

export default BirthdayPicker;
