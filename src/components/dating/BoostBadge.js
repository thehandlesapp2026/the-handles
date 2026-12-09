import React from 'react';
import { StyleSheet, View } from 'react-native';
import { IconBolt } from '../icons/SvgIcon';
import { ACCENT } from '../../theme/brand';

const isBoosted = (profile) =>
  Boolean(
    profile?.isBoosted ||
      (profile?.boostedUntil && new Date(profile.boostedUntil).getTime() > Date.now()),
  );

/** Round bolt badge shown next to the name while a profile boost is active. */
const BoostBadge = ({ profile, size = 20 }) => {
  if (!isBoosted(profile)) return null;
  return (
    <View
      style={[styles.badge, { width: size, height: size, borderRadius: size / 2 }]}
      accessibilityLabel="Boosted profile"
    >
      <IconBolt color="#FFFFFF" size={Math.round(size * 0.68)} />
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default BoostBadge;
