import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme';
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

const ICONS = {
  age: IconCake,
  height: IconRuler,
  job: IconBriefcase,
  education: IconSchool,
  location: IconPin,
  intention: IconSearch,
  relationship: IconPeople,
};

const ProfileBasicsCard = ({ items = [] }) => {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
        },
      ]}
    >
      {items.map((item) => {
        const Icon = ICONS[item.icon] || IconPeople;
        return (
          <View key={`${item.icon}-${item.label}`} style={styles.row}>
            <Icon color={theme.colors.textSecondary} size={18} />
            <AppText style={styles.label}>{item.label}</AppText>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 18,
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  label: {
    flex: 1,
  },
});

export default ProfileBasicsCard;
