import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  Modal,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import AppText from '../../components/AppText';
import SuccessMoment from '../../components/SuccessMoment';
import FloatingHearts from '../../components/FloatingHearts';
import HandlesLockup from '../../components/onboarding/HandlesLockup';
import {
  IconChat,
  IconEnterProfile,
  IconHeart,
  IconQuestion,
} from '../../components/icons/SvgIcon';
import {
  DISCOVER_CROSS,
  DISCOVER_FILTER,
  DISCOVER_PIN,
  DISCOVER_UNDO,
} from '../../assets/figma/svgs';
import { likeProfile, likeStatus, listDiscoverProfiles } from '../../services/accountService';
import { loadDiscoverFilters } from '../../services/discoverFilters';
import { fetchMe } from '../../services/authService';
import { ACCENT, INK } from '../../theme/brand';

const HEART_RED = '#FF2D55';
const INFO_H = 56;
const SEG_H = 13;
const HINT_H = 28;
/** Info bar sits under the photo and overlaps it slightly (Figma). */
const INFO_OVERLAP = 14;

const DiscoverScreen = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { width: SCREEN_W } = useWindowDimensions();
  const fromSplash = Boolean(route?.params?.fromSplash);
  // Fill the tab scene (do NOT subtract tabH — navigator already insets above tabs).
  const cardW = SCREEN_W - 16;
  const [stageH, setStageH] = useState(0);
  // Photo height leaves room for info bar + hint below the card.
  const cardH = Math.max(
    360,
    stageH > 0
      ? stageH - SEG_H - (INFO_H - INFO_OVERLAP) - HINT_H - 4
      : SCREEN_W * 1.2,
  );
  const [profiles, setProfiles] = useState([]);
  const [filters, setFilters] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [index, setIndex] = useState(0);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [sending, setSending] = useState(false);
  const [, setLikesLeft] = useState(null);
  const [likedFlash, setLikedFlash] = useState(false);
  const [success, setSuccess] = useState({ visible: false, title: '', message: '' });
  const [burst, setBurst] = useState(null); // 'like' | 'reject' | null
  const [canUndo, setCanUndo] = useState(false);
  const [me, setMe] = useState(null);
  const [verifyPrompt, setVerifyPrompt] = useState(false);

  const historyRef = useRef([]);
  const burstScale = useRef(new Animated.Value(0.2)).current;
  const burstOpacity = useRef(new Animated.Value(0)).current;
  const cardOpacity = useRef(new Animated.Value(1)).current;
  const scrollHint = useRef(new Animated.Value(0)).current;
  const headerAnim = useRef(new Animated.Value(fromSplash ? 0 : 1)).current;
  const bodyAnim = useRef(new Animated.Value(fromSplash ? 0 : 1)).current;
  const lastTap = useRef(0);
  const lastLikeAt = useRef(0);


  useEffect(() => {
    if (!fromSplash) return undefined;
    Animated.stagger(160, [
      Animated.timing(headerAnim, {
        toValue: 1,
        duration: 900,
        easing: Easing.bezier(0.22, 0.61, 0.16, 1),
        useNativeDriver: true,
      }),
      Animated.timing(bodyAnim, {
        toValue: 1,
        duration: 780,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
    return undefined;
  }, [bodyAnim, fromSplash, headerAnim]);

  const profile = profiles[index] || null;
  const photos = profile?.photos?.length ? profile.photos : [null];
  const activePhoto = photos[Math.min(photoIndex, photos.length - 1)];
  const segments = useMemo(
    () => Array.from({ length: Math.max(photos.length, 1) }, (_, i) => i),
    [photos.length],
  );

  const refreshLikes = useCallback(async () => {
    try {
      setLikesLeft((await likeStatus())?.remaining);
    } catch {
      setLikesLeft(null);
    }
  }, []);

  const loadDiscover = useCallback(async (nextFilters) => {
    setLoading(true);
    setLoadError('');
    try {
      const active = nextFilters || (await loadDiscoverFilters());
      setFilters(active);
      const rows = await listDiscoverProfiles(active);
      setProfiles(Array.isArray(rows) ? rows : []);
      setIndex(0);
      setPhotoIndex(0);
      historyRef.current = [];
      setCanUndo(false);
      if (!rows?.length) {
        setLoadError('No people match your gender, age, and location filters.');
      }
    } catch (error) {
      setProfiles([]);
      setLoadError(error?.response?.data?.message || 'Could not load profiles.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDiscover();
      refreshLikes();
      fetchMe()
        .then((data) => setMe(data))
        .catch(() => setMe(null));
    }, [loadDiscover, refreshLikes]),
  );

  const needsEmailVerify = Boolean(me?.user && !me.user.emailVerified);
  const needsFaceVerify = Boolean(me?.user && !me.user.faceVerified);
  const isUnverified = needsEmailVerify || needsFaceVerify;

  const goVerifyEmail = useCallback(() => {
    setVerifyPrompt(false);
    navigation.getParent()?.navigate('Auth', {
      screen: 'SignupWizard',
      params: { verifyOnly: true, draft: { email: me?.user?.email } },
    });
  }, [me?.user?.email, navigation]);

  const goVerifyFace = useCallback(() => {
    setVerifyPrompt(false);
    navigation.navigate('FaceVerify');
  }, [navigation]);

  const goVerify = useCallback(() => {
    if (needsEmailVerify) {
      goVerifyEmail();
      return;
    }
    goVerifyFace();
  }, [goVerifyEmail, goVerifyFace, needsEmailVerify]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scrollHint, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(scrollHint, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [scrollHint]);

  const removeCurrent = useCallback(() => {
    const current = profiles[index];
    if (current) {
      historyRef.current.push({ profile: current, photoIndex });
      setCanUndo(true);
    }
    setProfiles((rows) => {
      const next = rows.filter((_, i) => i !== index);
      setIndex((idx) => (idx >= next.length ? Math.max(0, next.length - 1) : idx));
      setPhotoIndex(0);
      return next;
    });
  }, [index, photoIndex, profiles]);

  const undoLast = useCallback(() => {
    const last = historyRef.current.pop();
    if (!last?.profile) {
      setCanUndo(historyRef.current.length > 0);
      return;
    }
    const id = last.profile.userId || last.profile.id;
    setProfiles((rows) => {
      const exists = rows.some((p) => (p.userId || p.id) === id);
      if (exists) return rows;
      const next = [...rows];
      next.splice(index, 0, last.profile);
      return next;
    });
    setPhotoIndex(last.photoIndex ?? 0);
    setCanUndo(historyRef.current.length > 0);
  }, [index]);

  const playBurst = (type) =>
    new Promise((resolve) => {
      setBurst(type);
      if (type === 'like') {
        // Floating hearts run via FloatingHearts; hold long enough for rise.
        setTimeout(() => {
          setBurst(null);
          resolve();
        }, 1100);
        return;
      }
      burstScale.setValue(0.2);
      burstOpacity.setValue(0);
      Animated.sequence([
        Animated.parallel([
          Animated.spring(burstScale, {
            toValue: 1.2,
            friction: 4,
            tension: 130,
            useNativeDriver: true,
          }),
          Animated.timing(burstOpacity, {
            toValue: 1,
            duration: 140,
            useNativeDriver: true,
          }),
        ]),
        Animated.timing(burstScale, { toValue: 1, duration: 90, useNativeDriver: true }),
        Animated.delay(220),
        Animated.parallel([
          Animated.timing(burstOpacity, { toValue: 0, duration: 200, useNativeDriver: true }),
          Animated.timing(burstScale, { toValue: 1.45, duration: 200, useNativeDriver: true }),
        ]),
      ]).start(() => {
        setBurst(null);
        resolve();
      });
    });

  const animateAway = () =>
    new Promise((resolve) => {
      Animated.timing(cardOpacity, {
        toValue: 0,
        duration: 180,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }).start(() => {
        cardOpacity.setValue(1);
        resolve();
      });
    });

  const sendLike = async () => {
    const userId = profile?.userId || profile?.id;
    if (!userId || sending) return;
    if (needsEmailVerify || needsFaceVerify) {
      setVerifyPrompt(true);
      return;
    }
    const now = Date.now();
    if (now - lastLikeAt.current < 480) return;
    lastLikeAt.current = now;
    setSending(true);
    setLikedFlash(true);
    try {
      await playBurst('like');
      const result = await likeProfile(userId);
      setLikesLeft(result?.entitlement?.remaining ?? null);
      if (result?.matched) {
        setSuccess({
          visible: true,
          title: 'It’s a match!',
          message: 'You can chat now in Matches.',
        });
      }
      await animateAway();
      removeCurrent();
    } catch (error) {
      const code = error?.response?.data?.data?.code;
      if (code === 'FACE_REQUIRED' || code === 'EMAIL_UNVERIFIED') {
        setVerifyPrompt(true);
        return;
      }
      if (code === 'LIKES_EXHAUSTED') {
        navigation.navigate('Subscription');
        return;
      }
      setLoadError(error?.response?.data?.message || 'Like not sent. Try again.');
    } finally {
      setLikedFlash(false);
      setSending(false);
    }
  };

  const reject = async () => {
    if (!profile || sending) return;
    setSending(true);
    try {
      await playBurst('reject');
      await animateAway();
      removeCurrent();
    } finally {
      setSending(false);
    }
  };

  const openProfile = (extraParams = {}) => {
    const id = profile?.userId || profile?.id;
    if (!id) return;
    navigation.navigate('ProfileDetail', { userId: id, preview: profile, ...extraParams });
  };

  const onGreeting = () => {
    const id = profile?.userId || profile?.id;
    if (!id) return;
    openProfile({ openGreeting: true });
  };

  const onCardPress = (event) => {
    const x = event?.nativeEvent?.locationX ?? cardW / 2;
    const count = Math.max(photos.length, 1);
    if (x < cardW * 0.4) {
      setPhotoIndex((value) => (value - 1 + count) % count);
      return;
    }
    if (x > cardW * 0.6) {
      setPhotoIndex((value) => (value + 1) % count);
      return;
    }
    const now = Date.now();
    if (now - lastTap.current < 280) {
      lastTap.current = 0;
      sendLike();
      return;
    }
    lastTap.current = now;
    setPhotoIndex((value) => (value + 1) % count);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + 4 }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <Animated.View
        style={[
          styles.header,
          {
            opacity: headerAnim,
            transform: [
              {
                translateY: headerAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-10, 0],
                }),
              },
            ],
          },
        ]}
      >
        <HandlesLockup size="header" />
        <View style={styles.headerCenter} pointerEvents="box-none">
          <AppText style={styles.headerTitle}>Discover</AppText>
          <AppText style={styles.headerCity}>
            {profile?.city || filters?.city || 'Nearby'}
          </AppText>
        </View>
        <View style={styles.headerRight}>
          {isUnverified ? (
            <Pressable
              style={[styles.verifyIconBtn, verifyPrompt && styles.verifyIconBtnActive]}
              onPress={() => setVerifyPrompt(true)}
              accessibilityLabel="Why am I unverified"
              hitSlop={8}
            >
              <IconQuestion color={ACCENT} size={22} />
            </Pressable>
          ) : null}
          {canUndo ? (
            <Pressable
              style={styles.undoBtn}
              onPress={undoLast}
              accessibilityLabel="Undo last pass"
            >
              <SvgXml xml={DISCOVER_UNDO} width={26} height={26} />
            </Pressable>
          ) : null}
          <Pressable
            style={styles.filterBtn}
            onPress={() =>
              navigation.navigate('Filters', {
                onApply: (next) => loadDiscover(next),
              })
            }
          >
            <SvgXml xml={DISCOVER_FILTER} width={22} height={22} />
          </Pressable>
        </View>
      </Animated.View>

      <Animated.View
        style={{
          flex: 1,
          opacity: bodyAnim,
          transform: [
            {
              translateY: bodyAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [18, 0],
              }),
            },
          ],
        }}
      >
      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator color={ACCENT} size="large" />
          <AppText style={styles.stateCopy}>Loading people for your filters…</AppText>
        </View>
      ) : !profile ? (
        <View style={styles.centerState}>
          <AppText style={styles.emptyTitle}>No profiles to show</AppText>
          <AppText style={styles.stateCopy}>{loadError}</AppText>
          <Pressable style={styles.retryBtn} onPress={() => loadDiscover()}>
            <AppText style={styles.retryText}>Refresh</AppText>
          </Pressable>
        </View>
      ) : (
        <View
          style={styles.cardWrap}
          onLayout={(e) => {
            const next = Math.round(e.nativeEvent.layout.height);
            if (next > 0 && next !== stageH) setStageH(next);
          }}
        >
          <View style={[styles.segments, { width: cardW }]}>
            {segments.map((item) => (
              <View
                key={`seg-${item}`}
                style={[styles.segment, item === photoIndex && styles.segmentActive]}
              />
            ))}
          </View>

          <Animated.View style={{ opacity: cardOpacity, width: cardW }}>
            <Pressable
              style={[styles.card, { width: cardW, height: cardH }]}
              onPress={onCardPress}
            >
              {activePhoto ? (
                <Image source={{ uri: activePhoto }} style={styles.photo} resizeMode="cover" />
              ) : (
                <View style={[styles.photo, styles.photoEmpty]}>
                  <AppText style={styles.photoEmptyText}>No photo yet</AppText>
                </View>
              )}
              <View style={styles.cardShade} />

              <FloatingHearts active={burst === 'like'} />

              {burst === 'reject' ? (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.burst,
                    { opacity: burstOpacity, transform: [{ scale: burstScale }] },
                  ]}
                >
                  <View style={styles.rejectBurst}>
                    <AppText style={styles.rejectX}>✕</AppText>
                  </View>
                </Animated.View>
              ) : null}

              {/* Actions sit on the photo; teal info bar is below the picture (Figma) */}
              <View style={styles.actions}>
                <Pressable style={styles.sideAction} onPress={reject} disabled={sending}>
                  <SvgXml xml={DISCOVER_CROSS} width={56} height={56} />
                </Pressable>
                <Pressable
                  onPress={sendLike}
                  disabled={sending}
                  style={({ pressed }) => [
                    styles.likeFab,
                    likedFlash && styles.likeFabLiked,
                    { opacity: pressed || sending ? 0.85 : 1 },
                  ]}
                >
                  <IconHeart
                    color={likedFlash ? HEART_RED : '#FFFFFF'}
                    size={32}
                    filled
                  />
                </Pressable>
                <Pressable
                  style={styles.sideAction}
                  onPress={onGreeting}
                  disabled={sending}
                  accessibilityLabel="Say hi"
                >
                  <View style={styles.greetFab}>
                    <IconChat color="#1C1C1C" size={22} />
                  </View>
                </Pressable>
                <Pressable style={styles.sideAction} onPress={() => openProfile()}>
                  <Animated.View
                    style={[
                      styles.enterFab,
                      {
                        transform: [
                          {
                            translateX: scrollHint.interpolate({
                              inputRange: [0, 1],
                              outputRange: [0, 8],
                            }),
                          },
                        ],
                      },
                    ]}
                  >
                    <IconEnterProfile color="#1C1C1C" size={24} />
                  </Animated.View>
                </Pressable>
              </View>
            </Pressable>

            <View style={[styles.infoBar, { width: cardW }]}>
              <View style={styles.distance}>
                <SvgXml xml={DISCOVER_PIN} width={10} height={12} />
                <AppText style={styles.distanceText}>
                  {profile?.distanceKm ?? profile?.distance ?? '—'} km
                </AppText>
              </View>
              <View style={styles.nameCol}>
                <AppText style={styles.name} numberOfLines={1}>
                  {profile?.name || 'Member'}
                  {profile?.age ? `, ${profile.age}` : ''}
                </AppText>
              </View>
              <View style={styles.metaDivider} />
              <View style={styles.metaCol}>
                <AppText style={styles.pronouns} numberOfLines={1}>
                  {profile?.gender || 'Member'}
                </AppText>
                <AppText style={styles.job} numberOfLines={1}>
                  {profile?.occupation || 'Open to connect'}
                </AppText>
              </View>
            </View>
          </Animated.View>

          <Pressable onPress={() => openProfile()} style={styles.detailHint}>
            <Animated.View
              style={{
                transform: [
                  {
                    translateY: scrollHint.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-3, 4],
                    }),
                  },
                ],
              }}
            >
              <AppText style={styles.hintArrow}>↕</AppText>
            </Animated.View>
            <AppText style={styles.hint}>Swipe or click for details</AppText>
          </Pressable>
        </View>
      )}

      <SuccessMoment
        visible={success.visible}
        title={success.title}
        message={success.message}
        onDone={() => {
          setSuccess({ visible: false, title: '', message: '' });
          navigation.getParent()?.navigate('Matches');
        }}
      />
      </Animated.View>

      <Modal
        visible={verifyPrompt && isUnverified}
        transparent
        animationType="fade"
        onRequestClose={() => setVerifyPrompt(false)}
      >
        <Pressable style={styles.verifyModalBackdrop} onPress={() => setVerifyPrompt(false)}>
          <View style={styles.verifyModalCard}>
            <View style={styles.verifyModalIcon}>
              <IconQuestion color={ACCENT} size={28} />
            </View>
            <AppText align="center" style={styles.verifyModalTitle}>
              You’re unverified
            </AppText>
            <AppText align="center" style={styles.verifyModalBody}>
              {needsEmailVerify
                ? 'Verify your email to like profiles and unlock Matches.'
                : 'Complete face verification so others know you’re real. Likes stay locked until you finish.'}
            </AppText>
            <Pressable style={styles.verifyModalCta} onPress={goVerify}>
              <AppText style={styles.verifyModalCtaText}>
                {needsEmailVerify ? 'Verify email' : 'Verify face'}
              </AppText>
            </Pressable>
            <Pressable style={styles.verifyModalDismiss} onPress={() => setVerifyPrompt(false)}>
              <AppText style={styles.verifyModalDismissText}>Not now</AppText>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    marginBottom: 4,
  },
  headerCenter: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { color: INK, fontSize: 20, fontWeight: '500' },
  headerCity: { color: '#9B9B9B', fontSize: 12, fontWeight: '300', marginTop: 1 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: 'auto' },
  undoBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.92,
  },
  verifyIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,171,187,0.1)',
    marginRight: 4,
  },
  verifyIconBtnActive: {
    backgroundColor: 'rgba(0,171,187,0.22)',
    borderWidth: 1.5,
    borderColor: ACCENT,
  },
  verifyModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(28,28,28,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  verifyModalCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 18,
    alignItems: 'center',
  },
  verifyModalIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(0,171,187,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  verifyModalTitle: {
    color: INK,
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  verifyModalBody: {
    color: '#5F5F5F',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 18,
  },
  verifyModalCta: {
    alignSelf: 'stretch',
    height: 48,
    borderRadius: 24,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyModalCtaText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  verifyModalDismiss: { marginTop: 12, paddingVertical: 8 },
  verifyModalDismissText: { color: '#8A8A8A', fontSize: 14, fontWeight: '500' },
  filterBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 0.8,
    borderColor: '#E8E6EA',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 36,
  },
  emptyTitle: { color: INK, fontSize: 20, fontWeight: '700', marginBottom: 8, textAlign: 'center' },
  stateCopy: {
    marginTop: 12,
    color: '#8A8A8A',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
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
  retryText: { color: '#FFFFFF', fontWeight: '700' },
  segments: { flexDirection: 'row', gap: 6, marginBottom: 6, height: 5 },
  segment: { flex: 1, height: 5, borderRadius: 10, backgroundColor: 'rgba(84,84,84,0.18)' },
  segmentActive: { backgroundColor: '#545454' },
  cardWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: 0,
    paddingBottom: 2,
  },
  card: {
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#D9D9D9',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    elevation: 4,
  },
  photo: { width: '100%', height: '100%' },
  photoEmpty: { backgroundColor: '#C8C8C8', alignItems: 'center', justifyContent: 'center' },
  photoEmptyText: { color: '#666', fontWeight: '600' },
  cardShade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.06)' },
  burst: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectBurst: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: 'rgba(28,28,28,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectX: { color: '#FFFFFF', fontSize: 40, fontWeight: '700' },
  actions: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 4,
  },
  sideAction: { marginTop: 8 },
  likeFab: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: ACCENT,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  likeFabLiked: {
    backgroundColor: '#E8E8E8',
    shadowColor: HEART_RED,
  },
  enterFab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E8E6EA',
  },
  greetFab: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E8E6EA',
  },
  detailHint: {
    height: HINT_H,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 0,
  },
  hintArrow: {
    color: '#B4B4B4',
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 14,
  },
  infoBar: {
    marginTop: -INFO_OVERLAP,
    minHeight: INFO_H,
    borderRadius: 14,
    backgroundColor: 'rgba(0,171,187,0.94)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 6,
    zIndex: 4,
    elevation: 6,
  },
  nameCol: { flexShrink: 1, maxWidth: '42%' },
  distance: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.5)',
    borderRadius: 5,
    paddingHorizontal: 6,
    height: 24,
  },
  distanceText: { color: '#424964', fontSize: 10, fontWeight: '500', opacity: 0.7 },
  name: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  metaDivider: { width: 1, height: 26, backgroundColor: 'rgba(255,255,255,0.35)' },
  metaCol: { flex: 1, minWidth: 0 },
  pronouns: { color: 'rgba(255,255,255,0.45)', fontSize: 10, fontWeight: '600' },
  job: {
    color: '#FFFFFF',
    fontSize: 12,
    marginTop: 2,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  hint: {
    color: '#B4B4B4',
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default DiscoverScreen;
