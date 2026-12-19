import React from 'react';
import { StyleSheet, View } from 'react-native';
import {
  BookOpen,
  BriefcaseBusiness,
  Cake,
  Cigarette,
  GraduationCap,
  Heart,
  Languages,
  MapPin,
  Ruler,
  Search,
  UserRound,
  Wine,
} from 'lucide-react-native';
import AppText from '../AppText';
import { BrandFont } from '../../theme/fonts';
import { INK, INK_MUTED } from '../../theme/brand';

const ICON_COLOR = '#858585';
const ICON_STROKE = 1.8;
const TOP_ICON = 20;
const ROW_ICON = 22;
const CARD_BORDER = '#EAEAEA';

export const PROFILE_FACT_ICONS = {
  gender: UserRound,
  pronouns: UserRound,
  age: Cake,
  orientation: Heart,
  sexuality: Heart,
  height: Ruler,
  religion: BookOpen,
  drinking: Wine,
  smoking: Cigarette,
  occupation: BriefcaseBusiness,
  job: BriefcaseBusiness,
  education: GraduationCap,
  languages: Languages,
  location: MapPin,
  city: MapPin,
  intention: Search,
  relationship: UserRound,
};

const FactIcon = ({ name, size = ROW_ICON }) => {
  const Icon = PROFILE_FACT_ICONS[name] || UserRound;
  return (
    <Icon
      size={size}
      color={ICON_COLOR}
      strokeWidth={ICON_STROKE}
      fill="none"
    />
  );
};

/**
 * Gender / age / orientation in one bordered row with vertical rules.
 */
const SLOT_ICONS = ['gender', 'age', 'orientation'];

const displayFact = (value) => {
  const text = value == null ? '' : String(value).trim();
  return text || '-';
};

export const ProfileBasicsTopRow = ({ items = [] }) => {
  const slots = SLOT_ICONS.map((icon, index) => {
    const item = items[index];
    return {
      icon: item?.icon || icon,
      value: displayFact(item?.value),
    };
  });
  return (
    <View style={styles.topRow}>
      {slots.map((item, index) => (
        <React.Fragment key={`${item.icon}-${index}`}>
          {index > 0 ? <View style={styles.topDivider} /> : null}
          <View style={styles.topCol}>
            <FactIcon name={item.icon} size={TOP_ICON} />
            <AppText style={styles.topValue}>{item.value}</AppText>
          </View>
        </React.Fragment>
      ))}
    </View>
  );
};

export const ProfileBasicsSection = ({ title = '', highlight = [], items = [] }) => {
  if (!highlight.length && !items.length) return null;
  return (
    <View style={styles.section}>
      {title ? <AppText style={styles.sectionTitle}>{title}</AppText> : null}
      <ProfileBasicsTopRow items={highlight} />
      <ProfileBasicsCard items={items} />
    </View>
  );
};

/**
 * Personal information: left-aligned outline icons + wrapping values.
 */
const ProfileBasicsCard = ({ items = [] }) => {
  const list = (items || []).filter((item) => item?.label);
  if (!list.length) return null;

  return (
    <View style={styles.card}>
      {list.map((item) => (
        <View key={`${item.icon}-${item.label}`} style={styles.row}>
          <View style={styles.iconSlot}>
            <FactIcon name={item.icon} size={ROW_ICON} />
          </View>
          <AppText style={styles.label}>{item.label}</AppText>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: INK_MUTED,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    fontFamily: BrandFont.ui,
    marginBottom: 12,
  },
  topRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'stretch',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: CARD_BORDER,
    backgroundColor: '#FFFFFF',
    paddingVertical: 20,
    paddingHorizontal: 8,
    marginBottom: 12,
  },
  topCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 6,
  },
  topDivider: {
    width: StyleSheet.hairlineWidth,
    alignSelf: 'stretch',
    backgroundColor: CARD_BORDER,
  },
  topValue: {
    fontSize: 15,
    fontWeight: '600',
    color: INK,
    fontFamily: BrandFont.ui,
    textAlign: 'center',
  },
  card: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 24,
    borderColor: CARD_BORDER,
    backgroundColor: '#FFFFFF',
    paddingVertical: 8,
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
    paddingVertical: 12,
  },
  iconSlot: {
    width: 22,
    height: 22,
    marginTop: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    flex: 1,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600',
    color: INK,
    fontFamily: BrandFont.ui,
  },
});

export default ProfileBasicsCard;
