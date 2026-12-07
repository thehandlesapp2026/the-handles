import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import InkScaffold from '../../components/layout/InkScaffold';
import AppText from '../../components/AppText';
import SuccessMoment from '../../components/SuccessMoment';
import FloatingHearts from '../../components/FloatingHearts';
import ProfileBasicsCard from '../../components/dating/ProfileBasicsCard';
import ProfilePhotoBlock from '../../components/dating/ProfilePhotoBlock';
import ProfileSectionCard, {
  ProfileChipRow,
  ProfileFactRow,
} from '../../components/dating/ProfileSectionCard';
import LikeComposerSheet from '../../components/dating/LikeComposerSheet';
import AppLoader from '../../components/AppLoader';
import {
  IconCake,
  IconChat,
  IconPeople,
  IconPin,
  IconPremiumPlus,
  IconVerified,
} from '../../components/icons/SvgIcon';
import { getDiscoverProfile, likeProfile } from '../../services/accountService';
import { fetchMe } from '../../services/authService';
import { getMyProfile } from '../../services/profileService';
import { ACCENT, CANVAS, INK, INK_MUTED } from '../../theme/brand';
import { BrandFont } from '../../theme/fonts';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width: SCREEN_W } = Dimensions.get('window');
/** Match InkScaffold content pad (24) — do not double-pad or cards clip. */
const PAGE_PAD = 24;
const PHOTO_H = Math.round((SCREEN_W - PAGE_PAD * 2) * (5 / 4));

const norm = (value = '') =>
  String(value)
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ');

const ageFromBirthday = (birthday) => {
  if (!birthday) return null;
  const ms = Date.now() - new Date(birthday).getTime();
  if (Number.isNaN(ms)) return null;
  return Math.max(18, Math.floor(ms / (365.25 * 24 * 60 * 60 * 1000)));
};

const genderBucket = (gender = '') => {
  const g = norm(gender);
  if (!g) return 'unknown';
  if (g.includes('women') || g === 'woman' || g === 'female' || g === 'she') return 'woman';
  if (g.includes('men') || g === 'man' || g === 'male' || g === 'he') return 'man';
  if (g.includes('non') || g.includes('nb') || g.includes('other')) return 'nonbinary';
  return g;
};

const prefersGender = (interestedIn, otherGender) => {
  const list = Array.isArray(interestedIn) ? interestedIn : [interestedIn];
  const wants = new Set();
  list.forEach((item) => {
    const t = norm(item);
    if (!t) return;
    if (t.includes('every') || t.includes('all') || t === 'anyone') wants.add('everyone');
    else if (t.includes('women') || t === 'woman' || t === 'female') wants.add('woman');
    else if (t.includes('men') || t === 'man' || t === 'male') wants.add('man');
    else if (t.includes('non') || t.includes('nb')) wants.add('nonbinary');
    else wants.add(genderBucket(t));
  });
  if (!wants.size || wants.has('everyone')) return true;
  const bucket = genderBucket(otherGender);
  if (bucket === 'unknown') return true;
  return wants.has(bucket);
};

const computeMatchPercent = (meProfile, other) => {
  if (!other) return 72;
  if (other.matchPercent != null) return Math.round(Number(other.matchPercent));
  if (other.matchScore != null && Number(other.matchScore) > 0) {
    const raw = Number(other.matchScore);
    return Math.min(97, Math.max(58, Math.round(55 + raw * 0.35)));
  }

  let points = 0;
  let max = 0;

  max += 30;
  const meCity = norm(meProfile?.city);
  const otherCity = norm(other?.city);
  const meState = norm(meProfile?.state);
  const otherState = norm(other?.state);
  if (meCity && otherCity && meCity === otherCity) points += 30;
  else if (meState && otherState && meState === otherState) points += 18;
  else if (meCity || otherCity) points += 8;
  else points += 12;

  max += 20;
  const otherAge = other?.age || ageFromBirthday(other?.birthday);
  const myAge = ageFromBirthday(meProfile?.birthday);
  if (otherAge != null && myAge != null) {
    const diff = Math.abs(Number(otherAge) - Number(myAge));
    if (diff <= 3) points += 20;
    else if (diff <= 7) points += 14;
    else if (diff <= 12) points += 8;
    else points += 3;
  } else points += 10;

  max += 20;
  const iLikeThem = prefersGender(meProfile?.interestedIn, other?.gender);
  const theyLikeMe = prefersGender(other?.interestedIn, meProfile?.gender);
  if (iLikeThem && theyLikeMe) points += 20;
  else if (iLikeThem || theyLikeMe) points += 12;
  else points += 4;

  max += 15;
  const myInterests = new Set((meProfile?.interests || []).map(norm).filter(Boolean));
  const theirInterests = (other?.interests || []).map(norm).filter(Boolean);
  if (myInterests.size && theirInterests.length) {
    const shared = theirInterests.filter((i) => myInterests.has(i)).length;
    points += Math.round((shared / Math.max(theirInterests.length, 1)) * 15);
  } else points += 6;

  max += 15;
  const myLangs = new Set((meProfile?.languages || []).map(norm).filter(Boolean));
  const theirLangs = (other?.languages || []).map(norm).filter(Boolean);
  if (myLangs.size && theirLangs.length) {
    const shared = theirLangs.filter((i) => myLangs.has(i)).length;
    points += Math.round((shared / Math.max(theirLangs.length, 1)) * 15);
  } else points += 6;

  const pct = Math.round((points / max) * 100);
  return Math.min(97, Math.max(52, pct));
};

const splitBasics = (profile) => {
  const fromApi = Array.isArray(profile?.basics) ? profile.basics : [];
  const mapped = fromApi.map((item) => ({
    ...item,
    icon: item.icon === 'city' ? 'location' : item.icon,
  }));
  const has = (icon) =>
    mapped.some((i) => i.icon === icon || (icon === 'location' && i.icon === 'city'));

  const extras = [
    !has('age') && profile?.age ? { icon: 'age', label: String(profile.age) } : null,
    !has('location') && profile?.city ? { icon: 'location', label: profile.city } : null,
    !has('gender') && profile?.gender ? { icon: 'gender', label: profile.gender } : null,
    !has('height') && profile?.height ? { icon: 'height', label: profile.height } : null,
    !has('job') && profile?.occupation ? { icon: 'job', label: profile.occupation } : null,
    !has('education') && profile?.education
      ? { icon: 'education', label: profile.education }
      : null,
    !has('intention') && profile?.intention
      ? { icon: 'intention', label: profile.intention }
      : null,
    !has('religion') && profile?.religion
      ? { icon: 'religion', label: profile.religion }
      : null,
  ].filter(Boolean);

  const merged = [...mapped, ...extras];
  const find = (icon) => merged.find((i) => i.icon === icon);
  const top = {
    age: find('age')?.label || (profile?.age ? String(profile.age) : '—'),
    location: find('location')?.label || profile?.city || '—',
    gender: find('gender')?.label || profile?.gender || '—',
  };
  const rest = merged.filter((i) => !['age', 'gender', 'location', 'city'].includes(i.icon));
  return { top, rest };
};

const ProfileDetailScreen = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const userId = route.params?.userId;
  const [profile, setProfile] = useState(route.params?.preview || null);
  const [myProfile, setMyProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [success, setSuccess] = useState({ visible: false, title: '', message: '' });
  const [floatHearts, setFloatHearts] = useState(false);
  const [me, setMe] = useState(null);
  const [likeTarget, setLikeTarget] = useState(null);
  const [displayMatch, setDisplayMatch] = useState(0);
  const matchAnim = useRef(new Animated.Value(0)).current;
  const openGreeting = Boolean(route.params?.openGreeting);

  const unverified = Boolean(
    me?.user && (!me.user.emailVerified || !me.user.faceVerified),
  );

  useEffect(() => {
    if (!openGreeting) return undefined;
    setSuccess({
      visible: true,
      title: 'Say hi',
      message: 'Like a photo — chat unlocks when you both match.',
    });
    return undefined;
  }, [openGreeting]);

  useEffect(() => {
    fetchMe()
      .then((data) => setMe(data))
      .catch(() => {});
    getMyProfile()
      .then((data) => setMyProfile(data))
      .catch(() => {});
  }, []);

  const goVerification = useCallback(() => {
    if (!me?.user?.emailVerified) {
      navigation.navigate('VerifyRequired', { email: me?.user?.email });
      return;
    }
    navigation.navigate('FaceVerify');
  }, [me?.user?.email, me?.user?.emailVerified, navigation]);

  useEffect(() => {
    let mounted = true;
    if (!userId) {
      setLoading(false);
      return undefined;
    }
    getDiscoverProfile(userId)
      .then((data) => {
        if (!mounted) return;
        setProfile((prev) => {
          const next = { ...(prev || {}), ...(data || {}) };
          const keepIfRicher = (key) => {
            const before = prev?.[key];
            const after = data?.[key];
            if (Array.isArray(before) && before.length && Array.isArray(after) && !after.length) {
              next[key] = before;
            } else if (
              typeof before === 'string' &&
              before.trim() &&
              typeof after === 'string' &&
              !after.trim()
            ) {
              next[key] = before;
            }
          };
          [
            'bio',
            'prompt',
            'height',
            'occupation',
            'education',
            'intention',
            'religion',
            'interests',
            'languages',
            'basics',
            'pronouns',
            'sexuality',
            'drinking',
            'smoking',
          ].forEach(keepIfRicher);
          return next;
        });
      })
      .catch((error) => {
        if (mounted) {
          setErrorText(error?.response?.data?.message || 'Could not load profile.');
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [userId]);

  const photos = useMemo(() => {
    const list = Array.isArray(profile?.photos) ? profile.photos.filter(Boolean) : [];
    return list.length ? list : [];
  }, [profile]);

  const { top, rest } = useMemo(() => splitBasics(profile), [profile]);
  const showPlus = Boolean(profile?.isPremium || profile?.isPopular);
  /** Fixed order: height → job → education → religion → intention. */
  const detailBasics = useMemo(() => {
    const byIcon = new Map();
    (rest || []).forEach((item) => {
      if (item?.icon && item?.label) byIcon.set(item.icon, item);
    });
    const pick = (icon, label) => {
      if (label) return { icon, label };
      return byIcon.get(icon) || null;
    };
    return [
      pick('height', profile?.height),
      pick('job', profile?.occupation),
      pick('education', profile?.education),
      pick('religion', profile?.religion),
      pick('intention', profile?.intention),
    ].filter(Boolean);
  }, [profile, rest]);
  const aboutText = (profile?.bio || '').trim();
  const interestList = Array.isArray(profile?.interests)
    ? profile.interests.filter(Boolean)
    : [];
  const languageList = Array.isArray(profile?.languages)
    ? profile.languages.filter(Boolean)
    : [];
  const hasLifestyle = Boolean(profile?.drinking || profile?.smoking);
  const matchPercent = useMemo(
    () => computeMatchPercent(myProfile, profile),
    [myProfile, profile],
  );

  useEffect(() => {
    matchAnim.stopAnimation();
    matchAnim.setValue(0);
    setDisplayMatch(0);
    if (!profile || loading) return undefined;
    const id = matchAnim.addListener(({ value }) => {
      setDisplayMatch(Math.round(value));
    });
    Animated.timing(matchAnim, {
      toValue: matchPercent,
      duration: 1100,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
    return () => {
      matchAnim.removeListener(id);
    };
  }, [loading, matchAnim, matchPercent, profile]);

  const openLike = useCallback(
    (item) => {
      if (!userId || profile?.likedByMe) return;
      if (unverified) {
        goVerification();
        return;
      }
      setLikeTarget({
        ...item,
        name: profile?.name || 'them',
      });
    },
    [goVerification, profile?.likedByMe, profile?.name, unverified, userId],
  );

  const sendLike = async ({ comment } = {}) => {
    if (!userId || busy || profile?.likedByMe) return;
    if (unverified) {
      goVerification();
      return;
    }
    setBusy(true);
    setFloatHearts(true);
    try {
      const result = await likeProfile(userId, {
        kind: likeTarget?.type === 'greeting' ? 'greeting' : 'like',
        photoIndex: likeTarget?.index ?? 0,
        comment,
      });
      setLikeTarget(null);
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              likedByMe: true,
              canChat: Boolean(result?.matched || prev.likedMe),
              conversationId: result?.conversationId || prev.conversationId,
            }
          : prev,
      );
      setSuccess({
        visible: true,
        title: result?.matched ? 'It’s a match!' : 'Like sent',
        message: result?.matched
          ? 'You can chat with each other now.'
          : 'Chat unlocks when they like you back.',
      });
    } catch (error) {
      const code = error?.response?.data?.data?.code;
      if (code === 'FACE_REQUIRED' || code === 'EMAIL_UNVERIFIED') {
        goVerification();
        return;
      }
      if (code === 'LIKES_EXHAUSTED') {
        navigation.navigate('Subscription');
        return;
      }
      setErrorText(error?.response?.data?.message || 'Like not sent. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const canLikeItems = !profile?.likedByMe;
  const identityBits = [profile?.pronouns, profile?.sexuality].filter(Boolean);

  return (
    <View style={styles.root}>
      <InkScaffold title="" onBack={() => navigation.goBack()}>
        {loading && !profile ? (
          <View style={[styles.pad, styles.loaderWrap]}>
            <AppLoader size="large" />
          </View>
        ) : (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.headerBlock}>
              <View style={styles.nameRow}>
                <AppText style={styles.name}>
                  {profile?.name || 'Member'}
                  {top.age && top.age !== '—' ? `, ${top.age}` : ''}
                </AppText>
                {profile?.faceVerified ? (
                  <View style={styles.badgeIcon} accessibilityLabel="Face verified">
                    <IconVerified color={ACCENT} size={20} />
                  </View>
                ) : null}
                {showPlus ? (
                  <View
                    style={styles.badgeIcon}
                    accessibilityLabel={
                      profile?.isPremium ? 'Premium member' : 'Popular profile'
                    }
                  >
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
                  {[profile?.active || 'Active recently', profile?.city]
                    .filter(Boolean)
                    .join(' · ')}
                </AppText>
              </View>
              <View style={styles.matchRow}>
                <AppText style={styles.matchPct}>{displayMatch}%</AppText>
                <AppText style={styles.matchLabel}>matches your profile</AppText>
              </View>
            </View>

            {photos.length ? (
              photos.map((uri, index) => (
                <React.Fragment key={`photo-${index}-${uri}`}>
                  <ProfilePhotoBlock
                    uri={uri}
                    height={PHOTO_H}
                    onLike={
                      canLikeItems
                        ? () =>
                            openLike({
                              type: 'photo',
                              uri,
                              index,
                            })
                        : undefined
                    }
                  />
                  {index === 0 ? (
                    <>
                      <View style={styles.topRow}>
                        <View style={styles.topCol}>
                          <IconCake color={INK_MUTED} size={18} />
                          <AppText style={styles.topValue} numberOfLines={1}>
                            {top.age}
                          </AppText>
                        </View>
                        <View style={styles.topDivider} />
                        <View style={styles.topCol}>
                          <IconPin color={INK_MUTED} size={18} />
                          <AppText style={styles.topValue} numberOfLines={1}>
                            {top.location}
                          </AppText>
                        </View>
                        <View style={styles.topDivider} />
                        <View style={styles.topCol}>
                          <IconPeople color={INK_MUTED} size={18} />
                          <AppText style={styles.topValue} numberOfLines={1}>
                            {top.gender}
                          </AppText>
                        </View>
                      </View>

                      {aboutText ? (
                        <ProfileSectionCard title="About me">{aboutText}</ProfileSectionCard>
                      ) : null}

                      {detailBasics.length ? (
                        <ProfileBasicsCard items={detailBasics} />
                      ) : null}
                    </>
                  ) : null}
                  {index === 1 && interestList.length ? (
                    <ProfileSectionCard title="Interests">
                      <ProfileChipRow items={interestList} />
                    </ProfileSectionCard>
                  ) : null}
                  {index === 2 && languageList.length ? (
                    <ProfileSectionCard title="Languages">
                      <ProfileChipRow items={languageList} />
                    </ProfileSectionCard>
                  ) : null}
                  {index === 3 && hasLifestyle ? (
                    <ProfileSectionCard title="Lifestyle">
                      <ProfileFactRow label="Drinking" value={profile?.drinking} />
                      <ProfileFactRow label="Smoking" value={profile?.smoking} />
                    </ProfileSectionCard>
                  ) : null}
                </React.Fragment>
              ))
            ) : (
              <View style={[styles.photoEmpty, { height: PHOTO_H }]}>
                <AppText color={INK_MUTED}>No photos yet</AppText>
              </View>
            )}

            {photos.length <= 1 && interestList.length ? (
              <ProfileSectionCard title="Interests">
                <ProfileChipRow items={interestList} />
              </ProfileSectionCard>
            ) : null}
            {photos.length <= 2 && languageList.length ? (
              <ProfileSectionCard title="Languages">
                <ProfileChipRow items={languageList} />
              </ProfileSectionCard>
            ) : null}
            {photos.length <= 3 && hasLifestyle ? (
              <ProfileSectionCard title="Lifestyle">
                <ProfileFactRow label="Drinking" value={profile?.drinking} />
                <ProfileFactRow label="Smoking" value={profile?.smoking} />
              </ProfileSectionCard>
            ) : null}

            <AppText style={styles.chatNote}>
              {profile?.canChat
                ? 'You’re a match — chat is open for both of you.'
                : 'Tap the heart on a photo to like with a note. Chat unlocks when you both like each other.'}
            </AppText>
          </ScrollView>
        )}

        <Pressable
          onPress={() => {
            if (!profile?.canChat) {
              setErrorText('Chat unlocks when you both like each other.');
              return;
            }
            if (profile?.conversationId) {
              navigation.navigate('Matches', {
                screen: 'Chat',
                params: { conversationId: profile.conversationId },
              });
              return;
            }
            navigation.navigate('Matches');
          }}
          style={[
            styles.chatFab,
            { bottom: Math.max(insets.bottom, 12) + 16 },
            !profile?.canChat && styles.chatFabDisabled,
          ]}
          accessibilityLabel={
            profile?.canChat ? 'Open chat' : 'Chat locked until mutual like'
          }
        >
          <IconChat color="#FFFFFF" size={26} filled />
        </Pressable>

        <FloatingHearts active={floatHearts} onDone={() => setFloatHearts(false)} />

        {errorText ? (
          <AppText align="center" style={styles.error}>
            {errorText}
          </AppText>
        ) : null}

        <LikeComposerSheet
          visible={Boolean(likeTarget)}
          item={likeTarget}
          loading={busy}
          onClose={() => setLikeTarget(null)}
          onSend={sendLike}
        />

        <SuccessMoment
          visible={success.visible}
          title={success.title}
          message={success.message}
          onDone={() => {
            const matched = success.title.includes('match');
            setSuccess({ visible: false, title: '', message: '' });
            if (matched) navigation.navigate('Matches');
          }}
        />
      </InkScaffold>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: CANVAS },
  scroll: { flex: 1, backgroundColor: CANVAS },
  pad: { paddingHorizontal: 16, paddingTop: 8 },
  loaderWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
  content: {
    paddingBottom: 120,
  },
  headerBlock: {
    marginBottom: 14,
    paddingTop: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    paddingRight: 8,
  },
  name: {
    fontSize: 30,
    fontWeight: '600',
    color: INK,
    letterSpacing: -0.4,
    fontFamily: BrandFont.uiBold,
    lineHeight: 36,
  },
  badgeIcon: { marginTop: 2 },
  identity: {
    marginTop: 8,
    color: INK,
    fontSize: 15,
    fontWeight: '500',
    fontFamily: BrandFont.ui,
  },
  metaRow: {
    marginTop: 6,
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
    fontFamily: BrandFont.uiRegular,
  },
  matchRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  matchPct: {
    color: ACCENT,
    fontSize: 22,
    fontWeight: '700',
    fontFamily: BrandFont.uiBold,
  },
  matchLabel: {
    color: INK_MUTED,
    fontSize: 14,
    fontWeight: '500',
    fontFamily: BrandFont.uiRegular,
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
  chatFab: {
    position: 'absolute',
    right: 18,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    zIndex: 20,
  },
  chatFabDisabled: {
    backgroundColor: '#B7B7B7',
    opacity: 0.85,
  },
  chatNote: {
    marginTop: 4,
    marginBottom: 8,
    color: INK_MUTED,
    fontSize: 13,
    lineHeight: 18,
    fontFamily: BrandFont.uiRegular,
  },
  error: { color: '#E4574C', marginBottom: 8, paddingHorizontal: 16 },
});

export default ProfileDetailScreen;
