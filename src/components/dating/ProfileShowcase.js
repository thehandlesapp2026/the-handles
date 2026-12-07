import React, { Fragment, useMemo } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import AppText from '../AppText';
import ProfilePhotoBlock from './ProfilePhotoBlock';
import ProfileBasicsCard from './ProfileBasicsCard';
import ProfileSectionCard, { ProfileChipRow, ProfileFactRow } from './ProfileSectionCard';
import {
  IconCake,
  IconPeople,
  IconPin,
  IconPremiumPlus,
  IconVerified,
} from '../icons/SvgIcon';
import { ACCENT, INK, INK_MUTED } from '../../theme/brand';
import { BrandFont } from '../../theme/fonts';

const { width: SCREEN_W } = Dimensions.get('window');

const ageFromBirthday = (birthday) => {
  if (!birthday) return null;
  const ms = Date.now() - new Date(birthday).getTime();
  if (Number.isNaN(ms)) return null;
  return Math.max(18, Math.floor(ms / (365.25 * 24 * 60 * 60 * 1000)));
};

/**
 * Shared profile presentation used by Me → View and Likes cards.
 * Vertical Hinge-style cards (photos + sections). No prompt Q&A.
 */
const ProfileShowcase = ({
  profile,
  matchPercent = null,
  showHeart = false,
  onLike,
  pagePad = 16,
  style,
}) => {
  const photos = useMemo(() => {
    const list = Array.isArray(profile?.photos)
      ? profile.photos.filter(Boolean)
      : profile?.photo
        ? [profile.photo]
        : [];
    return list;
  }, [profile]);

  const photoH = Math.round((SCREEN_W - pagePad * 2) * (5 / 4));

  const age =
    profile?.age ||
    ageFromBirthday(profile?.birthday) ||
    ageFromBirthday(profile?.dob);
  const city = profile?.city || profile?.location || '—';
  const gender = profile?.gender || '—';
  const displayMatch =
    matchPercent != null
      ? Math.round(Number(matchPercent))
      : profile?.matchPercent != null
        ? Math.round(Number(profile.matchPercent))
        : null;
  const showPlus = Boolean(profile?.isPremium || profile?.isPopular);
  const aboutText = (profile?.bio || '').trim();
  const interestList = Array.isArray(profile?.interests)
    ? profile.interests.filter(Boolean)
    : [];
  const languageList = Array.isArray(profile?.languages)
    ? profile.languages.filter(Boolean)
    : [];
  const identityBits = [profile?.pronouns, profile?.sexuality].filter(Boolean);
  const hasLifestyle = Boolean(profile?.drinking || profile?.smoking);

  const restBasics = useMemo(() => {
    const items = [
      profile?.height ? { icon: 'height', label: profile.height } : null,
      profile?.occupation ? { icon: 'job', label: profile.occupation } : null,
      profile?.education ? { icon: 'education', label: profile.education } : null,
      profile?.religion ? { icon: 'religion', label: profile.religion } : null,
      profile?.intention ? { icon: 'intention', label: profile.intention } : null,
    ].filter(Boolean);
    return items;
  }, [profile]);

  const afterPhoto = (index) => {
    if (index === 0) {
      return (
        <>
          <View style={styles.topRow}>
            <View style={styles.topCol}>
              <IconCake color={INK_MUTED} size={18} />
              <AppText style={styles.topValue} numberOfLines={1}>
                {age != null ? String(age) : '—'}
              </AppText>
            </View>
            <View style={styles.topDivider} />
            <View style={styles.topCol}>
              <IconPin color={INK_MUTED} size={18} />
              <AppText style={styles.topValue} numberOfLines={1}>
                {city}
              </AppText>
            </View>
            <View style={styles.topDivider} />
            <View style={styles.topCol}>
              <IconPeople color={INK_MUTED} size={18} />
              <AppText style={styles.topValue} numberOfLines={1}>
                {gender}
              </AppText>
            </View>
          </View>

          {aboutText ? (
            <ProfileSectionCard title="About me">{aboutText}</ProfileSectionCard>
          ) : null}

          {restBasics.length ? <ProfileBasicsCard items={restBasics} /> : null}
        </>
      );
    }
    if (index === 1 && interestList.length) {
      return (
        <ProfileSectionCard title="Interests">
          <ProfileChipRow items={interestList} />
        </ProfileSectionCard>
      );
    }
    if (index === 2 && languageList.length) {
      return (
        <ProfileSectionCard title="Languages">
          <ProfileChipRow items={languageList} />
        </ProfileSectionCard>
      );
    }
    if (index === 3 && hasLifestyle) {
      return (
        <ProfileSectionCard title="Lifestyle">
          <ProfileFactRow label="Drinking" value={profile?.drinking} />
          <ProfileFactRow label="Smoking" value={profile?.smoking} />
        </ProfileSectionCard>
      );
    }
    return null;
  };

  const leftover = () => {
    const shownInterests = photos.length > 1;
    const shownLanguages = photos.length > 2;
    const shownLifestyle = photos.length > 3;
    return (
      <>
        {!shownInterests && interestList.length ? (
          <ProfileSectionCard title="Interests">
            <ProfileChipRow items={interestList} />
          </ProfileSectionCard>
        ) : null}
        {!shownLanguages && languageList.length ? (
          <ProfileSectionCard title="Languages">
            <ProfileChipRow items={languageList} />
          </ProfileSectionCard>
        ) : null}
        {!shownLifestyle && hasLifestyle ? (
          <ProfileSectionCard title="Lifestyle">
            <ProfileFactRow label="Drinking" value={profile?.drinking} />
            <ProfileFactRow label="Smoking" value={profile?.smoking} />
          </ProfileSectionCard>
        ) : null}
      </>
    );
  };

  return (
    <View style={[styles.wrap, style]}>
      <View style={styles.headerBlock}>
        <View style={styles.nameRow}>
          <AppText style={styles.name}>
            {profile?.name || 'Member'}
            {age != null ? `, ${age}` : ''}
          </AppText>
          {profile?.faceVerified ? (
            <View style={styles.badgeIcon} accessibilityLabel="Face verified">
              <IconVerified color={ACCENT} size={20} />
            </View>
          ) : null}
          {showPlus ? (
            <View style={styles.badgeIcon} accessibilityLabel="Premium">
              <IconPremiumPlus color={ACCENT} size={20} />
            </View>
          ) : null}
        </View>
        {identityBits.length ? (
          <AppText style={styles.identity}>{identityBits.join(' · ')}</AppText>
        ) : null}
        <View style={styles.metaRow}>
          {profile?.faceVerified ? (
            <AppText style={styles.badge}>Face verified</AppText>
          ) : null}
          {profile?.isPremium ? (
            <AppText style={styles.badge}>Premium</AppText>
          ) : null}
          <AppText style={styles.meta}>
            {[profile?.active || 'Active recently', city !== '—' ? city : null]
              .filter(Boolean)
              .join(' · ')}
          </AppText>
        </View>
        {displayMatch != null ? (
          <View style={styles.matchRow}>
            <AppText style={styles.matchPct}>{displayMatch}%</AppText>
            <AppText style={styles.matchLabel}>matches your profile</AppText>
          </View>
        ) : null}
      </View>

      {photos.length ? (
        photos.map((uri, index) => (
          <Fragment key={`photo-${index}-${uri}`}>
            <ProfilePhotoBlock
              uri={uri}
              height={photoH}
              onLike={
                showHeart
                  ? () => onLike?.({ type: 'photo', uri, index })
                  : undefined
              }
            />
            {afterPhoto(index)}
          </Fragment>
        ))
      ) : (
        <View style={[styles.photoEmpty, { height: photoH }]}>
          <AppText color={INK_MUTED}>No photos yet</AppText>
        </View>
      )}

      {leftover()}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { width: '100%' },
  headerBlock: { marginBottom: 14 },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '700',
    color: INK,
    fontFamily: BrandFont.uiBold,
  },
  badgeIcon: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identity: {
    marginTop: 8,
    color: INK,
    fontSize: 15,
    fontWeight: '500',
    fontFamily: BrandFont.ui,
  },
  metaRow: {
    marginTop: 4,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  badge: {
    color: ACCENT,
    fontSize: 14,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
  },
  meta: {
    color: INK_MUTED,
    fontSize: 14,
  },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 8,
  },
  matchPct: {
    color: ACCENT,
    fontSize: 28,
    fontWeight: '700',
    fontFamily: BrandFont.uiBold,
  },
  matchLabel: {
    color: INK_MUTED,
    fontSize: 14,
  },
  photoEmpty: {
    width: '100%',
    borderRadius: 24,
    backgroundColor: '#E8E8E8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  topRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    paddingVertical: 16,
    paddingHorizontal: 8,
    marginTop: 4,
    marginBottom: 14,
  },
  topCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 4,
  },
  topDivider: {
    width: StyleSheet.hairlineWidth,
    alignSelf: 'stretch',
    backgroundColor: 'rgba(0,0,0,0.12)',
  },
  topValue: {
    fontSize: 15,
    fontWeight: '700',
    color: INK,
    fontFamily: BrandFont.ui,
    textAlign: 'center',
  },
});

export default ProfileShowcase;
