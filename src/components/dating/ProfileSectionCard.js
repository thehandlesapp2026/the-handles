import React from 'react';
import { StyleSheet, View } from 'react-native';
import AppText from '../AppText';
import { INK, INK_MUTED } from '../../theme/brand';
import { BrandFont } from '../../theme/fonts';

/**
 * Hinge-style profile section card — only render when there is content.
 */
const ProfileSectionCard = ({ title, children, style }) => {
  if (!children) return null;
  return (
    <View style={[styles.card, style]}>
      {title ? <AppText style={styles.title}>{title}</AppText> : null}
      {typeof children === 'string' ? (
        <AppText style={styles.body}>{children}</AppText>
      ) : (
        children
      )}
    </View>
  );
};

export const ProfileChipRow = ({ items = [] }) => {
  const list = (items || []).filter(Boolean);
  if (!list.length) return null;
  return (
    <View style={styles.chips}>
      {list.map((label) => (
        <View key={label} style={styles.chip}>
          <AppText style={styles.chipText}>{label}</AppText>
        </View>
      ))}
    </View>
  );
};

export const ProfileFactRow = ({ label, value }) => {
  if (!value) return null;
  return (
    <View style={styles.factRow}>
      <AppText style={styles.factLabel}>{label}</AppText>
      <AppText style={styles.factValue}>{value}</AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: 16,
    padding: 18,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
  },
  title: {
    fontSize: 12,
    fontWeight: '700',
    color: INK_MUTED,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    fontFamily: BrandFont.ui,
    marginBottom: 10,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    color: INK,
    fontFamily: BrandFont.uiRegular,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(0,171,187,0.1)',
  },
  chipText: {
    color: INK,
    fontSize: 14,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
  },
  factRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0,0,0,0.08)',
  },
  factLabel: {
    color: INK_MUTED,
    fontSize: 14,
    fontFamily: BrandFont.uiRegular,
    flex: 1,
  },
  factValue: {
    color: INK,
    fontSize: 14,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
    flex: 1.2,
    textAlign: 'right',
  },
});

export default ProfileSectionCard;
