import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import InkScaffold from '../../components/layout/InkScaffold';
import AppText from '../../components/AppText';
import { ACCENT, CANVAS, INK, INK_MUTED, LINE, MUTED } from '../../theme/brand';
import {
  DEFAULT_FILTERS,
  loadDiscoverFilters,
  saveDiscoverFilters,
} from '../../services/discoverFilters';

const DISTANCES = [10, 25, 50, 100];
const AGE_PRESETS = [
  { label: '18–25', min: 18, max: 25 },
  { label: '22–35', min: 22, max: 35 },
  { label: '25–40', min: 25, max: 40 },
  { label: '30–50', min: 30, max: 50 },
  { label: '18–50', min: 18, max: 50 },
];
const GENDERS = [
  { id: 'preferred', label: 'My preference' },
  { id: 'Women', label: 'Women' },
  { id: 'Men', label: 'Men' },
  { id: 'Non-binary', label: 'Non-binary' },
  { id: 'Everyone', label: 'Everyone' },
];
const INTENTIONS = [
  'Any',
  'Life partner',
  'Long-term relationship',
  'Short - term',
  'Figuring it out',
  'New friends',
];

const FiltersScreen = ({ navigation, route }) => {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadDiscoverFilters().then(setFilters);
  }, []);

  const ageLabel =
    AGE_PRESETS.find((row) => row.min === filters.ageMin && row.max === filters.ageMax)?.label ||
    `${filters.ageMin}–${filters.ageMax}`;

  const apply = async () => {
    setSaving(true);
    try {
      const next = await saveDiscoverFilters(filters);
      route.params?.onApply?.(next);
      navigation.goBack();
    } finally {
      setSaving(false);
    }
  };

  return (
    <InkScaffold title="Filters">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <AppText variant="hero" color={INK} style={styles.headline}>
          Your preferences
        </AppText>
        <AppText color={INK_MUTED} style={styles.copy}>
          Tune who you see. Dealbreakers stay private. Apply to refresh Discover.
        </AppText>

        <AppText variant="label" color={INK_MUTED}>
          Distance
        </AppText>
        <AppText variant="heading" color={INK} style={styles.value}>
          {filters.distanceKm} km
        </AppText>
        <View style={styles.rowWrap}>
          {DISTANCES.map((value) => (
            <Pressable
              key={value}
              onPress={() => setFilters((prev) => ({ ...prev, distanceKm: value }))}
              style={[styles.chip, filters.distanceKm === value && styles.chipOn]}
            >
              <AppText color={filters.distanceKm === value ? CANVAS : MUTED}>{value} km</AppText>
            </Pressable>
          ))}
        </View>

        <View style={styles.divider} />

        <AppText variant="label" color={INK_MUTED}>
          Age range
        </AppText>
        {AGE_PRESETS.map((row) => {
          const active = filters.ageMin === row.min && filters.ageMax === row.max;
          return (
            <Pressable
              key={row.label}
              onPress={() =>
                setFilters((prev) => ({ ...prev, ageMin: row.min, ageMax: row.max }))
              }
              style={styles.listRow}
            >
              <AppText variant="subheading" color={active ? ACCENT : INK}>
                {row.label}
              </AppText>
              <View style={[styles.dot, active && styles.dotOn]} />
            </Pressable>
          );
        })}

        <Pressable
          onPress={() =>
            setFilters((prev) => ({ ...prev, ageDealbreaker: !prev.ageDealbreaker }))
          }
          style={styles.listRow}
        >
          <View style={{ flex: 1, paddingRight: 16 }}>
            <AppText variant="subheading" color={INK}>
              Age dealbreaker
            </AppText>
            <AppText color={INK_MUTED} style={{ marginTop: 4 }}>
              Only show people in {ageLabel}
            </AppText>
          </View>
          <AppText color={filters.ageDealbreaker ? ACCENT : MUTED}>
            {filters.ageDealbreaker ? 'On' : 'Off'}
          </AppText>
        </Pressable>

        <View style={styles.divider} />

        <AppText variant="label" color={INK_MUTED}>
          Gender · {GENDERS.find((row) => row.id === filters.gender)?.label || 'My preference'}
        </AppText>
        {GENDERS.map((row) => {
          const active = filters.gender === row.id;
          return (
            <Pressable
              key={row.id}
              onPress={() => setFilters((prev) => ({ ...prev, gender: row.id }))}
              style={styles.listRow}
            >
              <AppText color={active ? ACCENT : INK}>{row.label}</AppText>
              <View style={[styles.dot, active && styles.dotOn]} />
            </Pressable>
          );
        })}

        <View style={styles.divider} />

        <AppText variant="label" color={INK_MUTED}>
          Relationship intentions · {filters.intention || 'Any'}
        </AppText>
        {INTENTIONS.map((value) => {
          const active = filters.intention === value;
          return (
            <Pressable
              key={value}
              onPress={() => setFilters((prev) => ({ ...prev, intention: value }))}
              style={styles.listRow}
            >
              <AppText color={active ? ACCENT : INK}>{value}</AppText>
              <View style={[styles.dot, active && styles.dotOn]} />
            </Pressable>
          );
        })}

        <Pressable
          style={({ pressed }) => [styles.cta, { opacity: pressed || saving ? 0.85 : 1 }]}
          onPress={apply}
          disabled={saving}
        >
          <AppText variant="button" color={CANVAS} align="center">
            {saving ? 'Saving…' : 'Apply filters'}
          </AppText>
        </Pressable>
      </ScrollView>
    </InkScaffold>
  );
};

const styles = StyleSheet.create({
  content: { paddingBottom: 40 },
  headline: { letterSpacing: -0.8, marginBottom: 10 },
  copy: { marginBottom: 28, lineHeight: 22 },
  value: { marginTop: 8, marginBottom: 12, letterSpacing: -0.4 },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: LINE,
  },
  chipOn: { backgroundColor: INK, borderColor: INK },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: LINE,
    marginVertical: 18,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(30,33,45,0.12)',
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: 'rgba(30,33,45,0.28)',
  },
  dotOn: { backgroundColor: ACCENT, borderColor: ACCENT },
  cta: {
    marginTop: 28,
    minHeight: 56,
    borderRadius: 999,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default FiltersScreen;
