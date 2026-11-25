import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import AppText from '../AppText';
import { INK, INK_LINE, INK_MUTED } from '../../theme/brand';

const ITEM_H = 40;
const VISIBLE = 5;
const PAD = ITEM_H * Math.floor(VISIBLE / 2);
const YEARS = Array.from({ length: 60 }, (_, i) => new Date().getFullYear() - 18 - i);
const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const pad = (n) => String(n).padStart(2, '0');
const daysInMonth = (year, monthIndex) => new Date(year, monthIndex + 1, 0).getDate();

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
      <View style={styles.preview}>
        <AppText color={INK} style={styles.previewDate}>
          {pad(safeDay)} {month} {year}
        </AppText>
        <AppText color={INK_MUTED} style={styles.ageText}>
          {age} years old
        </AppText>
      </View>

      <View style={styles.pickerCard}>
        <View pointerEvents="none" style={styles.selectionBand} />
        <View style={styles.columnLabels}>
          <AppText style={styles.columnLabel} color={INK_MUTED}>Day</AppText>
          <AppText style={styles.columnLabel} color={INK_MUTED}>Month</AppText>
          <AppText style={styles.columnLabel} color={INK_MUTED}>Year</AppText>
        </View>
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
  shell: { marginTop: 4 },
  preview: {
    alignItems: 'flex-start',
    marginBottom: 16,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: INK_LINE,
  },
  previewDate: {
    fontSize: 26,
    fontWeight: '600',
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  ageText: {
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
    // labels (~28) + PAD so band sits on the center row
    top: 28 + PAD,
    height: ITEM_H,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: INK_LINE,
    backgroundColor: 'rgba(0,171,187,0.06)',
    zIndex: 0,
  },
});

export default BirthdayPicker;
