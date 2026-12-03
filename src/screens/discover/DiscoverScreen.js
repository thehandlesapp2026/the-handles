import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  Modal,
  PanResponder,
  Pressable,
  StatusBar,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Stop, Rect, Path, SvgXml } from 'react-native-svg';
import AppText from '../../components/AppText';
import SuccessMoment from '../../components/SuccessMoment';
import FloatingHearts from '../../components/FloatingHearts';
import HandlesLockup from '../../components/onboarding/HandlesLockup';
import {
  IconEmail,
  IconHeart,
} from '../../components/icons/SvgIcon';
import { BrandFont } from '../../theme/fonts';
import {
  DISCOVER_BOOKMARK,
  DISCOVER_CROSS,
  DISCOVER_FILTER,
  DISCOVER_PIN,
} from '../../assets/figma/svgs';
import { likeProfile, likeStatus, listDiscoverProfiles } from '../../services/accountService';
import { loadDiscoverFilters } from '../../services/discoverFilters';
import { fetchMe } from '../../services/authService';
import { ACCENT, INK } from '../../theme/brand';

const HEART_RED = '#FF2D55';
/** Figma card width baseline; height fills ~90% of the Discover stage. */
const FIGMA_CARD_W = 372;
/** Figma Rectangle 2558 — teal info tab height 61. */
const INFO_H = 61;
const FIGMA_FAB_BOTTOM = 18;
const SEG_H = 12;
const HINT_H = 28;

const PhotoShade = () => (
  <Svg
    pointerEvents="none"
    style={StyleSheet.absoluteFill}
    width="100%"
    height="100%"
    preserveAspectRatio="none"
  >
    <Defs>
      <LinearGradient id="shadeSoft" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0.54" stopColor="rgb(68,68,68)" stopOpacity="0" />
        <Stop offset="1" stopColor="rgb(43,43,43)" stopOpacity="0.78" />
      </LinearGradient>
      <LinearGradient id="shadeHard" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0.67" stopColor="rgb(68,68,68)" stopOpacity="0" />
        <Stop offset="1" stopColor="#000000" stopOpacity="1" />
      </LinearGradient>
    </Defs>
    <Rect x="0" y="0" width="100%" height="100%" fill="url(#shadeSoft)" />
    <Rect x="0" y="0" width="100%" height="100%" fill="url(#shadeHard)" opacity="0.55" />
  </Svg>
);

const HintChevron = () => (
  <Svg width={14} height={10} viewBox="0 0 14 10">
    <Path
      d="M1 1.5 L7 7.5 L13 1.5"
      stroke="#B4B4B4"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </Svg>
);

const DiscoverScreen = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { width: SCREEN_W, height: SCREEN_H } = useWindowDimensions();
  const fromSplash = Boolean(route?.params?.fromSplash);
  // Wide card; photo height eats most of the stage (~90%).
  const cardW = Math.min(SCREEN_W - 40, Math.round(SCREEN_W * 0.9));
  const scale = cardW / FIGMA_CARD_W;
  const [stageH, setStageH] = useState(0);
  const infoH = INFO_H;
  const fabBottom = Math.round(FIGMA_FAB_BOTTOM * scale);
  const reserved = SEG_H + infoH + HINT_H + 4;
  const cardH = Math.max(
    380,
    stageH > 0
      ? Math.round(Math.max(stageH - reserved, stageH * 0.9 - infoH))
      : Math.round(SCREEN_H * 0.72),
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
      const result = await likeProfile(userId, { kind: 'like', photoIndex });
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

  const onGreeting = async () => {
    const userId = profile?.userId || profile?.id;
    if (!userId || sending || isUnverified) {
      if (isUnverified) setVerifyPrompt(true);
      return;
    }
    const now = Date.now();
    if (now - lastLikeAt.current < 480) return;
    lastLikeAt.current = now;
    setSending(true);
    try {
      await playBurst('like');
      const result = await likeProfile(userId, { kind: 'greeting', photoIndex });
      setLikesLeft(result?.entitlement?.remaining ?? null);
      if (result?.matched) {
        setSuccess({
          visible: true,
          title: 'It’s a match',
          message: 'You can chat now in Matches.',
        });
      } else {
        setSuccess({
          visible: true,
          title: 'Greeting sent',
          message: 'They’ll see your hello in Likes.',
        });
        await animateAway();
        removeCurrent();
      }
    } catch (error) {
      const code = error?.response?.data?.data?.code;
      if (code === 'LIKES_EXHAUSTED') {
        navigation.navigate('Subscription');
        return;
      }
      if (code === 'EMAIL_UNVERIFIED' || code === 'FACE_REQUIRED') {
        setVerifyPrompt(true);
        return;
      }
      setLoadError(error?.response?.data?.message || 'Greeting not sent. Try again.');
    } finally {
      setSending(false);
    }
  };

  const nextPhoto = useCallback(() => {
    const count = Math.max(photos.length, 1);
    setPhotoIndex((value) => (value + 1) % count);
  }, [photos.length]);

  const prevPhoto = useCallback(() => {
    const count = Math.max(photos.length, 1);
    setPhotoIndex((value) => (value - 1 + count) % count);
  }, [photos.length]);

  // Tap: left = next (Instagram/Hinge feel), right = previous — fixes reverse scrolling.
  const onCardPress = (event) => {
    const x = event?.nativeEvent?.locationX ?? cardW / 2;
    if (x < cardW * 0.4) {
      nextPhoto();
      return;
    }
    if (x > cardW * 0.6) {
      prevPhoto();
      return;
    }
    const now = Date.now();
    if (now - lastTap.current < 280) {
      lastTap.current = 0;
      sendLike();
      return;
    }
    lastTap.current = now;
    nextPhoto();
  };

  const gestureRef = useRef({ nextPhoto, prevPhoto, openProfile });
  gestureRef.current = { nextPhoto, prevPhoto, openProfile };

  const cardPan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dy) > 10 || Math.abs(g.dx) > 12,
      onPanResponderRelease: (_, g) => {
        const { dx, dy, vx, vy } = g;
        const api = gestureRef.current;
        // Swipe up → profile details
        if (dy < -42 || vy < -0.5) {
          api.openProfile();
          return;
        }
        // Horizontal: swipe left → next photo, swipe right → previous
        if (Math.abs(dx) > Math.abs(dy) && (Math.abs(dx) > 32 || Math.abs(vx) > 0.35)) {
          if (dx < 0) api.nextPhoto();
          else api.prevPhoto();
        }
      },
    }),
  ).current;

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
        <View style={styles.headerLeft}>
          <HandlesLockup size="header" />
        </View>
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
              accessibilityLabel={needsEmailVerify ? 'Verify email' : 'Verify face'}
              hitSlop={8}
            >
              <IconEmail color={ACCENT} size={22} />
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

          {/* One Figma stack: photo → teal strip flush → hint */}
          <Animated.View style={{ opacity: cardOpacity, width: cardW, alignItems: 'center' }}>
            <View style={[styles.cardStack, { width: cardW }]}>
              <Pressable
                style={[styles.card, { width: cardW, height: cardH }]}
                onPress={onCardPress}
                {...cardPan.panHandlers}
              >
                {activePhoto ? (
                  <Image source={{ uri: activePhoto }} style={styles.photo} resizeMode="cover" />
                ) : (
                  <View style={[styles.photo, styles.photoEmpty]}>
                    <AppText style={styles.photoEmptyText}>No photo yet</AppText>
                  </View>
                )}
                {activePhoto ? <PhotoShade /> : null}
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

                {canUndo ? (
                  <Pressable
                    style={styles.undoOnCard}
                    onPress={undoLast}
                    accessibilityLabel="Undo last pass"
                  >
                    <AppText style={styles.undoGlyph}>↩</AppText>
                  </Pressable>
                ) : null}

                <View style={[styles.actions, { bottom: fabBottom }]}>
                  <Pressable
                    style={sending ? styles.fabDisabled : null}
                    onPress={reject}
                    disabled={sending}
                    accessibilityLabel="Pass"
                  >
                    <SvgXml xml={DISCOVER_CROSS} width={60} height={60} />
                  </Pressable>
                  <Pressable
                    onPress={sendLike}
                    disabled={sending}
                    style={({ pressed }) => [
                      styles.likeFab,
                      likedFlash && styles.likeFabLiked,
                      { opacity: pressed || sending ? 0.85 : 1 },
                    ]}
                    accessibilityLabel="Like"
                  >
                    <IconHeart
                      color={likedFlash ? HEART_RED : '#FFFFFF'}
                      size={34}
                      filled
                    />
                  </Pressable>
                  <Pressable
                    style={sending ? styles.fabDisabled : null}
                    onPress={onGreeting}
                    disabled={sending}
                    accessibilityLabel="Send greeting"
                  >
                    <SvgXml xml={DISCOVER_BOOKMARK} width={60} height={60} />
                  </Pressable>
                </View>
              </Pressable>

              {/* Figma teal strip: km · name · | · gender/job (clustered, not space-between) */}
              <View style={[styles.infoBar, { width: cardW, height: infoH }]}>
                <View style={styles.distance}>
                  <SvgXml xml={DISCOVER_PIN} width={10} height={12} />
                  <AppText style={styles.distanceText}>
                    {profile?.distanceKm ?? profile?.distance ?? '—'} km
                  </AppText>
                </View>
                <AppText
                  style={[
                    styles.name,
                    {
                      fontSize: Math.round(29 * Math.min(scale, 1.05)),
                      lineHeight: Math.round(36 * Math.min(scale, 1.05)),
                    },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.7}
                >
                  {profile?.name || 'Member'}
                </AppText>
                <View style={styles.metaPipe} accessible={false} />
                <View style={styles.metaCol}>
                  <AppText style={styles.pronouns} numberOfLines={1}>
                    {profile?.pronouns || profile?.gender || 'Member'}
                  </AppText>
                  <AppText style={styles.job} numberOfLines={1}>
                    {profile?.occupation || 'Open to connect'}
                  </AppText>
                </View>
              </View>
            </View>

            <Pressable
              onPress={() => openProfile()}
              style={styles.detailHint}
              accessibilityLabel="Open profile details"
            >
              <Animated.View
                style={{
                  transform: [
                    {
                      translateY: scrollHint.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, 4],
                      }),
                    },
                  ],
                }}
              >
                <HintChevron />
              </Animated.View>
              <AppText style={styles.hint}>Swipe or click for details</AppText>
            </Pressable>
          </Animated.View>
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
              <IconEmail color={ACCENT} size={28} />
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
  headerLeft: {
    zIndex: 2,
    minWidth: 88,
    maxWidth: '34%',
    alignItems: 'flex-start',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    zIndex: 1,
  },
  headerTitle: { color: INK, fontSize: 18, fontWeight: '500' },
  headerCity: { color: '#9B9B9B', fontSize: 11, fontWeight: '300', marginTop: 1 },
  headerRight: {
    zIndex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    minWidth: 88,
    maxWidth: '34%',
  },
  verifyIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,171,187,0.1)',
    borderWidth: 0.8,
    borderColor: '#E8E6EA',
    marginRight: 4,
  },
  verifyIconBtnActive: {
    backgroundColor: 'rgba(0,171,187,0.22)',
    borderWidth: 1.5,
    borderColor: ACCENT,
  },
  undoOnCard: {
    position: 'absolute',
    left: 10,
    top: '42%',
    width: 39,
    height: 39,
    borderRadius: 20,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 6,
  },
  undoGlyph: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginTop: -2,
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
  segments: { flexDirection: 'row', gap: 5, marginBottom: 8, height: 6 },
  segment: {
    flex: 1,
    height: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(0,171,187,0.22)',
  },
  segmentActive: {
    backgroundColor: ACCENT,
    shadowColor: ACCENT,
    shadowOpacity: 0.4,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 0 },
    elevation: 2,
  },
  cardWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: 0,
    paddingBottom: 2,
  },
  cardStack: {
    alignItems: 'center',
    width: '100%',
  },
  card: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#D9D9D9',
    borderWidth: 4,
    borderColor: '#FFFFFF',
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 24,
    shadowOffset: { width: 4, height: 4 },
  },
  photo: { width: '100%', height: '100%' },
  photoEmpty: { backgroundColor: '#D9D9D9', alignItems: 'center', justifyContent: 'center' },
  photoEmptyText: { color: '#666', fontWeight: '600' },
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    zIndex: 5,
  },
  fabDisabled: { opacity: 0.7 },
  likeFab: {
    width: 76,
    height: 76,
    borderRadius: 38,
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
  detailHint: {
    height: HINT_H,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  infoBar: {
    marginTop: 6,
    borderRadius: 15,
    backgroundColor: 'rgba(0,171,187,0.8)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: 12,
    gap: 10,
  },
  distance: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 5,
    paddingHorizontal: 6,
    height: 24,
    opacity: 0.5,
  },
  distanceText: {
    color: '#424964',
    fontSize: 10,
    fontWeight: '500',
    fontFamily: BrandFont.uiRegular,
  },
  name: {
    flexShrink: 1,
    minWidth: 0,
    maxWidth: '48%',
    color: '#FFFFFF',
    fontSize: 29,
    lineHeight: 36,
    fontWeight: '600',
    fontFamily: BrandFont.uiBold,
  },
  metaPipe: {
    width: StyleSheet.hairlineWidth * 2,
    height: 28,
    backgroundColor: 'rgba(255,255,255,0.75)',
  },
  metaCol: {
    flexShrink: 1,
    minWidth: 0,
    maxWidth: '36%',
    alignItems: 'flex-start',
  },
  pronouns: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 10,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
    textAlign: 'left',
  },
  job: {
    color: '#FFFFFF',
    fontSize: 14,
    marginTop: 2,
    fontFamily: BrandFont.ui,
    fontWeight: '600',
    textAlign: 'left',
  },
  hint: {
    color: '#B4B4B4',
    fontSize: 10,
    lineHeight: 12,
    fontWeight: '600',
    textAlign: 'center',
    fontFamily: BrandFont.ui,
  },
});

export default DiscoverScreen;
