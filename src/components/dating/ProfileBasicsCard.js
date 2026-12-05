import React from 'react';
import { StyleSheet, View } from 'react-native';
import AppText from '../AppText';
import {
  IconBriefcase,
  IconCake,
  IconPeople,
  IconPin,
  IconRuler,
  IconSchool,
  IconSearch,
} from '../icons/SvgIcon';
import { BrandFont } from '../../theme/fonts';
import { INK, INK_MUTED } from '../../theme/brand';

const ICONS = {
  age: IconCake,
  gender: IconPeople,
  height: IconRuler,
  job: IconBriefcase,
  education: IconSchool,
  location: IconPin,
  city: IconPin,
  intention: IconSearch,
  relationship: IconPeople,
  religion: IconPeople,
};

/**
 * Hinge-style basics: stacked rows (icon + value), not a grid of tiles.
 */
const ProfileBasicsCard = ({ items = [] }) => {
  if (!items.length) return null;

  return (
    <View style={styles.card}>
      {items.map((item) => {
        const Icon = ICONS[item.icon] || IconPeople;
        return (
          <View key={`${item.icon}-${item.label}`} style={styles.row}>
            <Icon color={INK_MUTED} size={18} />
            <AppText style={styles.label} numberOfLines={2}>
              {item.label}
            </AppText>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 20,
    borderColor: 'rgba(0,0,0,0.08)',
    backgroundColor: '#FFFFFF',
    paddingVertical: 8,
    paddingHorizontal: 18,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 13,
  },
  label: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    color: INK,
    fontFamily: BrandFont.ui,
  },
});

export default ProfileBasicsCard;
