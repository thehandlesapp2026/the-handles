import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import AppText from '../AppText';
import InterestCategoryIcon from '../icons/InterestCategoryIcons';
import { INTEREST_CATEGORIES } from '../../data/onboardingOptions';
import { BrandFont } from '../../theme/fonts';
import { ACCENT, INK } from '../../theme/brand';

const TEAL = '#00ABBB';
const MAX_SELECTED = 12;

/**
 * Compact interests picker: category row + fixed-height option chips.
 * Category icons use the same react-native-svg icon class as the rest of the app.
 */
const InterestPicker = ({
  selected = [],
  onToggle,
  onAddCustom,
  allowCustom = true,
}) => {
  const [activeId, setActiveId] = useState(INTEREST_CATEGORIES[0]?.id);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');

  const active = useMemo(
    () => INTEREST_CATEGORIES.find((c) => c.id === activeId) || INTEREST_CATEGORIES[0],
    [activeId],
  );

  const commitCustom = () => {
    const next = draft.trim();
    if (!next) return;
    onAddCustom?.(next);
    setDraft('');
    setAdding(false);
  };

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

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.cats}
      >
        {INTEREST_CATEGORIES.map((cat) => {
          const on = cat.id === active?.id;
          return (
            <Pressable
              key={cat.id}
              onPress={() => setActiveId(cat.id)}
              style={[styles.cat, on && styles.catOn]}
            >
              <InterestCategoryIcon
                id={cat.id}
                size={16}
                color={on ? TEAL : INK}
              />
              <AppText style={[styles.catText, on && styles.catTextOn]} numberOfLines={1}>
                {cat.label}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.panel}>
        <ScrollView
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {(active?.options || []).map((choice) => {
            const on = selected.includes(choice);
            const blocked = !on && selected.length >= MAX_SELECTED;
            return (
              <Pressable
                key={choice}
                disabled={blocked}
                onPress={() => onToggle?.(choice)}
                style={[
                  styles.chip,
                  on && styles.chipOn,
                  blocked && styles.chipBlocked,
                ]}
              >
                <AppText style={[styles.chipText, on && styles.chipTextOn]}>
                  {choice}
                </AppText>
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
        </ScrollView>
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
  cats: {
    gap: 8,
    paddingBottom: 10,
    paddingRight: 8,
    alignItems: 'center',
  },
  cat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D5D5D5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
    maxWidth: 240,
  },
  catOn: {
    borderColor: TEAL,
    backgroundColor: 'rgba(0,171,187,0.12)',
  },
  catText: {
    fontSize: 12,
    color: INK,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
    flexShrink: 1,
  },
  catTextOn: { color: TEAL },
  panel: {
    height: 220,
    borderWidth: 1,
    borderColor: '#E4E4E4',
    borderRadius: 18,
    backgroundColor: '#FAFAFA',
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingBottom: 8,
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
