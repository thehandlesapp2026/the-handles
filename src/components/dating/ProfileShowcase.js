import React, { useMemo, useState } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import AppText from '../AppText';
import StackedMatchCarousel from './StackedMatchCarousel';
import ProfileBasicsCard from './ProfileBasicsCard';
import {
  IconCake,
  IconPeople,
  IconPin,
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
 * Mirrors Discover Profile Detail layout (name, match %, stacked carousel, basics).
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

  const [photoIndex, setPhotoIndex] = useState(0);
  const safeIndex = photos.length ? photoIndex % photos.length : 0;
  const frontUri = photos[safeIndex] || null;
  const backUri = photos.length > 1 ? photos[(safeIndex + 1) % photos.length] : null;

  const photoW = SCREEN_W - pagePad * 2;
  const photoH = Math.round(photoW * (5 / 4));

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

  /** Same two-card set as Likes: height / job / education / intention / religion. */
  const restBasics = useMemo(() => {
    const items = [
      profile?.height ? { icon: 'height', label: profile.height } : null,
      profile?.occupation ? { icon: 'job', label: profile.occupation } : null,
      profile?.education ? { icon: 'education', label: profile.education } : null,
      profile?.intention ? { icon: 'intention', label: profile.intention } : null,
      profile?.religion ? { icon: 'religion', label: profile.religion } : null,
    ].filter(Boolean);
    return items;
  }, [profile]);

  return (
    <View style={[styles.wrap, style]}>
      <View style={styles.headerBlock}>
        <View style={styles.nameRow}>
          <AppText style={styles.name}>{profile?.name || 'Member'}</AppText>
          {profile?.faceVerified ? (
            <View style={styles.badgeIcon} accessibilityLabel="Face verified">
              <IconVerified color={ACCENT} size={20} />
            </View>
          ) : null}
        </View>
        <AppText style={styles.meta}>{profile?.active || 'Active recently'}</AppText>
        {displayMatch != null ? (
          <View style={styles.matchRow}>
            <AppText style={styles.matchPct}>{displayMatch}%</AppText>
            <AppText style={styles.matchLabel}>matches your profile</AppText>
          </View>
        ) : null}
      </View>

      {photos.length ? (
        <>
          <StackedMatchCarousel
            frontUri={frontUri}
            backUri={backUri}
            width={photoW}
            height={photoH}
            showHeart={showHeart}
            canLike={showHeart}
            onLike={onLike}
            onSwipeNext={() =>
              setPhotoIndex((i) => (i + 1) % Math.max(photos.length, 1))
            }
            onSwipePrev={() =>
              setPhotoIndex(
                (i) => (i - 1 + photos.length) % Math.max(photos.length, 1),
              )
            }
          />
          {photos.length > 1 ? (
            <View style={styles.carouselDots}>
              {photos.map((_, i) => (
                <View
                  key={`dot-${i}`}
                  style={[
                    styles.carouselDot,
                    i === safeIndex && styles.carouselDotActive,
                  ]}
                />
              ))}
            </View>
          ) : null}
        </>
      ) : (
        <View style={[styles.photoEmpty, { height: photoH }]}>
          <AppText color={INK_MUTED}>No photos yet</AppText>
        </View>
      )}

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

      {restBasics.length ? <ProfileBasicsCard items={restBasics} /> : null}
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
  meta: {
    marginTop: 4,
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
    fontSize: 15,
  },
  carouselDots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
    marginBottom: 4,
  },
  carouselDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#D0D0D0',
  },
  carouselDotActive: {
    width: 22,
    backgroundColor: ACCENT,
  },
  photoEmpty: {
    borderRadius: 24,
    backgroundColor: '#EFEFEF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  topRow: {
    marginTop: 18,
    marginBottom: 14,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    backgroundColor: '#FFFFFF',
    paddingVertical: 16,
    paddingHorizontal: 8,
  },
  topCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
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
  },
});

export default ProfileShowcase;
