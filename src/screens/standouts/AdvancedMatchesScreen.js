import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import InkScaffold from '../../components/layout/InkScaffold';
import AppText from '../../components/AppText';
import SuccessMoment from '../../components/SuccessMoment';
import FloatingHearts from '../../components/FloatingHearts';
import ProfileBasicsCard from '../../components/dating/ProfileBasicsCard';
import StackedMatchCarousel from '../../components/dating/StackedMatchCarousel';
import AppLoader from '../../components/AppLoader';
import { EmptyStateCard } from '../../components/EmptyStateArt';
import {
  IconCake,
  IconChat,
  IconPeople,
  IconPin,
  IconVerified,
} from '../../components/icons/SvgIcon';
import { likeProfile, likeStatus, listDiscoverProfiles } from '../../services/accountService';
import LikesPaywall from '../../components/subscription/LikesPaywall';
import { loadDiscoverFilters } from '../../services/discoverFilters';
import { fetchMe } from '../../services/authService';
import { ACCENT, CANVAS, INK, INK_MUTED } from '../../theme/brand';
import { BrandFont } from '../../theme/fonts';

const matchPercentFromScore = (score) => {
  if (score == null || !Number.isFinite(Number(score))) return 72;
  return Math.min(97, Math.max(58, Math.round(55 + Number(score) * 0.35)));
};

const AdvancedMatchesScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { width: SCREEN_W } = useWindowDimensions();
  const PAGE_PAD = 16;
  const cardW = SCREEN_W - PAGE_PAD * 2;
  const cardH = Math.round(cardW * (5 / 4));

  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [index, setIndex] = useState(0);
  const [sending, setSending] = useState(false);
  const [, setLikesLeft] = useState(null);
  const [entitlement, setEntitlement] = useState(null);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [likedIds, setLikedIds] = useState(() => new Set());
  const [success, setSuccess] = useState({ visible: false, title: '', message: '' });
  const [floatHearts, setFloatHearts] = useState(false);
  const [me, setMe] = useState(null);
  const [displayMatch, setDisplayMatch] = useState(0);

  const lastLikeAt = useRef(0);
  const matchAnim = useRef(new Animated.Value(0)).current;

  const profile = profiles[index] || null;
  const nextProfile = profiles.length > 1 ? profiles[(index + 1) % profiles.length] : null;
  const frontUri = profile?.photos?.[0] || null;
  const backUri = nextProfile?.photos?.[0] || profile?.photos?.[1] || null;

  const matchPercent = useMemo(
    () => matchPercentFromScore(profile?.matchScore),
    [profile?.matchScore],
  );

  useEffect(() => {
    matchAnim.stopAnimation();
    matchAnim.setValue(0);
    setDisplayMatch(0);
    if (!profile) return undefined;
    const id = matchAnim.addListener(({ value }) => setDisplayMatch(Math.round(value)));
    Animated.timing(matchAnim, {
      toValue: matchPercent,
      duration: 900,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
    return () => matchAnim.removeListener(id);
  }, [matchAnim, matchPercent, profile]);

  const basicsTop = useMemo(() => {
    const list = Array.isArray(profile?.basics) ? profile.basics : [];
    const find = (icon) =>
      list.find((i) => i.icon === icon || (icon === 'location' && i.icon === 'city'));
    return {
      age: find('age')?.label || (profile?.age ? String(profile.age) : '—'),
      location: find('location')?.label || find('city')?.label || profile?.city || '—',
      gender: find('gender')?.label || profile?.gender || '—',
    };
  }, [profile]);

  const basicsRest = useMemo(() => {
    const list = Array.isArray(profile?.basics) ? profile.basics : [];
    const mapped = list
      .filter((i) => !['age', 'gender', 'location', 'city'].includes(i.icon))
      .map((i) => ({ ...i, icon: i.icon === 'city' ? 'location' : i.icon }));
    const extras = [
      profile?.height && !mapped.some((i) => i.icon === 'height')
        ? { icon: 'height', label: profile.height }
        : null,
      profile?.occupation && !mapped.some((i) => i.icon === 'job')
        ? { icon: 'job', label: profile.occupation }
        : null,
      profile?.education && !mapped.some((i) => i.icon === 'education')
        ? { icon: 'education', label: profile.education }
        : null,
      profile?.religion && !mapped.some((i) => i.icon === 'religion')
        ? { icon: 'religion', label: profile.religion }
        : null,
    ].filter(Boolean);
    return [...mapped, ...extras];
  }, [profile]);

  const refreshLikes = useCallback(async () => {
    try {
      const status = await likeStatus();
      setEntitlement(status || null);
      setLikesLeft(status?.remaining);
      if (status?.subscription?.eligible || status?.unlimitedLikes) {
        setPaywallOpen(false);
      }
    } catch {
      setEntitlement(null);
      setLikesLeft(null);
    }
  }, []);

  const loadMatches = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const meData = await fetchMe().catch(() => null);
      const filters = await loadDiscoverFilters(meData?.user?.id || meData?.user?._id);
      const rows = await listDiscoverProfiles(filters);
      const list = Array.isArray(rows) ? rows : [];
      // Prefer higher match scores for Advanced Matches ordering.
      list.sort((a, b) => Number(b?.matchScore || 0) - Number(a?.matchScore || 0));
      setProfiles(list);
      setIndex(0);
      setLikedIds(new Set());
      if (!list.length) {
        setLoadError('No advanced matches yet. Try widening your filters.');
      }
    } catch (error) {
      setProfiles([]);
      setLoadError(error?.response?.data?.message || 'Could not load advanced matches.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadMatches();
      refreshLikes();
      fetchMe()
        .then((data) => setMe(data))
        .catch(() => setMe(null));
    }, [loadMatches, refreshLikes]),
  );

  const needsEmailVerify = Boolean(me?.user && !me.user.emailVerified);
  const needsFaceVerify = Boolean(me?.user && !me.user.faceVerified);

  const openVerify = useCallback(() => {
    if (needsEmailVerify) {
      navigation.navigate('VerifyRequired', { email: me?.user?.email });
      return;
    }
    if (needsFaceVerify) navigation.navigate('FaceVerify');
  }, [me?.user?.email, navigation, needsEmailVerify, needsFaceVerify]);

  const goNext = useCallback(() => {
    if (profiles.length < 2) return;
    setIndex((i) => (i + 1) % profiles.length);
  }, [profiles.length]);

  const goPrev = useCallback(() => {
    if (profiles.length < 2) return;
    setIndex((i) => (i - 1 + profiles.length) % profiles.length);
  }, [profiles.length]);

  const openProfile = useCallback(() => {
    const id = profile?.userId || profile?.id;
    if (!id) return;
    navigation.navigate('ProfileDetail', { userId: id, preview: profile });
  }, [navigation, profile]);

  const profileKey = profile?.userId || profile?.id;
  const alreadyLiked = profileKey ? likedIds.has(String(profileKey)) : false;

  const sendLike = async () => {
    const userId = profile?.userId || profile?.id;
    if (!userId || sending || alreadyLiked) return;
    if (needsEmailVerify || needsFaceVerify) {
      openVerify();
      return;
    }
    const now = Date.now();
    if (now - lastLikeAt.current < 480) return;
    lastLikeAt.current = now;
    const premium = Boolean(entitlement?.subscription?.eligible || entitlement?.unlimitedLikes);
    if (!premium && typeof entitlement?.remaining === 'number' && entitlement.remaining <= 0) {
      setPaywallOpen(true);
      return;
    }
    setSending(true);
    try {
      const result = await likeProfile(userId, { kind: 'like', photoIndex: 0 });
      setFloatHearts(true);
      if (result?.entitlement) setEntitlement(result.entitlement);
      setLikesLeft(result?.entitlement?.remaining ?? null);
      setLikedIds((prev) => new Set(prev).add(String(userId)));
      if (result?.matched) {
        setSuccess({
          visible: true,
          title: 'It’s a match!',
          message: 'You can chat now in Matches.',
        });
      }
    } catch (error) {
      const code = error?.response?.data?.data?.code;
      if (code === 'FACE_REQUIRED' || code === 'EMAIL_UNVERIFIED') {
        openVerify();
        return;
      }
      if (code === 'LIKES_EXHAUSTED' || code === 'SUBSCRIPTION_REQUIRED') {
        setPaywallOpen(true);
        return;
      }
      setLoadError(error?.response?.data?.message || 'Like not sent. Try again.');
    } finally {
      setSending(false);
    }
  };

  const openChat = () => {
    if (profile?.canChat && profile?.conversationId) {
      navigation.navigate('Matches', {
        screen: 'Chat',
        params: { conversationId: profile.conversationId },
      });
      return;
    }
    openProfile();
  };

  const dotCount = Math.min(profiles.length, 8);
  const activeDot = profiles.length ? index % dotCount : 0;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <InkScaffold title="Advanced Matches" onBack={() => navigation.goBack()}>
        {loading ? (
          <View style={[styles.pad, styles.loaderWrap]}>
            <AppLoader size="large" />
          </View>
        ) : !profile ? (
          <ScrollView
            contentContainerStyle={styles.emptyWrap}
            showsVerticalScrollIndicator={false}
          >
            <EmptyStateCard
              plain
              kind="likes"
              title="No advanced matches"
              message={loadError || 'Try widening your filters to see more people.'}
            />
            <Pressable style={styles.retryBtn} onPress={loadMatches}>
              <AppText style={styles.retryText}>Refresh</AppText>
            </Pressable>
          </ScrollView>
        ) : (
          <View style={styles.flex}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={[
                styles.content,
                { paddingBottom: Math.max(insets.bottom, 12) + 96 },
              ]}
            >
              <View style={styles.identityBlock}>
                <View style={styles.nameRow}>
                  <AppText style={styles.name}>{profile?.name || 'Member'}</AppText>
                  {profile?.faceVerified ? <IconVerified color={ACCENT} size={20} /> : null}
                </View>
                <AppText style={styles.meta}>
                  {profile?.active || 'Active recently'}
                  {profile?.distanceKm != null ? ` · ${profile.distanceKm} km` : ''}
                </AppText>
                <View style={styles.matchRow}>
                  <AppText style={styles.matchPct}>{displayMatch}%</AppText>
                  <AppText style={styles.matchLabel}>matches your profile</AppText>
                </View>
              </View>

              <StackedMatchCarousel
                frontUri={frontUri}
                backUri={backUri}
                width={cardW}
                height={cardH}
                canLike={!alreadyLiked}
                liked={alreadyLiked}
                liking={sending}
                onLike={sendLike}
                onPress={openProfile}
                onSwipeNext={goNext}
                onSwipePrev={goPrev}
              />

              {profiles.length > 1 ? (
                <View style={styles.dots}>
                  {Array.from({ length: dotCount }).map((_, i) => (
                    <View
                      key={`dot-${i}`}
                      style={[styles.dot, i === activeDot && styles.dotActive]}
                    />
                  ))}
                </View>
              ) : null}

              <View style={styles.topRow}>
                <View style={styles.topCol}>
                  <IconCake color={INK_MUTED} size={18} />
                  <AppText style={styles.topValue} numberOfLines={1}>
                    {basicsTop.age}
                  </AppText>
                </View>
                <View style={styles.topDivider} />
                <View style={styles.topCol}>
                  <IconPin color={INK_MUTED} size={18} />
                  <AppText style={styles.topValue} numberOfLines={1}>
                    {basicsTop.location}
                  </AppText>
                </View>
                <View style={styles.topDivider} />
                <View style={styles.topCol}>
                  <IconPeople color={INK_MUTED} size={18} />
                  <AppText style={styles.topValue} numberOfLines={1}>
                    {basicsTop.gender}
                  </AppText>
                </View>
              </View>

              {basicsRest.length ? <ProfileBasicsCard items={basicsRest} /> : null}

              {(profile?.interests?.length ||
                profile?.languages?.length ||
                profile?.prompts?.length) ? (
                <View style={styles.infoCard}>
                  {profile?.interests?.length ? (
                    <View style={styles.storySection}>
                      <AppText style={styles.storyLabel}>Interests</AppText>
                      <View style={styles.chipWrap}>
                        {profile.interests.map((item) => (
                          <View key={item} style={styles.chip}>
                            <AppText style={styles.chipText}>{item}</AppText>
                          </View>
                        ))}
                      </View>
                    </View>
                  ) : null}
                  {profile?.languages?.length ? (
                    <View style={styles.storySection}>
                      <AppText style={styles.storyLabel}>Languages</AppText>
                      <AppText style={styles.storyBody}>
                        {profile.languages.join(', ')}
                      </AppText>
                    </View>
                  ) : null}
                  {!profile?.interests?.length && profile?.prompts?.[0]?.answer ? (
                    <View style={styles.storySection}>
                      <AppText style={styles.storyLabel}>About</AppText>
                      <AppText style={styles.storyBody}>
                        {profile.prompts[0].answer}
                      </AppText>
                    </View>
                  ) : null}
                </View>
              ) : null}

              <Pressable onPress={openProfile} style={styles.viewFull}>
                <AppText style={styles.viewFullText}>View full profile</AppText>
              </Pressable>
            </ScrollView>

            <Pressable
              onPress={openChat}
              style={[styles.chatFab, { bottom: Math.max(insets.bottom, 10) + 12 }]}
              accessibilityLabel="Open chat or profile"
            >
              <IconChat color="#FFFFFF" size={24} filled />
            </Pressable>
          </View>
        )}
      </InkScaffold>

      <FloatingHearts active={floatHearts} onDone={() => setFloatHearts(false)} />

      <LikesPaywall
        visible={paywallOpen}
        onClose={() => setPaywallOpen(false)}
        navigation={navigation}
        entitlement={entitlement}
        onViewPlans={() => {
          const parent = navigation.getParent();
          if (parent) parent.navigate('Elite');
          else navigation.navigate('Subscription');
        }}
      />

      <SuccessMoment
        visible={success.visible}
        title={success.title}
        message={success.message}
        onDone={() => {
          setSuccess({ visible: false, title: '', message: '' });
          navigation.getParent()?.navigate('Matches');
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  flex: { flex: 1 },
  pad: { paddingHorizontal: 16, paddingTop: 8 },
  loaderWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
  content: { paddingHorizontal: 16, paddingTop: 4 },
  identityBlock: { marginBottom: 10, paddingTop: 2 },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  name: {
    fontSize: 30,
    fontWeight: '600',
    color: INK,
    letterSpacing: -0.4,
    fontFamily: BrandFont.uiBold,
    lineHeight: 36,
  },
  meta: {
    marginTop: 6,
    color: INK_MUTED,
    fontSize: 14,
    fontFamily: BrandFont.uiRegular,
  },
  matchRow: {
    marginTop: 8,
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
    fontFamily: BrandFont.uiRegular,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
    marginBottom: 14,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(30,33,45,0.18)',
  },
  dotActive: {
    width: 18,
    backgroundColor: ACCENT,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    paddingVertical: 14,
    paddingHorizontal: 8,
    marginBottom: 16,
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
    fontSize: 14,
    fontWeight: '600',
    color: INK,
    fontFamily: BrandFont.ui,
    textAlign: 'center',
  },
  infoCard: {
    marginBottom: 16,
    padding: 18,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    gap: 14,
  },
  storySection: { gap: 8 },
  storyLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: INK_MUTED,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    fontFamily: BrandFont.ui,
  },
  storyBody: {
    fontSize: 16,
    lineHeight: 24,
    color: INK,
    fontFamily: BrandFont.uiRegular,
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(0,171,187,0.12)',
  },
  chipText: {
    color: ACCENT,
    fontWeight: '700',
    fontSize: 13,
    fontFamily: BrandFont.ui,
  },
  viewFull: {
    alignSelf: 'center',
    paddingVertical: 10,
    marginBottom: 8,
  },
  viewFullText: {
    color: ACCENT,
    fontWeight: '700',
    fontSize: 14,
    fontFamily: BrandFont.ui,
  },
  chatFab: {
    position: 'absolute',
    right: 18,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#B7B7B7',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    zIndex: 20,
  },
  emptyWrap: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
    alignItems: 'center',
  },
  retryBtn: {
    marginTop: 18,
    paddingHorizontal: 22,
    height: 44,
    borderRadius: 12,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryText: { color: CANVAS, fontWeight: '700', fontFamily: BrandFont.ui },
});

export default AdvancedMatchesScreen;
