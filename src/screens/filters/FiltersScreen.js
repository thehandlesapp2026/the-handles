import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import InkScaffold from '../../components/layout/InkScaffold';
import AppText from '../../components/AppText';
import { ACCENT, CANVAS, INK, INK_LINE, INK_MUTED } from '../../theme/brand';
import {
  DEFAULT_FILTERS,
  loadFilterForm,
  saveDiscoverFilters,
} from '../../services/discoverFilters';
import { getMyProfile } from '../../services/profileService';
import {
  LANGUAGE_OPTIONS,
  RELIGION_OPTIONS,
  SEXUALITY_OPTIONS,
} from '../../data/onboardingOptions';

const DISTANCES = [10, 25, 50, 100, 150, 200];
const AGE_PRESETS = [
  { label: '18–25', min: 18, max: 25 },
  { label: '22–35', min: 22, max: 35 },
  { label: '25–40', min: 25, max: 40 },
  { label: '30–50', min: 30, max: 50 },
  { label: '18–55', min: 18, max: 55 },
];
const GENDERS = [
  { id: 'preferred', label: 'My preference' },
  { id: 'Women', label: 'Women' },
  { id: 'Men', label: 'Men' },
  { id: 'Non-binary', label: 'Non-binary' },
];
const INTENTIONS = [
  'Any',
  'Life partner',
  'Long-term relationship',
  'Short - term',
  'Figuring it out',
  'New friends',
];
const LIFESTYLE = ['Any', 'Yes', 'Sometimes', 'No', 'Prefer not to say'];
const ANY = { id: 'Any', label: 'Any' };

const ChipRow = ({ options, value, onChange, multi = false }) => (
  <View style={styles.rowWrap}>
    {options.map((item) => {
      const id = typeof item === 'string' ? item : item.id;
      const label = typeof item === 'string' ? item : item.label;
      const active = multi
        ? Array.isArray(value) && value.includes(id)
        : value === id;
      return (
        <Pressable
          key={id}
          onPress={() => {
            if (!multi) {
              onChange(id);
              return;
            }
            const set = new Set(Array.isArray(value) ? value : []);
            if (set.has(id)) set.delete(id);
            else set.add(id);
            onChange([...set]);
          }}
          style={[styles.chip, active && styles.chipOn]}
        >
          <AppText style={[styles.chipText, active && styles.chipTextOn]}>{label}</AppText>
        </Pressable>
      );
    })}
  </View>
);

const FiltersScreen = ({ navigation, route }) => {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [saving, setSaving] = useState(false);
  const [customKm, setCustomKm] = useState('');

  useEffect(() => {
    (async () => {
      const profile = await getMyProfile().catch(() => null);
      const next = await loadFilterForm(profile);
      setFilters(next);
      if (!DISTANCES.includes(next.distanceKm)) {
        setCustomKm(String(next.distanceKm || ''));
      }
    })();
  }, []);

  const patch = (key, value) => setFilters((prev) => ({ ...prev, [key]: value }));

  const ageLabel =
    AGE_PRESETS.find((row) => row.min === filters.ageMin && row.max === filters.ageMax)?.label ||
    `${filters.ageMin}–${filters.ageMax}`;

  const commitCustomKm = () => {
    const n = Math.round(Number(customKm));
    if (!Number.isFinite(n)) return;
    const km = Math.min(500, Math.max(1, n));
    patch('distanceKm', km);
    setCustomKm(String(km));
  };

  const apply = async () => {
    setSaving(true);
    try {
      commitCustomKm();
      const next = await saveDiscoverFilters({
        ...filters,
        distanceKm: (() => {
          const n = Math.round(Number(customKm));
          if (Number.isFinite(n) && customKm.trim()) {
            return Math.min(500, Math.max(1, n));
          }
          return filters.distanceKm;
        })(),
      });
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
          Match the same details people share when they register. Apply to refresh Discover.
        </AppText>

        <AppText variant="label" color={INK_MUTED}>
          Distance · {filters.distanceKm} km
        </AppText>
        <ChipRow
          options={DISTANCES.map((km) => ({ id: km, label: `${km} km` }))}
          value={filters.distanceKm}
          onChange={(km) => {
            patch('distanceKm', km);
            setCustomKm('');
          }}
        />
        <AppText color={INK_MUTED} style={styles.hint}>
          Custom (1–500 km)
        </AppText>
        <TextInput
          value={customKm}
          onChangeText={setCustomKm}
          onBlur={commitCustomKm}
          onSubmitEditing={commitCustomKm}
          keyboardType="number-pad"
          placeholder="e.g. 80"
          placeholderTextColor={INK_MUTED}
          style={styles.input}
        />

        <View style={styles.divider} />

        <AppText variant="label" color={INK_MUTED}>
          Age range · {ageLabel}
        </AppText>
        {AGE_PRESETS.map((row) => {
          const active = filters.ageMin === row.min && filters.ageMax === row.max;
          return (
            <Pressable
              key={row.label}
              onPress={() => setFilters((prev) => ({ ...prev, ageMin: row.min, ageMax: row.max }))}
              style={styles.listRow}
            >
              <AppText variant="subheading" color={active ? ACCENT : INK}>
                {row.label}
              </AppText>
              <View style={[styles.dot, active && styles.dotOn]} />
            </Pressable>
          );
        })}

        <View style={styles.divider} />

        <AppText variant="label" color={INK_MUTED}>
          Gender
        </AppText>
        {GENDERS.map((row) => {
          const active = filters.gender === row.id;
          return (
            <Pressable
              key={row.id}
              onPress={() => patch('gender', row.id)}
              style={styles.listRow}
            >
              <AppText color={active ? ACCENT : INK}>{row.label}</AppText>
              <View style={[styles.dot, active && styles.dotOn]} />
            </Pressable>
          );
        })}

        <View style={styles.divider} />

        <AppText variant="label" color={INK_MUTED}>
          Relationship intentions
        </AppText>
        <ChipRow options={INTENTIONS} value={filters.intention} onChange={(v) => patch('intention', v)} />

        <View style={styles.divider} />

        <AppText variant="label" color={INK_MUTED}>
          Drinking
        </AppText>
        <ChipRow options={LIFESTYLE} value={filters.drinking} onChange={(v) => patch('drinking', v)} />

        <AppText variant="label" color={INK_MUTED} style={styles.sectionGap}>
          Smoking
        </AppText>
        <ChipRow options={LIFESTYLE} value={filters.smoking} onChange={(v) => patch('smoking', v)} />

        <AppText variant="label" color={INK_MUTED} style={styles.sectionGap}>
          Religion
        </AppText>
        <ChipRow
          options={[ANY, ...RELIGION_OPTIONS]}
          value={filters.religion}
          onChange={(v) => patch('religion', v)}
        />

        <AppText variant="label" color={INK_MUTED} style={styles.sectionGap}>
          Sexual orientation
        </AppText>
        <ChipRow
          options={[ANY, ...SEXUALITY_OPTIONS]}
          value={filters.sexuality}
          onChange={(v) => patch('sexuality', v)}
        />

        <AppText variant="label" color={INK_MUTED} style={styles.sectionGap}>
          Languages
        </AppText>
        <AppText color={INK_MUTED} style={styles.hint}>
          Leave empty for any language.
        </AppText>
        <ChipRow
          options={LANGUAGE_OPTIONS}
          value={filters.languages}
          onChange={(v) => patch('languages', v)}
          multi
        />

        <View style={styles.divider} />

        <AppText variant="label" color={INK_MUTED}>
          City
        </AppText>
        <TextInput
          value={filters.city}
          onChangeText={(v) => patch('city', v)}
          placeholder="Any city"
          placeholderTextColor={INK_MUTED}
          autoCapitalize="words"
          style={styles.input}
        />

        <AppText variant="label" color={INK_MUTED} style={styles.sectionGap}>
          Work
        </AppText>
        <TextInput
          value={filters.occupation}
          onChangeText={(v) => patch('occupation', v)}
          placeholder="Any job"
          placeholderTextColor={INK_MUTED}
          style={styles.input}
        />

        <AppText variant="label" color={INK_MUTED} style={styles.sectionGap}>
          College
        </AppText>
        <TextInput
          value={filters.education}
          onChangeText={(v) => patch('education', v)}
          placeholder="Any college"
          placeholderTextColor={INK_MUTED}
          style={styles.input}
        />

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
  hint: { marginTop: 8, marginBottom: 6, fontSize: 13 },
  sectionGap: { marginTop: 18 },
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 12,
    marginBottom: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: INK_LINE,
    backgroundColor: CANVAS,
  },
  chipOn: { backgroundColor: ACCENT, borderColor: ACCENT },
  chipText: { color: INK, fontSize: 14, fontWeight: '600' },
  chipTextOn: { color: '#FFFFFF' },
  input: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: INK_LINE,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: INK,
    backgroundColor: CANVAS,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: INK_LINE,
    marginVertical: 18,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: INK_LINE,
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
