import React, { useCallback, useMemo, useState } from 'react';
import {
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import InkScaffold from '../../components/layout/InkScaffold';
import AppLoader from '../../components/AppLoader';
import AppText from '../../components/AppText';
import GreetingNoteSheet from '../../components/dating/GreetingNoteSheet';
import MatchCelebration from '../../components/dating/MatchCelebration';
import StackedMatchCarousel from '../../components/dating/StackedMatchCarousel';
import FloatingHearts from '../../components/FloatingHearts';
import ProfileBasicsCard from '../../components/dating/ProfileBasicsCard';
import BoostBadge from '../../components/dating/BoostBadge';
import { isEmailUnverifiedError, openVerifyEmail } from '../../navigation/navigationRef';
import { EmptyStateCard } from '../../components/EmptyStateArt';
import {
  IconBolt,
  IconCake,
  IconPeople,
  IconPin,
  IconVerified,
} from '../../components/icons/SvgIcon';
import {
  activateBoost,
  likeProfile,
  listReceivedLikes,
  listSentLikes,
} from '../../services/accountService';
import { BrandFont } from '../../theme/fonts';
import { ACCENT, CANVAS, INK, INK_MUTED } from '../../theme/brand';

const { width: SCREEN_W } = Dimensions.get('window');
const PAGE_PAD = 24;
const PHOTO_W = SCREEN_W - PAGE_PAD * 2;
const PHOTO_H = Math.round(PHOTO_W * (5 / 4));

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

const mapLikeToProfile = (like) => ({
  id: like.id,
  userId: like.userId,
  name: like.name,
  age: like.age,
  city: like.city || like.location,
  gender: like.gender,
  height: like.height,
  occupation: like.occupation,
  education: like.education,
  intention: like.intention,
  religion: like.religion,
  bio: like.bio || '',
  greetingNote:
    like.greetingNote
    || (like.isGreeting || like.kind === 'greeting'
      ? like.comment || (like.isGreeting ? 'Sent you a greeting' : '')
      : ''),
  kind: like.kind || 'like',
  isGreeting: Boolean(like.isGreeting || like.kind === 'greeting'),
  prompt: like.prompt || like.likedPrompt,
  prompts: like.prompts,
  interests: like.interests,
  languages: like.languages,
  faceVerified: like.faceVerified,
  isBoosted: like.isBoosted,
  matched: Boolean(like.matched),
  likedYouBack: Boolean(like.likedYouBack),
  theirGreetingNote: like.theirGreetingNote || '',
  conversationId: like.conversationId || null,
  matchPercent: like.matchPercent || like.matchScore || null,
  active: like.active || 'Active recently',
  photos: Array.isArray(like.photos) && like.photos.length
    ? like.photos
    : like.photo
      ? [like.photo]
      : [],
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
  const [needsUpgrade, setNeedsUpgrade] = useState(false);
  const [greetingOpen, setGreetingOpen] = useState(false);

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

  const load = useCallback(async () => {
    setLoading(true);
    setErrorText('');
    setNeedsUpgrade(false);
    try {
      const sentRows = await listSentLikes().catch(() => []);
      const sentMapped = dedupeLikes(
        (Array.isArray(sentRows) ? sentRows : []).map(mapLikeToProfile),
      );
      setSentLikes(sentMapped);

      try {
        const rows = await listReceivedLikes();
        const receivedMapped = dedupeLikes(
          (Array.isArray(rows) ? rows : []).map(mapLikeToProfile),
        );
        setReceivedLikes(receivedMapped);
      } catch (error) {
        const code = error?.response?.data?.data?.code;
        const status = error?.response?.status;
        if (status === 402 || code === 'SUBSCRIPTION_REQUIRED') {
          setNeedsUpgrade(true);
          setReceivedLikes([]);
        } else {
          const message = error?.response?.data?.message || 'Could not load likes.';
          if (!/email/i.test(String(message))) setErrorText(message);
          setReceivedLikes([]);
        }
      }
      setPersonIndex(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const likes = segment === 'forYou' ? receivedLikes : sentLikes;
  const isForYou = segment === 'forYou';

  const person = likes[personIndex] || null;
  const nextPerson = likes.length > 1 ? likes[(personIndex + 1) % likes.length] : null;
  const frontUri = firstPhoto(person);
  const backUri = firstPhoto(nextPerson) || firstPhoto(person);
  const matchPct =
    person?.matchPercent != null ? Math.round(Number(person.matchPercent)) : null;

  const restBasics = useMemo(() => {
    if (!person) return [];
    return [
      person.height ? { icon: 'height', label: person.height } : null,
      person.occupation ? { icon: 'job', label: person.occupation } : null,
      person.education ? { icon: 'education', label: person.education } : null,
      person.religion ? { icon: 'religion', label: person.religion } : null,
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

  const sendGreeting = async (comment) => {
    if (!person?.userId || busy || person.matched) return;
    setBusy(true);
    setErrorText('');
    try {
      const result = await likeProfile(person.userId, {
        kind: 'greeting',
        comment: comment || undefined,
      });
      setGreetingOpen(false);
      if (result?.matched) {
        const name = person.name;
        setReceivedLikes((prev) =>
          prev.map((item) =>
            item.id === person.id
              ? {
                  ...item,
                  matched: true,
                  conversationId: result?.conversationId || item.conversationId,
                }
              : item,
          ),
        );
        setSentLikes((prev) =>
          prev.map((item) =>
            item.userId === person.userId
              ? {
                  ...item,
                  matched: true,
                  likedYouBack: true,
                  conversationId: result?.conversationId || item.conversationId,
                }
              : item,
          ),
        );
        showMatchCelebration(name);
      }
      refreshSent();
    } catch (error) {
      const code = error?.response?.data?.data?.code;
      if (code === 'LIKES_EXHAUSTED') {
        setGreetingOpen(false);
        navigation.navigate('Profile', { screen: 'Subscription' });
        return;
      }
      if (code === 'EMAIL_UNVERIFIED') {
        setGreetingOpen(false);
        openVerifyEmail();
        return;
      }
      if (code === 'FACE_REQUIRED') {
        setGreetingOpen(false);
        navigation.navigate('Discover', { screen: 'FaceVerify' });
        return;
      }
      setErrorText(error?.response?.data?.message || 'Greeting not sent. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const onMatch = async () => {
    if (!person?.userId || busy || person.matched) return;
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
      refreshSent();
    } catch (error) {
      const code = error?.response?.data?.data?.code;
      if (code === 'LIKES_EXHAUSTED') {
        navigation.navigate('Profile', { screen: 'Subscription' });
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
          </Pressable>
        );
      })}
    </View>
  );

  const emptyForYou = needsUpgrade;
  const showUpgrade = isForYou && emptyForYou;
  const showEmpty = !person && !showUpgrade;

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
                navigation.navigate('Profile', { screen: 'Subscription' });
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
      ) : showUpgrade ? (
        <View style={styles.upgradeWrap}>
          <EmptyStateCard
            plain
            kind="likes"
            title="See who likes you"
            message="Upgrade to unlock For you and match with people already interested."
          />
          <Pressable
            style={({ pressed }) => [
              styles.viewBtn,
              pressed && styles.viewBtnPressed,
            ]}
            onPress={() => navigation.navigate('Profile', { screen: 'Subscription' })}
          >
            <AppText style={styles.viewBtnText}>View memberships</AppText>
          </Pressable>
        </View>
      ) : showEmpty ? (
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
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.headerBlock}>
            <View style={styles.nameRow}>
              <AppText style={styles.name}>{person.name || 'Member'}</AppText>
              {person.faceVerified ? (
                <IconVerified color={ACCENT} size={20} />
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
            {isForYou && person.isGreeting && person.greetingNote ? (
              <View style={styles.greetingCard}>
                <AppText style={styles.greetingLabel}>Greeting note</AppText>
                <AppText style={styles.greetingBody}>{person.greetingNote}</AppText>
              </View>
            ) : null}
            {!isForYou && person.isGreeting && person.greetingNote ? (
              <View style={styles.greetingCard}>
                <AppText style={styles.greetingLabel}>Your greeting note</AppText>
                <AppText style={styles.greetingBody}>{person.greetingNote}</AppText>
              </View>
            ) : null}
            {!isForYou && person.theirGreetingNote ? (
              <View style={styles.greetingCard}>
                <AppText style={styles.greetingLabel}>Their greeting note</AppText>
                <AppText style={styles.greetingBody}>{person.theirGreetingNote}</AppText>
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
            {!isForYou && person.matched ? (
              <>
                <FloatingHearts active />
                <View style={styles.matchBanner} pointerEvents="none">
                  <AppText style={styles.matchBannerText}>It's a match</AppText>
                </View>
              </>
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

          <View style={styles.topRow}>
            <View style={styles.topCol}>
              <IconCake color={INK_MUTED} size={18} />
              <AppText style={styles.topValue} numberOfLines={1}>
                {person.age != null ? String(person.age) : '—'}
              </AppText>
            </View>
            <View style={styles.topDivider} />
            <View style={styles.topCol}>
              <IconPin color={INK_MUTED} size={18} />
              <AppText style={styles.topValue} numberOfLines={1}>
                {person.city || '—'}
              </AppText>
            </View>
            <View style={styles.topDivider} />
            <View style={styles.topCol}>
              <IconPeople color={INK_MUTED} size={18} />
              <AppText style={styles.topValue} numberOfLines={1}>
                {person.gender || '—'}
              </AppText>
            </View>
          </View>

          {restBasics.length ? <ProfileBasicsCard items={restBasics} /> : null}

          {isForYou && !person.matched ? (
            <Pressable
              style={({ pressed }) => [
                styles.greetingBtn,
                pressed && styles.greetingBtnPressed,
              ]}
              onPress={() => setGreetingOpen(true)}
              disabled={busy}
            >
              <AppText style={styles.greetingBtnText}>Send a greeting</AppText>
            </Pressable>
          ) : null}

          {person.matched ? (
            <Pressable
              style={({ pressed }) => [
                styles.viewBtn,
                pressed && styles.viewBtnPressed,
              ]}
              onPress={() => navigation.navigate('Matches')}
            >
              <AppText style={styles.viewBtnText}>Open Matches</AppText>
            </Pressable>
          ) : null}

          {boostNote ? <AppText style={styles.boostNote}>{boostNote}</AppText> : null}
          {errorText ? <AppText style={styles.error}>{errorText}</AppText> : null}

          {!person.matched ? (
            <Pressable
              style={({ pressed }) => [
                styles.viewBtn,
                pressed && styles.viewBtnPressed,
              ]}
              onPress={openFullProfile}
            >
              <AppText style={styles.viewBtnText}>Discover More</AppText>
            </Pressable>
          ) : null}
        </ScrollView>
      )}

      <GreetingNoteSheet
        visible={greetingOpen}
        photoUri={frontUri}
        subtitle={`Say hello to ${person?.name || 'them'}`}
        loading={busy}
        onClose={() => {
          if (!busy) setGreetingOpen(false);
        }}
        onSend={sendGreeting}
      />

      <MatchCelebration
        visible={celebration.visible}
        personName={celebration.name}
        onKeepBrowsing={() => setCelebration({ visible: false, name: '' })}
        onOpenMatches={() => {
          setCelebration({ visible: false, name: '' });
          navigation.navigate('Matches');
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
    marginBottom: 12,
    padding: 4,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  segmentTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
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
  content: { paddingBottom: 28 },
  carouselWrap: {
    alignSelf: 'center',
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 20,
  },
  matchBanner: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 45, 85, 0.92)',
    alignItems: 'center',
  },
  matchBannerText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: BrandFont.ui,
  },
  upgradeWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: 40,
  },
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
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: INK,
    backgroundColor: '#FFFFFF',
  },
  greetingLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: ACCENT,
    marginBottom: 6,
    fontFamily: BrandFont.ui,
  },
  greetingBody: {
    fontSize: 16,
    lineHeight: 22,
    color: INK,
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
  topRow: {
    marginTop: 18,
    marginBottom: 14,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    backgroundColor: CANVAS,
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
