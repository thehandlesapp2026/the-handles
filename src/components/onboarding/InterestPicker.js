import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import AppText from '../AppText';
import InterestCategoryIcon from '../icons/InterestCategoryIcons';
import { INTEREST_CATEGORIES, MAX_INTERESTS } from '../../data/onboardingOptions';
import { BrandFont } from '../../theme/fonts';
import { ACCENT, INK } from '../../theme/brand';

const TEAL = '#00ABBB';
const MAX_SELECTED = MAX_INTERESTS;

/**
 * Interests picker: vertical category list; tapping a category opens its
 * option chips directly below it (accordion).
 */
const InterestPicker = ({
  selected = [],
  onToggle,
  onAddCustom,
  allowCustom = true,
}) => {
  const [activeId, setActiveId] = useState(INTEREST_CATEGORIES[0]?.id || null);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');

  const commitCustom = () => {
    const next = draft.trim();
    if (!next) return;
    onAddCustom?.(next);
    setDraft('');
    setAdding(false);
  };

  const renderOptions = (cat) => (
    <View style={styles.chips}>
      {(cat.options || []).map((choice) => {
        const on = selected.includes(choice);
        const blocked = !on && selected.length >= MAX_SELECTED;
        return (
          <Pressable
            key={choice}
            disabled={blocked}
            onPress={() => onToggle?.(choice)}
            style={[styles.chip, on && styles.chipOn, blocked && styles.chipBlocked]}
          >
            <AppText style={[styles.chipText, on && styles.chipTextOn]}>{choice}</AppText>
          </Pressable>
        );
      })}

      {allowCustom ? (
        adding ? (
          <View style={styles.addField}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Your interest"
              placeholderTextColor="#CFCFCF"
              autoFocus
              maxLength={28}
              selectionColor={TEAL}
              style={styles.addInput}
              onSubmitEditing={commitCustom}
            />
            <Pressable onPress={commitCustom} style={styles.addConfirm}>
              <AppText style={styles.addConfirmText}>Add</AppText>
            </Pressable>
          </View>
        ) : (
          <Pressable
            onPress={() => setAdding(true)}
            style={styles.chip}
            disabled={selected.length >= MAX_SELECTED}
          >
            <AppText style={styles.chipText}>Others+</AppText>
          </Pressable>
        )
      ) : null}
    </View>
  );

  return (
    <View style={styles.root}>
      {selected.length ? (
        <View style={styles.selectedWrap}>
          <AppText style={styles.selectedLabel}>
            Selected · {selected.length}/{MAX_SELECTED}
          </AppText>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.selectedRow}
          >
            {selected.map((item) => (
              <Pressable
                key={item}
                onPress={() => onToggle?.(item)}
                style={styles.selectedChip}
              >
                <AppText style={styles.selectedChipText}>{item} ×</AppText>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}

      <View style={styles.cats}>
        {INTEREST_CATEGORIES.map((cat) => {
          const on = cat.id === activeId;
          const picked = (cat.options || []).filter((o) => selected.includes(o)).length;
          return (
            <View key={cat.id} style={[styles.catBlock, on && styles.catBlockOn]}>
              <Pressable
                onPress={() => {
                  setAdding(false);
                  setActiveId(on ? null : cat.id);
                }}
                style={styles.cat}
                accessibilityRole="button"
                accessibilityState={{ expanded: on }}
              >
                <InterestCategoryIcon id={cat.id} size={18} color={on ? TEAL : INK} />
                <AppText style={[styles.catText, on && styles.catTextOn]} numberOfLines={1}>
                  {cat.label}
                </AppText>
                {picked ? (
                  <View style={styles.catCount}>
                    <AppText style={styles.catCountText}>{picked}</AppText>
                  </View>
                ) : null}
                <AppText style={[styles.chevron, on && styles.catTextOn]}>
                  {on ? '−' : '+'}
                </AppText>
              </Pressable>
              {on ? renderOptions(cat) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { width: '100%' },
  selectedWrap: { marginBottom: 10 },
  selectedLabel: {
    fontSize: 12,
    color: '#5F5F5F',
    marginBottom: 6,
    fontFamily: BrandFont.uiRegular,
  },
  selectedRow: { gap: 8, paddingRight: 8 },
  selectedChip: {
    backgroundColor: TEAL,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  selectedChipText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
  },
  cats: { gap: 8 },
  catBlock: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  catBlockOn: {
    borderColor: TEAL,
    backgroundColor: '#FAFEFE',
  },
  cat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    minHeight: 50,
  },
  catText: {
    flex: 1,
    fontSize: 14,
    color: INK,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
  },
  catTextOn: { color: TEAL },
  catCount: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    backgroundColor: TEAL,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catCountText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  chevron: {
    width: 20,
    textAlign: 'center',
    fontSize: 20,
    lineHeight: 22,
    color: '#8A8A8A',
    fontWeight: '600',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 12,
    paddingBottom: 14,
    paddingTop: 2,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: '#F1F5F6',
  },
  chipOn: { backgroundColor: ACCENT },
  chipBlocked: { opacity: 0.45 },
  chipText: {
    fontWeight: '600',
    fontSize: 13,
    color: INK,
    fontFamily: BrandFont.ui,
  },
  chipTextOn: { color: '#FFFFFF' },
  addField: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: TEAL,
    backgroundColor: '#FFFFFF',
    paddingLeft: 12,
    paddingRight: 4,
    paddingVertical: 2,
    gap: 6,
    minWidth: 160,
  },
  addInput: {
    flex: 1,
    minWidth: 80,
    fontSize: 13,
    fontWeight: '600',
    color: INK,
    paddingVertical: 6,
  },
  addConfirm: {
    backgroundColor: TEAL,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  addConfirmText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
});

export default InterestPicker;
