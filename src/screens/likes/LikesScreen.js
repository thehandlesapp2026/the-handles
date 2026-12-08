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
import MatchConfirmModal from '../../components/dating/MatchConfirmModal';
import StackedMatchCarousel from '../../components/dating/StackedMatchCarousel';
import ProfileBasicsCard from '../../components/dating/ProfileBasicsCard';
import { EmptyStateCard } from '../../components/EmptyStateArt';
import {
  IconCake,
  IconPeople,
  IconPin,
  IconVerified,
} from '../../components/icons/SvgIcon';
import {
  activateBoost,
  likeProfile,
  listReceivedLikes,
} from '../../services/accountService';
import { BrandFont } from '../../theme/fonts';
import { ACCENT, CANVAS, INK, INK_MUTED } from '../../theme/brand';

const { width: SCREEN_W } = Dimensions.get('window');
const PAGE_PAD = 24;
const PHOTO_W = SCREEN_W - PAGE_PAD * 2;
const PHOTO_H = Math.round(PHOTO_W * (5 / 4));

const DUMMY_LIKES = [
  {
    id: 'dummy-1',
    userId: 'dummy-1',
    name: 'Priya',
    age: 23,
    city: 'Chennai',
    gender: 'Woman',
    height: `5'4"`,
    occupation: 'Designer',
    education: 'NIFT',
    intention: 'Long-term relationship',
    religion: 'Hindu',
    bio: 'Coffee, Tamil cinema, and long walks by the beach.',
    prompt: 'Best travel story',
    prompts: [
      { question: 'A little more about me', answer: 'Best travel story' },
    ],
    interests: ['Travel', 'Design', 'Tamil movies'],
    languages: ['Tamil', 'English'],
    faceVerified: true,
    matchPercent: 90,
    active: 'Active recently',
    photos: [
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=800&q=80',
      'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=800&q=80',
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=800&q=80',
    ],
    isDummy: true,
  },
  {
    id: 'dummy-2',
    userId: 'dummy-2',
    name: 'Ananya',
    age: 26,
    city: 'Bengaluru',
    gender: 'Woman',
    height: `5'6"`,
    occupation: 'Product manager',
    education: 'IIT Madras',
    intention: 'Life partner',
    religion: 'Spiritual',
    bio: 'Weekend hikes, indie playlists, and trying every dosa joint in town.',
    prompt: 'Together, we could find every dosa joint in town.',
    prompts: [
      {
        question: 'A little more about me',
        answer: 'Together, we could find every dosa joint in town.',
      },
    ],
    interests: ['Hiking', 'Startups', 'Cooking'],
    languages: ['Kannada', 'English', 'Hindi'],
    faceVerified: true,
    matchPercent: 84,
    active: 'Active today',
    photos: [
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=800&q=80',
      'https://images.unsplash.com/photo-1488426862026-3ee34a7dece8?w=800&q=80',
    ],
    isDummy: true,
  },
  {
    id: 'dummy-3',
    userId: 'dummy-3',
    name: 'Meera',
    age: 24,
    city: 'Hyderabad',
    gender: 'Woman',
    height: `5'5"`,
    occupation: 'Architect',
    education: 'SPA Delhi',
    intention: 'Figuring it out',
    religion: 'Hindu',
    bio: 'Sketchbooks, chai, and Telugu poetry on rainy evenings.',
    prompt: 'I go crazy for rainy evenings and old bookstores.',
    prompts: [
      {
        question: 'A little more about me',
        answer: 'I go crazy for rainy evenings and old bookstores.',
      },
    ],
    interests: ['Art', 'Architecture', 'Poetry'],
    languages: ['Telugu', 'English', 'Hindi'],
    faceVerified: false,
    matchPercent: 78,
    active: 'Active recently',
    photos: [
      'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=800&q=80',
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=800&q=80',
    ],
    isDummy: true,
  },
];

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
  bio: like.bio || like.comment,
  prompt: like.prompt || like.likedPrompt,
  prompts: like.prompts,
  interests: like.interests,
  languages: like.languages,
  faceVerified: like.faceVerified,
  matchPercent: like.matchPercent || like.matchScore || 72,
  active: like.active || 'Active recently',
  photos: Array.isArray(like.photos) && like.photos.length
    ? like.photos
    : like.photo
      ? [like.photo]
      : [],
  isDummy: Boolean(like.isDummy),
});

const firstPhoto = (person) => {
  const list = Array.isArray(person?.photos) ? person.photos.filter(Boolean) : [];
  return list[0] || null;
};

const LikesScreen = ({ navigation }) => {
  const [likes, setLikes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [boostNote, setBoostNote] = useState('');
  const [personIndex, setPersonIndex] = useState(0);
  const [matchOpen, setMatchOpen] = useState(false);
  const [matchedName, setMatchedName] = useState('');
  const [needsUpgrade, setNeedsUpgrade] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setErrorText('');
    setNeedsUpgrade(false);
    try {
      const rows = await listReceivedLikes();
      const mapped = (Array.isArray(rows) ? rows : []).map(mapLikeToProfile);
      setLikes(mapped.length ? mapped : DUMMY_LIKES);
      setPersonIndex(0);
    } catch (error) {
      const code = error?.response?.data?.data?.code;
      const status = error?.response?.status;
      if (status === 402 || code === 'SUBSCRIPTION_REQUIRED') {
        setNeedsUpgrade(true);
        setLikes([]);
        setPersonIndex(0);
        setErrorText('');
        return;
      }
      const message = error?.response?.data?.message || 'Could not load likes.';
      if (!/email/i.test(String(message))) setErrorText(message);
      else setErrorText('');
      setLikes(DUMMY_LIKES);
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
    navigation.navigate('Discover', {
      screen: 'ProfileDetail',
      params: {
        userId: person.isDummy ? undefined : person.userId,
        preview: { ...person },
        fromLikes: true,
      },
    });
  };

  const onMatch = async () => {
    if (!person?.userId || busy || person.isDummy) return;
    setBusy(true);
    setErrorText('');
    try {
      const result = await likeProfile(person.userId);
      const name = person.name;
      setLikes((prev) => {
        const next = prev.filter((item) => item.id !== person.id);
        setPersonIndex((i) => Math.min(i, Math.max(0, next.length - 1)));
        return next.length ? next : DUMMY_LIKES;
      });
      if (result?.matched) {
        setMatchedName(name);
        setMatchOpen(true);
      }
    } catch (error) {
      const code = error?.response?.data?.data?.code;
      if (code === 'LIKES_EXHAUSTED') {
        navigation.navigate('Profile', { screen: 'Subscription' });
        return;
      }
      if (code === 'EMAIL_UNVERIFIED') {
        navigation.navigate('Discover', { screen: 'VerifyRequired', params: {} });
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

  return (
    <InkScaffold
      title="Likes You"
      right={
        <Pressable
          onPress={async () => {
            try {
              await activateBoost();
              setErrorText('');
              setBoostNote('Boost is on for 1 hour.');
            } catch (error) {
              const code = error?.response?.data?.data?.code;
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
          <AppText variant="caption" color={INK}>
            Boost
          </AppText>
        </Pressable>
      }
    >
      {loading ? (
        <AppLoader size="large" fullScreen />
      ) : needsUpgrade ? (
        <View style={styles.upgradeWrap}>
          <EmptyStateCard
            plain
            kind="likes"
            title="See who likes you"
            message="Upgrade to unlock Likes You and match with people already interested."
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
      ) : !person ? (
        <EmptyStateCard
          plain
          kind="likes"
          title="No likes yet"
          message="People who liked you will appear here."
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
            </View>
            <AppText style={styles.meta}>{person.active || 'Active recently'}</AppText>
            {matchPct != null ? (
              <View style={styles.matchRow}>
                <AppText style={styles.matchPct}>{matchPct}%</AppText>
                <AppText style={styles.matchLabel}>matches your profile</AppText>
              </View>
            ) : null}
          </View>

          <StackedMatchCarousel
            frontUri={frontUri}
            backUri={backUri}
            width={PHOTO_W}
            height={PHOTO_H}
            showHeart={!person.isDummy}
            canLike={!person.isDummy}
            liking={busy}
            onLike={onMatch}
            onSwipeNext={goNextPerson}
            onSwipePrev={goPrevPerson}
          />

          {likes.length > 1 ? (
            <View style={styles.personDots}>
              {likes.map((item, i) => (
                <View
                  key={item.id}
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

          {boostNote ? <AppText style={styles.boostNote}>{boostNote}</AppText> : null}
          {errorText ? <AppText style={styles.error}>{errorText}</AppText> : null}

          <Pressable
            style={({ pressed }) => [
              styles.viewBtn,
              pressed && styles.viewBtnPressed,
            ]}
            onPress={openFullProfile}
          >
            <AppText style={styles.viewBtnText}>Discover More</AppText>
          </Pressable>
        </ScrollView>
      )}

      <MatchConfirmModal
        visible={matchOpen}
        personName={matchedName}
        content={null}
        onCancel={() => {
          setMatchOpen(false);
          setMatchedName('');
        }}
        onMatch={() => {
          setMatchOpen(false);
          setMatchedName('');
          navigation.navigate('Matches');
        }}
      />
    </InkScaffold>
  );
};

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: CANVAS },
  content: { paddingBottom: 28 },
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
  boostNote: { color: ACCENT, marginTop: 14, fontWeight: '600', textAlign: 'center' },
  error: { color: '#C0392B', marginTop: 12, textAlign: 'center' },
});

export default LikesScreen;
