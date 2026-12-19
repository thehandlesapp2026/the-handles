import React, { Fragment, useMemo } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import AppText from '../AppText';
import ProfilePhotoBlock from './ProfilePhotoBlock';
import ProfileSectionCard, { ProfileChipRow, ProfileFactRow } from './ProfileSectionCard';
import { ProfileBasicsSection } from './ProfileBasicsCard';
import ProfileVoicePromptCard from '../profile/ProfileVoicePromptCard';
import ProfileVideoCard from '../profile/ProfileVideoCard';
import { IconVerified } from '../icons/SvgIcon';
import BoostBadge from './BoostBadge';
import { ACCENT, INK, INK_MUTED } from '../../theme/brand';
import { BrandFont } from '../../theme/fonts';

const { width: SCREEN_W } = Dimensions.get('window');

const ageFromBirthday = (birthday) => {
  if (!birthday) return null;
  const ms = Date.now() - new Date(birthday).getTime();
  if (Number.isNaN(ms)) return null;
  return Math.max(18, Math.floor(ms / (365.25 * 24 * 60 * 60 * 1000)));
};

const textValue = (value) => {
  if (value == null) return '';
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
};

const listValue = (value) =>
  (Array.isArray(value) ? value : []).map((item) => textValue(item)).filter(Boolean);

/**
 * Same profile body layout as ProfileDetailScreen (photos interleaved with sections).
 * Used by Chat → Profile tab and Me → View.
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
    return list.slice(0, 8);
  }, [profile]);

  const photoH = Math.round((SCREEN_W - pagePad * 2) * (5 / 4));

  const age =
    profile?.age ||
    ageFromBirthday(profile?.birthday) ||
    ageFromBirthday(profile?.dob);

  const aboutText = useMemo(() => {
    const fromBio = textValue(profile?.bio);
    if (fromBio) return fromBio;
    const rows = Array.isArray(profile?.prompts) ? profile.prompts : [];
    const aboutRow = rows.find((row) => {
      const q = textValue(row?.question || row?.prompt).toLowerCase();
      return q.includes('about') && textValue(row?.answer);
    });
    if (aboutRow) return textValue(aboutRow.answer);
    return textValue(profile?.prompt);
  }, [profile]);

  const locationLine = [textValue(profile?.city), textValue(profile?.state)]
    .filter(Boolean)
    .join(', ');
  const distanceLabel =
    profile?.distanceKm != null || profile?.distance != null
      ? `${profile.distanceKm ?? profile.distance} km away`
      : '';

  const interestList = listValue(profile?.interests);
  const languageList = listValue(profile?.languages);
  const interestedInList = listValue(profile?.interestedIn);
  const pronounsLabel = textValue(profile?.pronouns);

  const basicsHighlight = useMemo(
    () => [
      { icon: 'gender', value: textValue(profile?.gender) },
      { icon: 'age', value: age != null && age !== '' ? String(age) : '' },
      {
        icon: 'orientation',
        value: textValue(profile?.sexuality || profile?.orientation),
      },
    ],
    [profile, age],
  );

  const basicsRest = useMemo(
    () =>
      [
        textValue(profile?.pronouns) && { icon: 'pronouns', label: textValue(profile?.pronouns) },
        textValue(profile?.height) && { icon: 'height', label: textValue(profile?.height) },
        textValue(profile?.religion) && { icon: 'religion', label: textValue(profile?.religion) },
        textValue(profile?.drinking) && { icon: 'drinking', label: textValue(profile?.drinking) },
        textValue(profile?.smoking) && { icon: 'smoking', label: textValue(profile?.smoking) },
        textValue(profile?.occupation) && {
          icon: 'occupation',
          label: textValue(profile?.occupation),
        },
        textValue(profile?.education) && {
          icon: 'education',
          label: textValue(profile?.education),
        },
        languageList.length ? { icon: 'languages', label: languageList.join(', ') } : null,
        locationLine ? { icon: 'location', label: locationLine } : null,
      ].filter(Boolean),
    [profile, locationLine, languageList],
  );

  const datingFacts = useMemo(
    () =>
      [
        { label: 'Looking for', value: textValue(profile?.intention) },
        { label: 'Interested in', value: interestedInList.join(', ') },
      ].filter((row) => row.value),
    [profile, interestedInList],
  );

  const lifestyleFacts = [];
  const careerFacts = [];

  const displayMatch =
    matchPercent != null
      ? Math.round(Number(matchPercent))
      : profile?.matchPercent != null
        ? Math.round(Number(profile.matchPercent))
        : null;

  const voiceBlock =
    textValue(profile?.voicePromptUrl) ? (
      <ProfileVoicePromptCard
        title="Hear my voice"
        audioUrl={profile.voicePromptUrl}
        durationSec={Number(profile?.voicePromptDuration) || 0}
        avatarUrl={photos[0] || ''}
      />
    ) : null;

  const videoUrl =
    textValue(profile?.profileVideoUrl) ||
    textValue(profile?.videoUrl) ||
    textValue(profile?.profileVideo);
  const videoPoster =
    textValue(profile?.profileVideoPosterUrl) ||
    textValue(profile?.videoPoster) ||
    photos[0] ||
    '';
  const videoBlock = videoUrl ? (
    <ProfileVideoCard videoUrl={videoUrl} posterUrl={videoPoster} height={photoH * 0.72} />
  ) : null;

  const FactSection = ({ title, rows }) => {
    if (!rows?.length) return null;
    return (
      <ProfileSectionCard title={title}>
        {rows.map((row) => (
          <ProfileFactRow key={row.label} label={row.label} value={row.value} />
        ))}
      </ProfileSectionCard>
    );
  };

  const headerBlock = (
    <View style={styles.identityCard}>
      <View style={styles.nameRow}>
        <AppText
          style={styles.name}
          numberOfLines={2}
          ellipsizeMode="tail"
          adjustsFontSizeToFit
          minimumFontScale={0.85}
        >
          {textValue(profile?.name) || 'Member'}
          {age != null && age !== '' ? `, ${age}` : ''}
        </AppText>
        {profile?.faceVerified ? <IconVerified color={ACCENT} size={20} /> : null}
        <BoostBadge profile={profile} />
      </View>
      {pronounsLabel ? (
        <AppText style={styles.pronouns}>{pronounsLabel}</AppText>
      ) : null}
      {textValue(profile?.sexuality) ? (
        <AppText style={styles.identity}>{textValue(profile?.sexuality)}</AppText>
      ) : null}
      <AppText style={styles.meta}>
        {[
          profile?.active || 'Active recently',
          distanceLabel || locationLine,
          textValue(profile?.occupation),
          textValue(profile?.gender),
        ]
          .filter(Boolean)
          .join(' · ')}
      </AppText>
      {displayMatch != null ? (
        <View style={styles.matchRow}>
          <AppText style={styles.matchPct}>{displayMatch}%</AppText>
          <AppText style={styles.matchLabel}>matches your profile</AppText>
        </View>
      ) : null}
    </View>
  );

  const aboutBlock = aboutText ? (
    <ProfileSectionCard title="About me">{aboutText}</ProfileSectionCard>
  ) : null;
  const basicsBlock = (
    <ProfileBasicsSection highlight={basicsHighlight} items={basicsRest} />
  );
  const datingBlock = datingFacts.length ? (
    <ProfileSectionCard title="Dating preferences">
      {datingFacts.map((row) => (
        <ProfileFactRow key={row.label} label={row.label} value={row.value} />
      ))}
    </ProfileSectionCard>
  ) : null;
  const lifestyleBlock = <FactSection title="Lifestyle" rows={lifestyleFacts} />;
  const careerBlock = <FactSection title="Education & career" rows={careerFacts} />;
  const interestsBlock = interestList.length ? (
    <ProfileSectionCard title="Interests">
      <ProfileChipRow items={interestList} />
    </ProfileSectionCard>
  ) : null;
  const languagesBlock = languageList.length ? (
    <ProfileSectionCard title="Languages">
      <ProfileChipRow items={languageList} />
    </ProfileSectionCard>
  ) : null;

  const afterPhoto = (index) => {
    if (index === 0) {
      return (
        <>
          {headerBlock}
          {aboutBlock}
          {basicsBlock}
          {videoBlock}
        </>
      );
    }
    if (index === 1) {
      return (
        <>
          {datingBlock}
          {lifestyleBlock}
          {voiceBlock}
        </>
      );
    }
    if (index === 2) {
      return (
        <>
          {careerBlock}
          {interestsBlock}
        </>
      );
    }
    if (index === 3) {
      return (
        <>
          {languagesBlock}
        </>
      );
    }
    return null;
  };

  const leftoverSections = () => {
    const n = photos.length;
    return (
      <>
        {n <= 0 ? (
          <>
            {aboutBlock}
            {basicsBlock}
            {datingBlock}
            {lifestyleBlock}
            {voiceBlock}
            {videoBlock}
          </>
        ) : null}
        {n <= 1 ? (
          <>
            {datingBlock}
            {lifestyleBlock}
            {voiceBlock}
          </>
        ) : null}
        {n <= 2 ? (
          <>
            {careerBlock}
            {interestsBlock}
          </>
        ) : null}
        {n <= 3 ? languagesBlock : null}
      </>
    );
  };

  return (
    <View style={[styles.wrap, style]}>
      {photos.length ? (
        photos.map((uri, index) => (
          <Fragment key={`photo-${index}-${uri}`}>
            <ProfilePhotoBlock
              uri={uri}
              height={photoH}
              liked={Boolean(profile?.likedByMe)}
              onLike={
                showHeart ? () => onLike?.({ type: 'photo', uri, index }) : undefined
              }
            />
            {afterPhoto(index)}
          </Fragment>
        ))
      ) : (
        <>
          <View style={[styles.photoEmpty, { height: photoH }]}>
            <AppText color={INK_MUTED}>No photos yet</AppText>
          </View>
          {headerBlock}
          {aboutBlock}
          {basicsBlock}
          {datingBlock}
          {lifestyleBlock}
          {voiceBlock}
          {videoBlock}
        </>
      )}

      {leftoverSections()}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { width: '100%' },
  identityCard: {
    marginTop: 4,
    marginBottom: 16,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  name: {
    flexShrink: 1,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '600',
    color: INK,
    fontFamily: BrandFont.ui,
  },
  pronouns: {
    marginTop: 6,
    color: ACCENT,
    fontSize: 15,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
  },
  identity: {
    marginTop: 4,
    color: INK,
    fontSize: 15,
    fontFamily: BrandFont.ui,
  },
  meta: {
    marginTop: 6,
    color: INK_MUTED,
    fontSize: 14,
    fontFamily: BrandFont.uiRegular,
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
});

export default ProfileShowcase;
