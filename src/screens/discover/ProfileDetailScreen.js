import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import BoostBadge from '../../components/dating/BoostBadge';
import {
  Dimensions,
  FlatList,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { SvgXml } from 'react-native-svg';
import { DISCOVER_BOOKMARK } from '../../assets/figma/svgs';
import GreetingNoteSheet from '../../components/dating/GreetingNoteSheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppText from '../../components/AppText';
import SuccessMoment from '../../components/SuccessMoment';
import MatchCelebration from '../../components/dating/MatchCelebration';
import ProfilePhotoBlock from '../../components/dating/ProfilePhotoBlock';
import ProfileSectionCard, {
  ProfileChipRow,
  ProfileFactRow,
} from '../../components/dating/ProfileSectionCard';
import { ProfileBasicsSection } from '../../components/dating/ProfileBasicsCard';
import AppLoader from '../../components/AppLoader';
import CircleControl from '../../components/dating/CircleControl';
import {
  IconBack,
  IconClose,
  IconHeart,
  IconMore,
  IconVerified,
} from '../../components/icons/SvgIcon';
import { getDiscoverProfile, likeProfile, likeStatus } from '../../services/accountService';
import LikesPaywall from '../../components/subscription/LikesPaywall';
import { EmptyStateCard, PremiumUpgradeGate } from '../../components/EmptyStateArt';
import {
  isFreeLikesExhausted,
  isPremiumLikes,
  likeLimitOf,
  mergeLikeEntitlement,
  resetCopy,
} from '../../services/likeQuota';
import { fetchMe } from '../../services/authService';
import { blockUser } from '../../services/profileService';
import { ACCENT, CANVAS, INK, INK_LINE, INK_MUTED } from '../../theme/brand';
import { optimizePhotoUrl } from '../../utils/photoUrl';
import { BrandFont } from '../../theme/fonts';
import { showAppAlert } from '../../components/AppAlertHost';
import ProfileVoicePromptCard from '../../components/profile/ProfileVoicePromptCard';
import ProfileVideoCard from '../../components/profile/ProfileVideoCard';
import FloatingHearts from '../../components/FloatingHearts';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const PAGE_PAD = 20;
const PHOTO_H = Math.round((SCREEN_W - PAGE_PAD * 2) * (5 / 4));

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

/** Public registered Profile fields eligible for display (schema-backed). */
const PUBLIC_MERGE_KEYS = [
  'name',
  'bio',
  'prompt',
  'prompts',
  'gender',
  'pronouns',
  'sexuality',
  'interestedIn',
  'city',
  'state',
  'intention',
  'height',
  'education',
  'occupation',
  'drinking',
  'smoking',
  'religion',
  'languages',
  'interests',
  'photos',
  'faceVerified',
  'age',
];

const ProfileDetailScreen = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const userId = route.params?.userId;
  const fromMatch = Boolean(route.params?.fromMatch || route.params?.mode === 'match');

  const [profile, setProfile] = useState(route.params?.preview || null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [success, setSuccess] = useState({ visible: false, title: '', message: '' });
  const [matchParty, setMatchParty] = useState({ visible: false, name: '' });
  const [heartsPhotoIndex, setHeartsPhotoIndex] = useState(null);
  const heartsTimer = useRef(null);
  const viewerTapRef = useRef(0);
  const [me, setMe] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(null);
  const [entitlement, setEntitlement] = useState(null);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [likesCapHit, setLikesCapHit] = useState(false);
  const [greetingOpen, setGreetingOpen] = useState(false);
  const [greetGateOpen, setGreetGateOpen] = useState(false);
  const likedRef = useRef(Boolean(route.params?.preview?.likedByMe));

  const unverified = Boolean(
    me?.user && (!me.user.emailVerified || !me.user.faceVerified),
  );
  // Hide the heart only on match-chat profiles. Keep it on Discover / Likes.
  const showPhotoLike = !fromMatch;

  useFocusEffect(
    useCallback(() => {
      fetchMe()
        .then((data) => setMe(data))
        .catch(() => {});
      likeStatus()
        .then((status) => {
          setEntitlement(status || null);
          if (isPremiumLikes(status)) {
            setPaywallOpen(false);
            setLikesCapHit(false);
          } else if (isFreeLikesExhausted(status)) {
            setLikesCapHit(true);
          }
        })
        .catch(() => {});
    }, []),
  );

  const goPlans = useCallback(() => {
    const parent = navigation.getParent();
    if (parent) parent.navigate('Elite');
    else navigation.navigate('Subscription');
  }, [navigation]);

  const goDiscoverCap = useCallback(() => {
    setLikesCapHit(true);
    const names = navigation.getState()?.routeNames || [];
    if (names.includes('DiscoverHome')) {
      navigation.navigate('DiscoverHome', {
        likesExhausted: true,
        passedUserId: userId,
      });
      return;
    }
    navigation.getParent()?.navigate('Discover', {
      screen: 'DiscoverHome',
      params: { likesExhausted: true, passedUserId: userId },
    });
  }, [navigation, userId]);

  const goVerification = useCallback(() => {
    if (!me?.user?.emailVerified) {
      navigation.navigate('VerifyRequired', { email: me?.user?.email });
      return;
    }
    navigation.navigate('FaceVerify');
  }, [me?.user?.email, me?.user?.emailVerified, navigation]);

  const canGreet = Boolean(entitlement?.canGreet);

  const openGreeting = useCallback(() => {
    if (!showPhotoLike || !userId) return;
    if (unverified) {
      goVerification();
      return;
    }
    setGreetingOpen(true);
  }, [goVerification, showPhotoLike, unverified, userId]);

  const sendGreeting = useCallback(
    async (comment) => {
      if (!userId || busy) return;
      const note = String(comment || '').trim();
      if (!note) return;
      if (!canGreet) {
        setGreetingOpen(false);
        setGreetGateOpen(true);
        return;
      }
      setBusy(true);
      setGreetingOpen(false);
      try {
        const result = await likeProfile(userId, {
          kind: 'greeting',
          photoIndex: 0,
          comment: note,
        });
        const merged = mergeLikeEntitlement(entitlement, result?.entitlement);
        setEntitlement(merged);
        likedRef.current = true;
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
        if (result?.matched) {
          setMatchParty({
            visible: true,
            name: profile?.name || '',
          });
        } else {
          setSuccess({
            visible: true,
            title: 'Greeting sent',
            message: 'They’ll see your hello in Likes.',
          });
        }
      } catch (error) {
        const code = error?.response?.data?.data?.code;
        if (code === 'FACE_REQUIRED' || code === 'EMAIL_UNVERIFIED') {
          setGreetingOpen(false);
          goVerification();
          return;
        }
        if (
          code === 'LIKES_EXHAUSTED' ||
          code === 'GREETINGS_EXHAUSTED' ||
          code === 'SUBSCRIPTION_REQUIRED'
        ) {
          setGreetingOpen(false);
          setGreetGateOpen(true);
          return;
        }
        setErrorText(error?.response?.data?.message || 'Greeting not sent. Try again.');
      } finally {
        setBusy(false);
      }
    },
    [busy, canGreet, entitlement, goDiscoverCap, goPlans, goVerification, userId],
  );

  const applyLoadedProfile = useCallback((data) => {
    setProfile((prev) => {
      const next = { ...(prev || {}), ...(data || {}) };
      PUBLIC_MERGE_KEYS.forEach((key) => {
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
      });
      // A like can finish before this fetch returns — never roll liked back to false.
      if (prev?.likedByMe || likedRef.current) next.likedByMe = true;
      likedRef.current = Boolean(next.likedByMe);
      return next;
    });
  }, []);

  const loadProfile = useCallback(() => {
    if (!userId) {
      setLoading(false);
      return Promise.resolve();
    }
    return getDiscoverProfile(userId)
      .then((data) => {
        applyLoadedProfile(data);
      })
      .catch((error) => {
        if (route.params?.preview) {
          setProfile((prev) => {
            const next = { ...(prev || {}), ...route.params.preview };
            if (prev?.likedByMe || likedRef.current) next.likedByMe = true;
            likedRef.current = Boolean(next.likedByMe);
            return next;
          });
        } else {
          setErrorText(error?.response?.data?.message || 'Could not load profile.');
        }
      })
      .finally(() => {
        setLoading(false);
      });
  }, [applyLoadedProfile, route.params?.preview, userId]);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
      return undefined;
    }, [loadProfile]),
  );

  const photos = useMemo(() => {
    const list = Array.isArray(profile?.photos) ? profile.photos.filter(Boolean) : [];
    return list.slice(0, 8).map((uri) => optimizePhotoUrl(uri));
  }, [profile]);

  const age =
    profile?.age ||
    ageFromBirthday(profile?.birthday) ||
    ageFromBirthday(profile?.dob);

  const interestList = listValue(profile?.interests);
  const languageList = listValue(profile?.languages);
  const interestedInList = listValue(profile?.interestedIn);

  const aboutText = useMemo(() => {
    const fromBio = textValue(profile?.bio);
    if (fromBio) return fromBio;
    const rows = Array.isArray(profile?.prompts) ? profile.prompts : [];
    const aboutRow = rows.find((row) => {
      const q = textValue(row?.question || row?.prompt).toLowerCase();
      return q.includes('about') && textValue(row?.answer);
    });
    if (aboutRow) return textValue(aboutRow.answer);
    // Signup “short bio” sometimes lands in legacy prompt.
    return textValue(profile?.prompt);
  }, [profile]);

  const locationLine = [textValue(profile?.city), textValue(profile?.state)]
    .filter(Boolean)
    .join(', ');
  const distanceLabel =
    profile?.distanceKm != null || profile?.distance != null
      ? `${profile.distanceKm ?? profile.distance} km away`
      : '';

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

  const pronounsLabel = textValue(profile?.pronouns);

  const lifestyleFacts = [];
  const careerFacts = [];

  const voiceBlock =
    textValue(profile?.voicePromptUrl) ? (
      <ProfileVoicePromptCard
        title="Hear my voice"
        audioUrl={profile.voicePromptUrl}
        durationSec={Number(profile?.voicePromptDuration) || 0}
        avatarUrl={photos[0] || ''}
        style={styles.voiceCard}
      />
    ) : null;

  const videoUrl =
    textValue(profile?.profileVideoUrl) ||
    textValue(profile?.videoUrl) ||
    textValue(profile?.profileVideo) ||
    null;
  const videoPoster =
    textValue(profile?.profileVideoPosterUrl) ||
    textValue(profile?.videoPoster) ||
    photos[0] ||
    null;

  const alreadyLiked = Boolean(profile?.likedByMe || likedRef.current);
  const canLike = showPhotoLike && !alreadyLiked && Boolean(userId);

  const playPhotoHearts = useCallback((photoIndex) => {
    if (heartsTimer.current) clearTimeout(heartsTimer.current);
    setHeartsPhotoIndex(photoIndex);
    heartsTimer.current = setTimeout(() => {
      setHeartsPhotoIndex(null);
      heartsTimer.current = null;
    }, 1100);
  }, []);

  useEffect(
    () => () => {
      if (heartsTimer.current) clearTimeout(heartsTimer.current);
    },
    [],
  );

  /** One-tap like — same rising-heart burst as Home. */
  const sendLike = useCallback(
    async (item = {}) => {
      if (!showPhotoLike || !userId) return;
      if (unverified) {
        goVerification();
        return;
      }
      const photoIndex = Number.isFinite(item?.index) ? item.index : 0;
      if (likedRef.current || profile?.likedByMe) {
        playPhotoHearts(photoIndex);
        return;
      }
      if (busy) return;
      if (!isPremiumLikes(entitlement) && (likesCapHit || isFreeLikesExhausted(entitlement))) {
        goDiscoverCap();
        return;
      }
      likedRef.current = true;
      setBusy(true);
      playPhotoHearts(photoIndex);
      setProfile((prev) => (prev ? { ...prev, likedByMe: true } : prev));
      try {
        const result = await likeProfile(userId, {
          kind: 'like',
          photoIndex,
        });
        const merged = mergeLikeEntitlement(entitlement, result?.entitlement);
        setEntitlement(merged);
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
        if (result?.matched) {
          setMatchParty({
            visible: true,
            name: profile?.name || '',
          });
        }
        if (isFreeLikesExhausted(merged)) {
          setTimeout(() => goDiscoverCap(), 1100);
        }
      } catch (error) {
        likedRef.current = false;
        setProfile((prev) => (prev ? { ...prev, likedByMe: false } : prev));
        const code = error?.response?.data?.data?.code;
        if (code === 'FACE_REQUIRED' || code === 'EMAIL_UNVERIFIED') {
          goVerification();
          return;
        }
        if (
          code === 'LIKES_EXHAUSTED' ||
          code === 'GREETINGS_EXHAUSTED' ||
          code === 'SUBSCRIPTION_REQUIRED'
        ) {
          goDiscoverCap();
          return;
        }
        setErrorText(error?.response?.data?.message || 'Like not sent. Try again.');
      } finally {
        setBusy(false);
      }
    },
    [
      busy,
      entitlement,
      goDiscoverCap,
      goVerification,
      likesCapHit,
      playPhotoHearts,
      profile?.likedByMe,
      profile?.name,
      showPhotoLike,
      unverified,
      userId,
    ],
  );

  const onShare = async () => {
    setMenuOpen(false);
    try {
      await Share.share({
        message: `Check out ${profile?.name || 'this profile'} on Handles`,
        title: 'Share profile',
      });
    } catch {
      /* cancelled */
    }
  };

  const onBlock = () => {
    setMenuOpen(false);
    if (!userId) return;
    showAppAlert(
      'Block this person?',
      'They won’t appear in Discover and can’t message you.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          style: 'destructive',
          onPress: async () => {
            try {
              await blockUser(userId);
              showAppAlert('Blocked', 'This person was blocked.');
              navigation.goBack();
            } catch (error) {
              showAppAlert(
                'Could not block',
                error?.response?.data?.message || 'Try again.',
              );
            }
          },
        },
      ],
    );
  };

  const onReport = () => {
    setMenuOpen(false);
    showAppAlert(
      'Report this profile?',
      'Our safety team will review this account.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Report',
          style: 'destructive',
          onPress: () =>
            showAppAlert('Report submitted', 'Thanks — our team will review this.'),
        },
      ],
    );
  };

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

  const videoBlock = videoUrl ? (
    <ProfileVideoCard videoUrl={videoUrl} posterUrl={videoPoster} height={PHOTO_H * 0.72} />
  ) : null;

  /** Interleave info with photos; leftovers render after the last photo. */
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

  const bottomPad = Math.max(insets.bottom, 24) + (showPhotoLike ? 96 : 28);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={10} style={styles.topBtn}>
          <IconBack color={INK} />
        </Pressable>
        <View style={styles.topCenter}>
          <AppText style={styles.topName} numberOfLines={1}>
            {textValue(profile?.name) || 'Profile'}
          </AppText>
          {profile?.faceVerified ? <IconVerified color={ACCENT} size={16} /> : null}
        </View>
        <Pressable onPress={() => setMenuOpen(true)} hitSlop={10} style={styles.topBtn}>
          <IconMore color={INK} />
        </Pressable>
      </View>

      {likesCapHit && !fromMatch ? (
        <View style={styles.loaderWrap}>
          <EmptyStateCard
            kind="likes"
            plain
            title={`You've used all ${likeLimitOf(entitlement)} free likes`}
            message={resetCopy(entitlement)}
            ctaLabel="Buy plan"
            onCta={goPlans}
          />
        </View>
      ) : loading && !profile ? (
        <View style={styles.loaderWrap}>
          <AppLoader size="large" />
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.content, { paddingBottom: bottomPad }]}
          showsVerticalScrollIndicator={false}
        >
          {photos.length ? (
            photos.map((uri, index) => (
              <React.Fragment key={`photo-${index}-${uri}`}>
                <ProfilePhotoBlock
                  uri={uri}
                  height={PHOTO_H}
                  liked={alreadyLiked}
                  heartsActive={heartsPhotoIndex === index}
                  onPress={() => setViewerIndex(index)}
                  onDoubleLike={
                    canLike ? () => sendLike({ type: 'photo', uri, index }) : undefined
                  }
                  onLike={
                    canLike
                      ? () => sendLike({ type: 'photo', uri, index })
                      : showPhotoLike
                        ? () => playPhotoHearts(index)
                        : undefined
                  }
                />
                {afterPhoto(index)}
              </React.Fragment>
            ))
          ) : (
            <>
              <View style={[styles.photoEmpty, { height: PHOTO_H }]}>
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

          {errorText ? (
            <AppText style={styles.error} align="center">
              {errorText}
            </AppText>
          ) : null}

          {/* {profile?.canChat ? (
            <Pressable
              style={styles.chatCta}
              onPress={() => {
                if (profile?.conversationId) {
                  navigation.navigate('Matches', {
                    screen: 'Chat',
                    params: {
                      conversationId: profile.conversationId,
                      name: profile?.name,
                      avatar: photos[0],
                      otherUserId: userId,
                    },
                  });
                  return;
                }
                navigation.navigate('Matches');
              }}
            >
              <AppText style={styles.chatCtaText}>Open chat</AppText>
            </Pressable>
          ) : null} */}
        </ScrollView>
      )}

      {showPhotoLike ? (
        <Pressable
          onPress={openGreeting}
          disabled={busy}
          style={[
            styles.greetDock,
            { left: PAGE_PAD, bottom: Math.max(insets.bottom, 8) + 88 },
          ]}
          accessibilityLabel="Send greeting"
        >
          <SvgXml xml={DISCOVER_BOOKMARK} width={46} height={46} />
        </Pressable>
      ) : null}

      <GreetingNoteSheet
        visible={greetingOpen}
        photoUri={photos[0]}
        loading={busy}
        onClose={() => {
          if (!busy) setGreetingOpen(false);
        }}
        onSend={sendGreeting}
      />

      <PremiumUpgradeGate
        visible={greetGateOpen}
        onClose={() => setGreetGateOpen(false)}
        onBuyPlan={() => {
          setGreetGateOpen(false);
          goPlans();
        }}
      />

      <LikesPaywall
        visible={paywallOpen}
        onClose={() => setPaywallOpen(false)}
        navigation={navigation}
        entitlement={entitlement}
        onViewPlans={goPlans}
      />

      <SuccessMoment
        visible={success.visible}
        title={success.title}
        message={success.message}
        onDone={() => {
          setSuccess({ visible: false, title: '', message: '' });
        }}
      />

      <MatchCelebration
        visible={matchParty.visible}
        personName={matchParty.name}
        onKeepBrowsing={() => setMatchParty({ visible: false, name: '' })}
        onOpenMatches={() => {
          setMatchParty({ visible: false, name: '' });
          navigation.getParent()?.navigate('Matches');
        }}
      />

      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
      >
        <Pressable style={styles.menuBackdrop} onPress={() => setMenuOpen(false)}>
          <View style={[styles.menuCard, { marginTop: insets.top + 52 }]}>
            <Pressable style={styles.menuItem} onPress={onShare}>
              <AppText style={styles.menuText}>Share profile</AppText>
            </Pressable>
            <Pressable style={styles.menuItem} onPress={onBlock}>
              <AppText style={styles.menuDanger}>Block</AppText>
            </Pressable>
            <Pressable style={styles.menuItem} onPress={onReport}>
              <AppText style={styles.menuDanger}>Report</AppText>
            </Pressable>
            <Pressable style={styles.menuItem} onPress={() => setMenuOpen(false)}>
              <AppText style={styles.menuText}>Cancel</AppText>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      <Modal
        visible={viewerIndex != null}
        transparent
        animationType="fade"
        onRequestClose={() => setViewerIndex(null)}
      >
        <View style={styles.viewer}>
          <Pressable
            style={[styles.viewerClose, { top: insets.top + 12 }]}
            onPress={() => setViewerIndex(null)}
          >
            <IconClose color="#FFFFFF" size={22} />
          </Pressable>
          <FlatList
            data={photos}
            horizontal
            pagingEnabled
            initialScrollIndex={viewerIndex || 0}
            getItemLayout={(_, index) => ({
              length: SCREEN_W,
              offset: SCREEN_W * index,
              index,
            })}
            keyExtractor={(uri, i) => `viewer-${i}-${uri}`}
            renderItem={({ item, index }) => (
              <Pressable
                style={styles.viewerPage}
                onPress={() => {
                  if (!canLike) return;
                  const now = Date.now();
                  if (now - (viewerTapRef.current || 0) < 280) {
                    viewerTapRef.current = 0;
                    sendLike({ type: 'photo', uri: item, index });
                    return;
                  }
                  viewerTapRef.current = now;
                }}
              >
                <Image source={{ uri: item }} style={styles.viewerImage} resizeMode="contain" />
                <FloatingHearts
                  active={heartsPhotoIndex === index}
                  riseFromBottom={false}
                />
              </Pressable>
            )}
          />
          {canLike && viewerIndex != null ? (
            <View style={[styles.viewerLikeWrap, { bottom: insets.bottom + 24 }]}>
              <CircleControl
                size={56}
                background={ACCENT}
                onPress={() => {
                  const idx = viewerIndex || 0;
                  sendLike({ type: 'photo', uri: photos[idx], index: idx });
                }}
              >
                <IconHeart color="#FFFFFF" size={24} filled />
              </CircleControl>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: CANVAS },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingBottom: 8,
  },
  topBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  topName: {
    fontSize: 16,
    fontWeight: '700',
    color: INK,
    fontFamily: BrandFont.ui,
    maxWidth: '70%',
  },
  loaderWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: PAGE_PAD,
    paddingTop: 4,
  },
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
  photoEmpty: {
    width: '100%',
    borderRadius: 24,
    backgroundColor: '#E8E8E8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  voiceCard: { marginBottom: 16 },
  videoCard: {
    width: '100%',
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: 16,
    backgroundColor: '#111',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoPoster: { ...StyleSheet.absoluteFillObject, opacity: 0.85 },
  videoFallback: { ...StyleSheet.absoluteFillObject, backgroundColor: '#222' },
  playBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playGlyph: { color: '#FFF', fontSize: 22, marginLeft: 3 },
  videoHint: {
    position: 'absolute',
    left: 14,
    bottom: 14,
    color: '#FFF',
    fontWeight: '700',
    fontFamily: BrandFont.ui,
  },
  chatCta: {
    marginTop: 8,
    minHeight: 54,
    borderRadius: 999,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatCtaText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 16,
    fontFamily: BrandFont.ui,
  },
  error: { color: '#E4574C', marginTop: 8 },
  menuBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.25)',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
  },
  menuCard: {
    width: 220,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: INK_LINE,
  },
  menuItem: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: INK_LINE,
  },
  menuDanger: {
    color: '#C0392B',
    fontWeight: '700',
    fontFamily: BrandFont.ui,
  },
  menuText: {
    color: INK,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
  },
  viewer: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
  },
  viewerClose: {
    position: 'absolute',
    right: 16,
    zIndex: 2,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  viewerPage: {
    width: SCREEN_W,
    height: SCREEN_H,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewerImage: {
    width: SCREEN_W,
    height: SCREEN_H * 0.8,
  },
  viewerLikeWrap: {
    position: 'absolute',
    alignSelf: 'center',
  },
  greetDock: {
    position: 'absolute',
    zIndex: 20,
    elevation: 12,
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.94)',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
});

export default ProfileDetailScreen;
