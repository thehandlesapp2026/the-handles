import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SvgXml } from 'react-native-svg';
import { DISCOVER_BOOKMARK } from '../../assets/figma/svgs';
import InkScaffold from '../../components/layout/InkScaffold';
import AppLoader from '../../components/AppLoader';
import AppText from '../../components/AppText';
import MatchCelebration from '../../components/dating/MatchCelebration';
import StackedMatchCarousel from '../../components/dating/StackedMatchCarousel';
import FloatingHearts from '../../components/FloatingHearts';
import { ProfileBasicsSection } from '../../components/dating/ProfileBasicsCard';
import BoostBadge from '../../components/dating/BoostBadge';
import { isEmailUnverifiedError, openVerifyEmail } from '../../navigation/navigationRef';
import { EmptyStateCard } from '../../components/EmptyStateArt';
import {
  IconBolt,
  IconVerified,
} from '../../components/icons/SvgIcon';
import {
  activateBoost,
  likeProfile,
  likeStatus,
  listReceivedLikes,
  listSentLikes,
} from '../../services/accountService';
import LikesPaywall from '../../components/subscription/LikesPaywall';
import { BrandFont } from '../../theme/fonts';
import { optimizePhotoUrl } from '../../utils/photoUrl';
import { ACCENT, CANVAS, INK, INK_MUTED } from '../../theme/brand';

const { width: SCREEN_W } = Dimensions.get('window');
const PAGE_PAD = 24;
const PHOTO_W = SCREEN_W - PAGE_PAD * 2;
const PHOTO_H = Math.round(PHOTO_W * (5 / 4));
const GREETING_CARD_ICON = 24;

const GreetingMark = () => (
  <SvgXml
    xml={DISCOVER_BOOKMARK}
    width={GREETING_CARD_ICON}
    height={GREETING_CARD_ICON}
  />
);

const SEGMENTS = [
  { key: 'forYou', label: 'For you' },
  { key: 'youLiked', label: 'You liked' },
];

const dedupeLikes = (mapped) => {
  const seen = new Set();
  return mapped.filter((row) => {
    const id = String(row.userId || row.id || '');
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
};

const pickSexuality = (like) =>
  String(
    like?.sexuality ||
      like?.orientation ||
      like?.sexualOrientation ||
      '',
  ).trim();

const mapLikeToProfile = (like) => ({
  ...like,
  id: like.id,
  userId: like.userId,
  name: like.name,
  age: like.age,
  city: like.city || like.location,
  state: like.state || '',
  gender: like.gender,
  sexuality: pickSexuality(like),
  orientation: pickSexuality(like),
  height: like.height,
  occupation: like.occupation,
  education: like.education,
  intention: like.intention,
  religion: like.religion,
  drinking: like.drinking,
  smoking: like.smoking,
  languages: Array.isArray(like.languages)
    ? like.languages.filter(Boolean)
    : like.languages
      ? [like.languages]
      : [],
  bio: like.bio || '',
  greetingNote:
    (like.isGreeting || like.kind === 'greeting')
      ? String(like.greetingNote || like.comment || '').trim()
        || (like.isGreeting ? 'Sent you a greeting' : '')
      : '',
  kind: like.kind || 'like',
  isGreeting: Boolean(like.isGreeting || like.kind === 'greeting'),
  prompt: like.prompt || like.likedPrompt,
  prompts: like.prompts,
  interests: like.interests,
  faceVerified: like.faceVerified,
  isBoosted: like.isBoosted,
  matched: Boolean(like.matched),
  likedYouBack: Boolean(like.likedYouBack),
  theirGreetingNote: like.theirGreetingNote || '',
  conversationId: like.conversationId || null,
  matchPercent: like.matchPercent || like.matchScore || null,
  active: like.active || 'Active recently',
  photos: (Array.isArray(like.photos) && like.photos.length
    ? like.photos
    : like.photo
      ? [like.photo]
      : []
  ).map((uri) => optimizePhotoUrl(uri)),
});

const firstPhoto = (person) => {
  const list = Array.isArray(person?.photos) ? person.photos.filter(Boolean) : [];
  return list[0] || null;
};

const LikesScreen = ({ navigation }) => {
  const [segment, setSegment] = useState('forYou');
  const [receivedLikes, setReceivedLikes] = useState([]);
  const [sentLikes, setSentLikes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [boostNote, setBoostNote] = useState('');
  const [personIndex, setPersonIndex] = useState(0);
  const [celebration, setCelebration] = useState({ visible: false, name: '' });
  const [likesLocked, setLikesLocked] = useState(false);
  const [likedYouCount, setLikedYouCount] = useState(0);
  const [entitlement, setEntitlement] = useState(null);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const receivedRef = useRef([]);
  const sentRef = useRef([]);
  receivedRef.current = receivedLikes;
  sentRef.current = sentLikes;

  const showMatchCelebration = (name) => {
    setCelebration({ visible: true, name: name || '' });
  };

  const refreshSent = useCallback(async () => {
    try {
      const sentRows = await listSentLikes();
      setSentLikes(dedupeLikes((Array.isArray(sentRows) ? sentRows : []).map(mapLikeToProfile)));
    } catch {
      // ignore
    }
  }, []);

  const goSubscription = useCallback(() => {
    navigation.getParent()?.navigate('Elite');
  }, [navigation]);

  const refreshEntitlement = useCallback(async () => {
    try {
      const status = await likeStatus();
      setEntitlement(status || null);
      if (status?.subscription?.eligible || status?.unlimitedLikes) {
        setPaywallOpen(false);
      }
      return status;
    } catch {
      setEntitlement(null);
      return null;
    }
  }, []);

  const premiumActive = Boolean(entitlement?.subscription?.eligible);
  const canSeeForYou = Boolean(entitlement?.features?.see_likes);
  const likesRemaining = entitlement?.remaining;

  const outOfFreeLikes =
    !premiumActive && typeof likesRemaining === 'number' && likesRemaining <= 0;

  const promptPlanIfNeeded = useCallback(
    () => {
      if (outOfFreeLikes) {
        setPaywallOpen(true);
        return true;
      }
      return false;
    },
    [goSubscription, outOfFreeLikes],
  );

  const load = useCallback(async () => {
    if (!receivedRef.current.length && !sentRef.current.length) setLoading(true);
    setErrorText('');
    try {
      const status = await refreshEntitlement();
      const seeLikes = Boolean(status?.features?.see_likes);

      const sentRows = await listSentLikes().catch(() => []);
      const sentMapped = dedupeLikes(
        (Array.isArray(sentRows) ? sentRows : []).map(mapLikeToProfile),
      );
      setSentLikes(sentMapped);

      try {
        const payload = await listReceivedLikes();
        const rows = Array.isArray(payload?.likes) ? payload.likes : [];
        const receivedMapped = dedupeLikes(rows.map(mapLikeToProfile));
        setReceivedLikes(receivedMapped);
        const first = receivedMapped[0]?.photos?.[0];
        if (first) Image.prefetch(String(first)).catch(() => false);
        setLikedYouCount(Number(payload?.count) || receivedMapped.length);
        const locked = Boolean(payload?.blurred) || !seeLikes;
        setLikesLocked(locked);
      } catch (error) {
        const code = error?.response?.data?.data?.code;
        const httpStatus = error?.response?.status;
        if (httpStatus === 402 || code === 'SUBSCRIPTION_REQUIRED') {
          setLikesLocked(true);
          setReceivedLikes([]);
          setLikedYouCount(0);
        } else {
          const message = error?.response?.data?.message || 'Could not load likes.';
          if (!/email/i.test(String(message))) setErrorText(message);
          setReceivedLikes([]);
          setLikedYouCount(0);
          setLikesLocked(!seeLikes);
        }
      }
      setPersonIndex(0);
    } finally {
      setLoading(false);
    }
  }, [refreshEntitlement]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const likes = segment === 'forYou' ? receivedLikes : sentLikes;
  const isForYou = segment === 'forYou';

  const listed = likes[personIndex] || null;
  const person = listed;
  const nextPerson = likes.length > 1 ? likes[(personIndex + 1) % likes.length] : null;
  const frontUri = firstPhoto(person);
  const backUri = firstPhoto(nextPerson) || firstPhoto(person);
  const matchPct =
    person?.matchPercent != null ? Math.round(Number(person.matchPercent)) : null;

  const basicsHighlight = useMemo(() => {
    if (!person) return [];
    return [
      { icon: 'gender', value: person.gender || '' },
      {
        icon: 'age',
        value: person.age != null && person.age !== '' ? String(person.age) : '',
      },
      {
        icon: 'orientation',
        value: person.sexuality || person.orientation || '',
      },
    ];
  }, [person]);

  const restBasics = useMemo(() => {
    if (!person) return [];
    const location = [person.city, person.state].filter(Boolean).join(', ');
    const languages = Array.isArray(person.languages)
      ? person.languages.filter(Boolean).join(', ')
      : '';
    return [
      person.height ? { icon: 'height', label: person.height } : null,
      person.religion ? { icon: 'religion', label: person.religion } : null,
      person.drinking ? { icon: 'drinking', label: person.drinking } : null,
      person.smoking ? { icon: 'smoking', label: person.smoking } : null,
      person.occupation ? { icon: 'occupation', label: person.occupation } : null,
      person.education ? { icon: 'education', label: person.education } : null,
      languages ? { icon: 'languages', label: languages } : null,
      location ? { icon: 'location', label: location } : null,
      person.intention ? { icon: 'intention', label: person.intention } : null,
    ].filter(Boolean);
  }, [person]);

  const goNextPerson = () => {
    if (likes.length < 2) return;
    setPersonIndex((i) => (i + 1) % likes.length);
  };

  const goPrevPerson = () => {
    if (likes.length < 2) return;
    setPersonIndex((i) => (i - 1 + likes.length) % likes.length);
  };

  const openFullProfile = () => {
    if (!person) return;
    // Same ProfileDetail page as Discover — stay in Likes stack.
    navigation.navigate('ProfileDetail', {
      userId: person.userId,
      preview: { ...person },
      fromLikes: true,
    });
  };


  const onMatch = async () => {
    if (!person?.userId || busy || person.matched) return;
    if (promptPlanIfNeeded()) return;
    setBusy(true);
    setErrorText('');
    try {
      const result = await likeProfile(person.userId);
      const name = person.name;
      const applyMatch = (prev) =>
        prev.map((item) =>
          item.id === person.id || item.userId === person.userId
            ? {
                ...item,
                matched: Boolean(result?.matched) || item.matched,
                conversationId: result?.conversationId || item.conversationId,
                likedYouBack: Boolean(result?.matched) || item.likedYouBack,
              }
            : item,
        );
      setReceivedLikes(applyMatch);
      setSentLikes(applyMatch);
      if (result?.matched) {
        showMatchCelebration(name);
      }
      refreshEntitlement();
      refreshSent();
    } catch (error) {
      const code = error?.response?.data?.data?.code;
      if (code === 'LIKES_EXHAUSTED' || code === 'SUBSCRIPTION_REQUIRED') {
        setPaywallOpen(true);
        return;
      }
      if (code === 'EMAIL_UNVERIFIED') {
        openVerifyEmail();
        return;
      }
      if (code === 'FACE_REQUIRED') {
        navigation.navigate('Discover', { screen: 'FaceVerify' });
        return;
      }
      setErrorText(error?.response?.data?.message || 'Could not match. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const segmentTabs = (
    <View style={styles.segmentRow}>
      {SEGMENTS.map(({ key, label }) => {
        const active = segment === key;
        const count = key === 'forYou' ? likedYouCount : 0;
        const badge = count > 99 ? '99+' : String(count);
        return (
          <Pressable
            key={key}
            onPress={() => {
              setSegment(key);
              setPersonIndex(0);
            }}
            style={[styles.segmentTab, active && styles.segmentTabActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            <AppText style={[styles.segmentLabel, active && styles.segmentLabelActive]}>
              {label}
            </AppText>
            {count > 0 ? (
              <View style={styles.tabBadge}>
                <AppText style={styles.tabBadgeText}>{badge}</AppText>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );

  const forYouLocked = isForYou && (likesLocked || !canSeeForYou);
  const showForYouPaywall = forYouLocked && !person;
  const showEmpty = !person && !showForYouPaywall;

  return (
    <InkScaffold
      title="Likes"
      right={
        <Pressable
          style={styles.boostBtn}
          onPress={async () => {
            try {
              await activateBoost();
              setErrorText('');
              setBoostNote('Boost is on for 1 hour.');
            } catch (error) {
              const code = error?.response?.data?.data?.code;
              if (isEmailUnverifiedError(error)) {
                openVerifyEmail();
                return;
              }
              if (
                error?.response?.status === 402 ||
                code === 'SUBSCRIPTION_REQUIRED' ||
                code === 'BOOST_CREDITS_REQUIRED'
              ) {
                navigation.getParent()?.navigate('Elite');
                return;
              }
              setErrorText(error?.response?.data?.message || 'Could not start Boost.');
            }
          }}
        >
          <IconBolt color={ACCENT} size={24} />
          <AppText variant="caption" color={INK} style={styles.boostLabel}>
            Boost
          </AppText>
        </Pressable>
      }
    >
      {segmentTabs}

      {loading ? (
        <AppLoader size="large" fullScreen />
      ) : showForYouPaywall ? (
        <View style={styles.upgradeWrap}>
          <EmptyStateCard
            plain
            kind="likes"
            title="No likes yet"
            message="People who like you will show up here. Go Elite to see them when they do."
          />
          <Pressable
            style={({ pressed }) => [
              styles.viewBtn,
              pressed && styles.viewBtnPressed,
            ]}
            onPress={goSubscription}
          >
            <AppText style={styles.viewBtnText}>Explore Elite</AppText>
          </Pressable>
        </View>
      ) : showEmpty ? (
        <View style={styles.upgradeWrap}>
          <EmptyStateCard
            plain
            kind="likes"
            title={isForYou ? 'No likes yet' : 'No likes sent yet'}
            message={
              isForYou
                ? 'People who liked you will appear under For you.'
                : 'Profiles you like in Discover will show up here.'
            }
          />
        </View>
      ) : forYouLocked ? (
        <View style={styles.lockedWrap}>
          <AppText style={styles.lockHeadline}>
            {likedYouCount} {likedYouCount === 1 ? 'person liked' : 'people liked'} you
          </AppText>
          <AppText style={styles.lockSub}>Activate a plan to see who they are</AppText>
          <View style={styles.lockedCardArea}>
            <View style={[styles.carouselWrap, { width: PHOTO_W, height: PHOTO_H }]}>
              <StackedMatchCarousel
                frontUri={frontUri}
                backUri={backUri}
                width={PHOTO_W}
                height={PHOTO_H}
                blurred
                showHeart={false}
                canLike={false}
                onPress={goSubscription}
                onSwipeNext={goNextPerson}
                onSwipePrev={goPrevPerson}
              />
            </View>
            {likes.length > 1 ? (
              <View style={styles.personDots}>
                {likes.map((item, i) => (
                  <Pressable
                    key={item.id}
                    hitSlop={8}
                    onPress={() => setPersonIndex(i)}
                    accessibilityLabel={`Show like ${i + 1} of ${likes.length}`}
                    style={[styles.personDot, i === personIndex && styles.personDotActive]}
                  />
                ))}
              </View>
            ) : null}
          </View>
          <Pressable
            style={({ pressed }) => [
              styles.lockedCta,
              pressed && styles.viewBtnPressed,
            ]}
            onPress={goSubscription}
          >
            <AppText style={styles.viewBtnText}>Explore Elite</AppText>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.headerBlock}>
            <View style={styles.nameRow}>
              <AppText
                style={styles.name}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {person.name || 'Member'}
              </AppText>
              {person.faceVerified ? (
                <IconVerified color={ACCENT} size={18} />
              ) : null}
              <BoostBadge profile={person} />
              {person.matched ? (
                <Pressable
                  onPress={() => showMatchCelebration(person.name)}
                  hitSlop={8}
                  style={styles.matchedPill}
                >
                  <AppText style={styles.matchedPillText}>It's a match</AppText>
                </Pressable>
              ) : null}
            </View>
            <AppText style={styles.meta}>
              {!isForYou && person.matched
                ? 'You both liked each other'
                : !isForYou && person.likedYouBack
                  ? 'They liked you — match when you connect'
                  : !isForYou
                    ? 'Waiting for them to like you back'
                    : person.active || 'Active recently'}
            </AppText>
            {matchPct != null ? (
              <View style={styles.matchRow}>
                <AppText style={styles.matchPct}>{matchPct}%</AppText>
                <AppText style={styles.matchLabel}>matches your profile</AppText>
              </View>
            ) : null}
            {isForYou && personIndex === 0 && person.isGreeting ? (
              <View style={styles.greetingCard}>
                <GreetingMark />
                <AppText style={styles.greetingBody} numberOfLines={3}>
                  {person.greetingNote || 'Sent you a greeting'}
                </AppText>
              </View>
            ) : null}
            {!isForYou && person.isGreeting ? (
              <View style={styles.greetingCard}>
                <GreetingMark />
                <AppText style={styles.greetingBody} numberOfLines={3}>
                  {person.greetingNote || 'Your greeting note'}
                </AppText>
              </View>
            ) : null}
            {!isForYou && person.theirGreetingNote ? (
              <View style={styles.greetingCard}>
                <GreetingMark />
                <AppText style={styles.greetingBody} numberOfLines={3}>
                  {person.theirGreetingNote}
                </AppText>
              </View>
            ) : null}
          </View>

          <View style={[styles.carouselWrap, { width: PHOTO_W, height: PHOTO_H }]}>
            <StackedMatchCarousel
              frontUri={frontUri}
              backUri={backUri}
              width={PHOTO_W}
              height={PHOTO_H}
              showHeart={isForYou && !person.matched}
              canLike={isForYou && !person.matched}
              liking={busy}
              onLike={onMatch}
              onSwipeNext={goNextPerson}
              onSwipePrev={goPrevPerson}
            />
            {person.matched ? (
              <FloatingHearts active continuous riseFromBottom />
            ) : null}
          </View>

          {likes.length > 1 ? (
            <View style={styles.personDots}>
              {likes.map((item, i) => (
                <Pressable
                  key={item.id}
                  hitSlop={8}
                  onPress={() => setPersonIndex(i)}
                  accessibilityLabel={`Show like ${i + 1} of ${likes.length}`}
                  style={[styles.personDot, i === personIndex && styles.personDotActive]}
                />
              ))}
            </View>
          ) : null}

          <View style={styles.basicsWrap}>
            <ProfileBasicsSection highlight={basicsHighlight} items={restBasics} title="" />
          </View>

          {person.matched ? (
            <Pressable
              style={({ pressed }) => [
                styles.viewBtn,
                pressed && styles.viewBtnPressed,
              ]}
              onPress={() => navigation.getParent()?.navigate('Matches')}
            >
              <AppText style={styles.viewBtnText}>Open Matches</AppText>
            </Pressable>
          ) : null}

          {boostNote ? <AppText style={styles.boostNote}>{boostNote}</AppText> : null}
          {errorText ? <AppText style={styles.error}>{errorText}</AppText> : null}

          {!person.matched ? (
            <>
              {isForYou ? (
                <Pressable
                  style={({ pressed }) => [
                    styles.matchBackBtn,
                    (pressed || busy) && styles.greetingBtnPressed,
                  ]}
                  onPress={onMatch}
                  disabled={busy}
                  accessibilityLabel="Like back"
                >
                  <AppText style={styles.matchBackBtnText}>
                    {busy ? 'Matching…' : 'Like back'}
                  </AppText>
                </Pressable>
              ) : null}
              <Pressable
                style={({ pressed }) => [
                  styles.greetingBtn,
                  pressed && styles.greetingBtnPressed,
                ]}
                onPress={openFullProfile}
              >
                <AppText style={styles.greetingBtnText}>View profile</AppText>
              </Pressable>
            </>
          ) : null}
        </ScrollView>
      )}

      <LikesPaywall
        visible={paywallOpen}
        onClose={() => setPaywallOpen(false)}
        navigation={navigation}
        entitlement={entitlement}
        onViewPlans={goSubscription}
      />

      <MatchCelebration
        visible={celebration.visible}
        personName={celebration.name}
        onKeepBrowsing={() => setCelebration({ visible: false, name: '' })}
        onOpenMatches={() => {
          setCelebration({ visible: false, name: '' });
          navigation.getParent()?.navigate('Matches');
        }}
      />
    </InkScaffold>
  );
};

const styles = StyleSheet.create({
  boostBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  boostLabel: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
  },
  segmentRow: {
    flexDirection: 'row',
    marginHorizontal: 24,
    marginTop: 6,
    marginBottom: 12,
    padding: 4,
    paddingTop: 8,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.05)',
    overflow: 'visible',
  },
  segmentTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    overflow: 'visible',
  },
  tabBadge: {
    position: 'absolute',
    top: -6,
    left: 6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#E5484D',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    zIndex: 2,
  },
  tabBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  segmentTabActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  segmentLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: INK_MUTED,
    fontFamily: BrandFont.ui,
  },
  segmentLabelActive: {
    color: INK,
    fontWeight: '700',
  },
  scroll: { flex: 1, backgroundColor: CANVAS },
  content: { paddingBottom: 28, paddingHorizontal: PAGE_PAD },
  carouselWrap: {
    alignSelf: 'center',
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 20,
  },
  upgradeWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: 40,
    paddingHorizontal: PAGE_PAD,
  },
  lockedWrap: {
    flex: 1,
    paddingHorizontal: PAGE_PAD,
    paddingTop: 8,
  },
  lockHeadline: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700',
    color: INK,
    fontFamily: BrandFont.ui,
    letterSpacing: -0.4,
  },
  lockSub: {
    marginTop: 6,
    marginBottom: 16,
    fontSize: 15,
    lineHeight: 22,
    color: INK_MUTED,
    fontFamily: BrandFont.ui,
  },
  lockedCardArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  lockedCta: {
    width: '100%',
    height: 60,
    borderRadius: 20,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    marginBottom: 8,
  },
  emptyPlanBtn: {
    marginTop: 8,
  },
  headerBlock: { marginBottom: 14 },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  name: {
    flexShrink: 1,
    maxWidth: '72%',
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700',
    color: INK,
    fontFamily: BrandFont.uiBold,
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
  greetingCard: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    backgroundColor: '#FFFFFF',
    maxWidth: '100%',
  },
  greetingBody: {
    flex: 1,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '600',
    color: INK,
    fontFamily: BrandFont.ui,
  },
  matchBackBtn: {
    marginTop: 16,
    width: '100%',
    height: 52,
    borderRadius: 55,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchBackBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: BrandFont.ui,
  },
  greetingBtn: {
    marginTop: 16,
    width: '100%',
    height: 52,
    borderRadius: 55,
    borderWidth: 2,
    borderColor: INK,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  greetingBtnPressed: { opacity: 0.88 },
  greetingBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: INK,
    fontFamily: BrandFont.ui,
  },
  personDots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
  },
  personDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#D8D8D8',
  },
  personDotActive: {
    backgroundColor: ACCENT,
    width: 18,
  },
  basicsWrap: {
    marginTop: 18,
    width: '100%',
  },
  viewBtn: {
    marginTop: 22,
    width: '100%',
    height: 60,
    borderRadius: 20,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewBtnPressed: {
    opacity: 0.88,
  },
  viewBtnText: {
    color: CANVAS,
    fontSize: 16,
    fontWeight: '700',
    fontFamily: BrandFont.ui,
    letterSpacing: 0.3,
  },
  matchedPill: {
    flexShrink: 0,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(0,171,187,0.14)',
  },
  matchedPillText: { color: ACCENT, fontSize: 12, fontWeight: '700', fontFamily: BrandFont.ui },
  boostNote: { color: ACCENT, marginTop: 14, fontWeight: '600', textAlign: 'center' },
  error: { color: '#C0392B', marginTop: 12, textAlign: 'center' },
});

export default LikesScreen;
