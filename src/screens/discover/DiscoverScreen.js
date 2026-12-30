import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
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
import AppLoader from '../../components/AppLoader';
import AppText from '../../components/AppText';
import SuccessMoment from '../../components/SuccessMoment';
import MatchCelebration from '../../components/dating/MatchCelebration';
import GreetingNoteSheet from '../../components/dating/GreetingNoteSheet';
import HandlesLockup from '../../components/onboarding/HandlesLockup';
import { IconHeart, IconRewind } from '../../components/icons/SvgIcon';
import DiscoverLikePassFx from '../../components/dating/DiscoverLikePassFx';
import { BrandFont } from '../../theme/fonts';
import {
  DISCOVER_BOOKMARK,
  DISCOVER_CROSS,
  DISCOVER_FILTER,
  DISCOVER_PIN,
} from '../../assets/figma/svgs';
import {
  getDiscoverProfile,
  likeProfile,
  likeStatus,
  listDiscoverProfiles,
  passProfile,
  undoLastSwipe,
} from '../../services/accountService';
import { loadDiscoverFilters } from '../../services/discoverFilters';
import { cardMatchesViewerInterest } from '../../utils/genderPreference';
import { optimizePhotoUrl } from '../../utils/photoUrl';
import {
  peekDiscoverCache,
  readDiscoverCache,
  writeDiscoverCache,
} from '../../services/discoverDeckCache';
import { fetchMe, subscribeSessionMe } from '../../services/authService';
import { API_ORIGIN } from '../../services/apiClient';
import { ACCENT, INK } from '../../theme/brand';
import { showAppAlert } from '../../components/AppAlertHost';
import { EmptyStateCard, PremiumUpgradeGate } from '../../components/EmptyStateArt';
import LikesPaywall from '../../components/subscription/LikesPaywall';
import BoostBadge from '../../components/dating/BoostBadge';
import BoostThunderIntro from '../../components/dating/BoostThunderIntro';
import PhotoGestureHints, { SwipeArrowCue } from '../../components/dating/PhotoGestureHints';
import { getDiscoverHintsPref } from '../../services/discoverHints';
import {
  isFreeLikesExhausted,
  isPremiumLikes,
  likeLimitOf,
  mergeLikeEntitlement,
  resetCopy,
} from '../../services/likeQuota';

const HEART_RED = '#FF2D55';
/** Gesture tutorial plays once per app launch, not on every profile. */
let launchHintsDone = false;

const resolvePhotoUrl = (raw) => {
  if (raw && typeof raw === 'object') {
    raw = raw.url || raw.uri || raw.path || '';
  }
  const url = String(raw || '').trim();
  if (!url) return '';
  if (/^(file:|content:|ph:|assets-library:)/i.test(url)) return '';
  if (/^(https?:|data:)/i.test(url)) {
    return url.replace(
      /^https?:\/\/(127\.0\.0\.1|localhost|10\.0\.2\.2)(:\d+)?/i,
      String(API_ORIGIN || '').replace(/\/$/, ''),
    );
  }
  if (url.startsWith('//')) return `https:${url}`;
  if (url.startsWith('/')) return `${String(API_ORIGIN || '').replace(/\/$/, '')}${url}`;
  return optimizePhotoUrl(url);
};

const prefetchPhoto = (uri) => {
  const url = String(uri || '').trim();
  if (!url || !/^(https?:|data:)/i.test(url)) return Promise.resolve(false);
  return Image.prefetch(url).catch(() => false);
};

/** Figma card width baseline; height fills ~90% of the Discover stage. */
const FIGMA_CARD_W = 372;
/** Figma Rectangle 2558 — teal info tab height 61. */
const INFO_H = 61;
const FIGMA_FAB_BOTTOM = 18;
const SEG_H = 12;
const HINT_H = 36;
/** Slightly shorter photo card so the swipe hint clears the tab bar. */
const CARD_HEIGHT_TRIM = 10;
/** Grey circle actions — match Figma asset render size (no extra hit padding). */
const SECONDARY_FAB = 52;
const GREETING_FAB = 46;
const UNDO_FAB = 32;

const ageFromBirthday = (birthday) => {
  if (!birthday) return null;
  const ms = Date.now() - new Date(birthday).getTime();
  if (Number.isNaN(ms)) return null;
  return Math.max(18, Math.floor(ms / (365.25 * 24 * 60 * 60 * 1000)));
};

const resolveAge = (profile) => {
  const raw = profile?.age;
  if (raw != null && raw !== '' && Number.isFinite(Number(raw)) && Number(raw) >= 18) {
    return Number(raw);
  }
  return ageFromBirthday(profile?.birthday) || ageFromBirthday(profile?.dob);
};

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
  const reserved = SEG_H + infoH + HINT_H + 14;
  const cardH = Math.max(
    370,
    stageH > 0
      ? Math.round(Math.max(stageH - reserved, stageH * 0.9 - infoH) - CARD_HEIGHT_TRIM)
      : Math.round(SCREEN_H * 0.72) - CARD_HEIGHT_TRIM,
  );
  const [profiles, setProfiles] = useState(() => peekDiscoverCache()?.profiles || []);
  const [filters, setFilters] = useState(null);
  const [loading, setLoading] = useState(() => !peekDiscoverCache()?.profiles?.length);
  const [loadError, setLoadError] = useState('');
  const [index, setIndex] = useState(0);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [sending, setSending] = useState(false);
  const [entitlement, setEntitlement] = useState(null);
  const [, setLikesLeft] = useState(null);
  const [likedFlash, setLikedFlash] = useState(false);
  const [success, setSuccess] = useState({
    visible: false,
    title: '',
    message: '',
    goMatches: false,
  });
  const [matchParty, setMatchParty] = useState({ visible: false, name: '' });
  const [burst, setBurst] = useState(null); // 'like' | 'reject' | null
  const [canUndo, setCanUndo] = useState(false);
  const [me, setMe] = useState(null);
  const [greetingOpen, setGreetingOpen] = useState(false);
  const [greetGateOpen, setGreetGateOpen] = useState(false);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [likesCapHit, setLikesCapHit] = useState(false);
  const [hintsOn, setHintsOn] = useState(true);
  const [hintsDismissed, setHintsDismissed] = useState(false);
  const [readyPhotoKey, setReadyPhotoKey] = useState('');

  useEffect(() => subscribeSessionMe((data) => {
    if (data?.user) setMe(data);
  }), []);

  const historyRef = useRef([]);
  const hasLoadedRef = useRef(Boolean(peekDiscoverCache()?.profiles?.length));
  const myIdRef = useRef('');
  const loadedForRef = useRef('');
  const burstScale = useRef(new Animated.Value(0.2)).current;
  const burstOpacity = useRef(new Animated.Value(0)).current;
  const cardOpacity = useRef(new Animated.Value(1)).current;
  const photoFade = useRef(new Animated.Value(1)).current;
  const scrollHint = useRef(new Animated.Value(0)).current;
  const headerAnim = useRef(new Animated.Value(fromSplash ? 0 : 1)).current;
  const bodyAnim = useRef(new Animated.Value(fromSplash ? 0 : 1)).current;
  const lastLikeAt = useRef(0);
  const likedIds = useRef(new Set());
  const heartsDoneRef = useRef(null);
  const likesUsedRef = useRef(0);
  const swipeLock = useRef(false);
  const actionLock = useRef(false);
  const likeBtnRef = useRef(null);
  const cardBoxRef = useRef(null);
  const fxHostRef = useRef(null);
  const likeTx = useRef(new Animated.Value(0)).current;
  const likeTy = useRef(new Animated.Value(0)).current;
  const likeScale = useRef(new Animated.Value(0.22)).current;
  const likeOpacity = useRef(new Animated.Value(0)).current;
  const likeRotate = useRef(new Animated.Value(0)).current;
  const likeGlow = useRef(new Animated.Value(0)).current;
  const likeWave1Scale = useRef(new Animated.Value(0.4)).current;
  const likeWave1Opacity = useRef(new Animated.Value(0)).current;
  const passMarkScale = useRef(new Animated.Value(0.35)).current;
  const passMarkOpacity = useRef(new Animated.Value(0)).current;
  const passRotate = useRef(new Animated.Value(0)).current;
  const [likeFxOn, setLikeFxOn] = useState(false);
  const [passFxOn, setPassFxOn] = useState(false);
  const [likeOrigin, setLikeOrigin] = useState({ x: 0, y: 0 });
  const [likeBox, setLikeBox] = useState({ x: 0, y: 0, w: 0, h: 0 });
  const [passOrigin, setPassOrigin] = useState({ x: 0, y: 0 });
  const cardDrag = useRef(new Animated.Value(0)).current;
  const gestureRef = useRef({
    nextPhoto: () => {},
    prevPhoto: () => {},
    openProfile: () => {},
    sendLike: () => {},
    reject: () => {},
    cardW: 360,
  });
  const photoPan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 14 || Math.abs(g.dy) > 14,
      onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 18 || Math.abs(g.dy) > 18,
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: () => {
        swipeLock.current = true;
      },
      onPanResponderRelease: (_e, g) => {
        const { dx, dy, vx, vy } = g;
        const api = gestureRef.current;
        if (Math.abs(dy) >= Math.abs(dx) && (Math.abs(dy) > 28 || Math.abs(vy) > 0.35)) {
          api.openProfile();
        } else if (Math.abs(dx) > Math.abs(dy) && (Math.abs(dx) > 36 || Math.abs(vx) > 0.3)) {
          if (dx > 0) api.reject();
          else api.sendLike();
        }
        swipeLock.current = false;
      },
      onPanResponderTerminate: () => {
        swipeLock.current = false;
      },
    }),
  ).current;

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
  const profileId = profile?.userId || profile?.id || '';

  useEffect(() => {
    setLikedFlash(profileId ? likedIds.current.has(String(profileId)) : false);
    photoFade.setValue(1);
    cardDrag.setValue(0);
  }, [cardDrag, photoFade, profileId]);
  const profileAge = resolveAge(profile);
  const photosKey = JSON.stringify(profile?.photos || []);
  const posterRaw = profile?.profileVideoPosterUrl || profile?.videoPoster || '';
  const gallery = useMemo(() => {
    let rawPhotos = [];
    try {
      rawPhotos = JSON.parse(photosKey);
    } catch {
      rawPhotos = [];
    }
    const photos = (Array.isArray(rawPhotos) ? rawPhotos : [])
      .map(resolvePhotoUrl)
      .filter(Boolean);
    const poster = resolvePhotoUrl(posterRaw);
    return photos.length ? photos : poster ? [poster] : [];
  }, [photosKey, posterRaw]);
  const safePhotoIndex = Math.min(photoIndex, Math.max(gallery.length - 1, 0));
  const activePhoto = gallery[safePhotoIndex] || '';
  const nextPhotoUri =
    gallery.length > 1 ? gallery[(safePhotoIndex + 1) % gallery.length] : '';
  const activePhotoKey = `${profileId}:${safePhotoIndex}:${activePhoto}`;
  const currentPhotoReady = Boolean(activePhoto) && readyPhotoKey === activePhotoKey;
  const segments = useMemo(
    () => Array.from({ length: Math.max(gallery.length, 1) }, (_, i) => i),
    [gallery.length],
  );

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (activePhoto) await prefetchPhoto(activePhoto);
      if (cancelled) return;
      for (let step = 1; step < gallery.length; step += 1) {
        if (cancelled) return;
        const uri = gallery[(safePhotoIndex + step) % gallery.length];
        if (!uri || uri === activePhoto) continue;
        await prefetchPhoto(uri);
      }
      const upcoming = profiles.slice(index + 1, index + 3);
      for (const row of upcoming) {
        if (cancelled) return;
        const first = resolvePhotoUrl(
          (Array.isArray(row?.photos) ? row.photos[0] : '') || row?.photo || '',
        );
        if (first) await prefetchPhoto(first);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [activePhoto, gallery, index, profiles, safePhotoIndex]);

  const refreshLikes = useCallback(async () => {
    try {
      const status = await likeStatus();
      setEntitlement(status || null);
      setLikesLeft(status?.remaining ?? null);
      likesUsedRef.current = Number(status?.used) || 0;
      if (status?.hasUndo) setCanUndo(true);
      else if (!historyRef.current.length) setCanUndo(false);
      if (isPremiumLikes(status)) {
        setLikesCapHit(false);
        setPaywallOpen(false);
      } else if (isFreeLikesExhausted(status) || likesUsedRef.current >= likeLimitOf(status)) {
        setLikesCapHit(true);
      }
    } catch {
      setEntitlement(null);
      setLikesLeft(null);
    }
  }, []);

  const premiumActive = isPremiumLikes(entitlement);
  const canGreet = Boolean(entitlement?.canGreet);
  const outOfFreeLikes = likesCapHit || isFreeLikesExhausted(entitlement);

  const goPlans = useCallback(() => {
    const parent = navigation.getParent();
    if (parent) parent.navigate('Elite');
    else navigation.navigate('Subscription');
  }, [navigation]);

  const promptPlanIfNeeded = useCallback(
    (forGreeting = false) => {
      if (forGreeting) return false;
      if (outOfFreeLikes) {
        setPaywallOpen(true);
        return true;
      }
      return false;
    },
    [outOfFreeLikes],
  );

  const loadDiscover = useCallback(async (nextFilters, { resetStack = true } = {}) => {
    const warm = readDiscoverCache(myIdRef.current);
    if (warm?.length) {
      setProfiles(warm);
      setLoading(false);
    } else if (!hasLoadedRef.current) {
      setLoading(true);
    }
    setLoadError('');
    try {
      const meData = await fetchMe().catch(() => null);
      const uid = meData?.user?.id || meData?.user?._id;
      if (uid) myIdRef.current = String(uid);
      const active =
        nextFilters ||
        (await loadDiscoverFilters(uid));
      setFilters(active);
      const rows = await listDiscoverProfiles(active);
      const apiRows = Array.isArray(rows) ? rows : [];
      const interest =
        active?.hopingToMeet?.length
          ? active.hopingToMeet
          : meData?.user?.profile?.interestedIn;
      // Dedupe by user id — real discover only, no demo duplicates.
      const seen = new Set();
      const unique = apiRows.filter((p) => {
        const id = String(p.userId || p.id || '');
        if (!id || seen.has(id) || id === myIdRef.current) return false;
        if (!cardMatchesViewerInterest(interest, p.gender)) return false;
        seen.add(id);
        return true;
      });
      setProfiles(unique);
      writeDiscoverCache(uid, unique);
      if (resetStack) {
        setIndex(0);
        setPhotoIndex(0);
        historyRef.current = [];
        setCanUndo(false);
      } else {
        setIndex((i) => Math.min(i, Math.max(0, unique.length - 1)));
        setPhotoIndex(0);
      }
      hasLoadedRef.current = true;
      loadedForRef.current = myIdRef.current;
      if (!unique.length) {
        setLoadError('No people match your gender, age, and location filters.');
      }
    } catch (error) {
      setProfiles([]);
      setLoadError(error?.response?.data?.message || 'Could not load people.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchMe()
        .then((data) => {
          setMe(data);
          const myId = String(data?.user?.id || data?.user?._id || '');
          if (!myId) return;
          myIdRef.current = myId;
          // A different account is signed in — never keep the old deck (it may contain this user).
          if (hasLoadedRef.current && loadedForRef.current && loadedForRef.current !== myId) {
            loadDiscover();
            return;
          }
          if (hasLoadedRef.current) loadedForRef.current = myId;
          setProfiles((rows) => {
            const next = rows.filter((p) => String(p.userId || p.id) !== myId);
            return next.length === rows.length ? rows : next;
          });
        })
        .catch(() => setMe(null));
      if (route?.params?.likesExhausted) {
        setLikesCapHit(true);
        navigation.setParams?.({ likesExhausted: undefined });
      }
      const passed = route?.params?.passedUserId;
      if (passed) {
        setProfiles((rows) => {
          const next = rows.filter(
            (p) => String(p.userId || p.id) !== String(passed),
          );
          setIndex((i) => (i >= next.length ? Math.max(0, next.length - 1) : i));
          setPhotoIndex(0);
          return next;
        });
        navigation.setParams?.({ passedUserId: undefined });
        refreshLikes();
      } else {
        loadDiscover();
      }
      if (!passed) refreshLikes();
      getDiscoverHintsPref()
        .then((on) => setHintsOn(on !== false))
        .catch(() => setHintsOn(true));
      return undefined;
    }, [
      loadDiscover,
      navigation,
      refreshLikes,
      route?.params?.likesExhausted,
      route?.params?.passedUserId,
    ]),
  );

  const needsEmailVerify = Boolean(me?.user && !me.user.emailVerified);
  const needsFaceVerify = Boolean(me?.user && !me.user.faceVerified);
  const isUnverified = needsEmailVerify || needsFaceVerify;

  const openVerify = useCallback(() => {
    if (needsEmailVerify) {
      navigation.navigate('VerifyRequired', { email: me?.user?.email });
      return;
    }
    if (needsFaceVerify) {
      navigation.navigate('FaceVerify');
    }
  }, [me?.user?.email, navigation, needsEmailVerify, needsFaceVerify]);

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

  const restoreCard = useCallback((card, photoAt = 0) => {
    if (!card) return;
    const id = String(card.userId || card.id || '');
    setProfiles((rows) => {
      const rest = rows.filter((p) => String(p.userId || p.id) !== id);
      return [card, ...rest];
    });
    setIndex(0);
    setPhotoIndex(photoAt);
    likedIds.current.delete(id);
    setLikedFlash(false);
    cardOpacity.setValue(0);
    Animated.timing(cardOpacity, {
      toValue: 1,
      duration: 220,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [cardOpacity]);

  const removeCurrent = useCallback((id) => {
    const sid = String(id || profile?.userId || profile?.id || '');
    setProfiles((rows) => {
      const current =
        rows.find((p) => String(p.userId || p.id) === sid) || rows[index] || null;
      if (current) {
        historyRef.current.push({ profile: current, photoIndex });
        setCanUndo(true);
      }
      const next = sid
        ? rows.filter((p) => String(p.userId || p.id) !== sid)
        : rows.filter((_, i) => i !== index);
      setIndex(0);
      setPhotoIndex(0);
      return next;
    });
  }, [index, photoIndex, profile?.id, profile?.userId]);

  const undoLast = useCallback(async () => {
    if (sending) return;
    if (!canUndo && !historyRef.current.length) return;
    setSending(true);
    try {
      const result = await undoLastSwipe();
      const toUserId = String(result?.toUserId || '');
      if (result?.entitlement) {
        const merged = mergeLikeEntitlement(entitlement, result.entitlement);
        setEntitlement(merged);
        setLikesLeft(merged?.remaining ?? null);
      }
      if (toUserId) likedIds.current.delete(toUserId);
      let last = historyRef.current.length
        ? historyRef.current[historyRef.current.length - 1]
        : null;
      if (last && toUserId && String(last.profile?.userId || last.profile?.id) === toUserId) {
        historyRef.current.pop();
      } else {
        last = null;
      }
      let card = last?.profile || null;
      if (!card && toUserId) {
        card = await getDiscoverProfile(toUserId).catch(() => null);
      }
      if (card) restoreCard(card, last?.photoIndex ?? 0);
      const stillLocal = historyRef.current.length > 0;
      setCanUndo(stillLocal);
      refreshLikes();
    } catch (error) {
      const code = error?.response?.data?.data?.code;
      if (code === 'CHAT_STARTED') {
        showAppAlert(
          'Cannot undo',
          error?.response?.data?.message || 'You already started chatting with this match.',
        );
        historyRef.current.pop();
        setCanUndo(historyRef.current.length > 0);
        return;
      }
      if (code === 'NOTHING_TO_UNDO' || error?.response?.status === 404) {
        historyRef.current = [];
        setCanUndo(false);
        return;
      }
      setLoadError(error?.response?.data?.message || 'Could not undo. Try again.');
    } finally {
      setSending(false);
    }
  }, [canUndo, entitlement, refreshLikes, restoreCard, sending]);

  const measureInWindow = (ref) =>
    new Promise((resolve) => {
      const node = ref.current;
      if (!node?.measureInWindow) {
        resolve(null);
        return;
      }
      node.measureInWindow((x, y, w, h) => {
        resolve(w > 0 && h > 0 ? { x, y, w, h } : null);
      });
    });

  const waitFrame = () =>
    new Promise((resolve) => {
      requestAnimationFrame(() => resolve());
    });

  const playLikeHeart = () =>
    new Promise((resolve) => {
      const run = async () => {
        cardDrag.setValue(0);
        let card = await measureInWindow(cardBoxRef);
        let host = await measureInWindow(fxHostRef);
        if (!card || !host || card.w < 40 || card.h < 40) {
          await waitFrame();
          card = (await measureInWindow(cardBoxRef)) || card;
          host = (await measureInWindow(fxHostRef)) || host;
        }
        const ox = host?.x || 0;
        const oy = host?.y || 0;
        const box = card
          ? { x: card.x - ox, y: card.y - oy, w: card.w, h: card.h }
          : { x: 16, y: 96, w: SCREEN_W - 32, h: Math.round(SCREEN_H * 0.48) };
        const start = { x: box.w / 2, y: box.h - 28 };
        const lift = box.h / 2 - start.y;
        const HEART_BASE = 220;
        const coverScale = Math.min(box.w, box.h) / HEART_BASE;
        setLikeBox(box);
        setLikeOrigin(start);
        likeTx.setValue(0);
        likeTy.setValue(0);
        likeScale.setValue(0.18);
        likeOpacity.setValue(0);
        likeGlow.setValue(0);
        likeWave1Scale.setValue(0.35);
        likeWave1Opacity.setValue(0);
        setLikeFxOn(true);
        await waitFrame();
        await waitFrame();
        Animated.sequence([
          Animated.parallel([
            Animated.timing(likeOpacity, {
              toValue: 1,
              duration: 150,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
            Animated.timing(likeScale, {
              toValue: 0.34,
              duration: 150,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
          ]),
          Animated.parallel([
            Animated.timing(likeTy, {
              toValue: lift,
              duration: 340,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.timing(likeScale, {
              toValue: 0.5,
              duration: 340,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
          ]),
          Animated.parallel([
            Animated.sequence([
              Animated.timing(likeScale, {
                toValue: 0.9,
                duration: 280,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
              }),
              Animated.timing(likeScale, {
                toValue: 0.58,
                duration: 200,
                easing: Easing.inOut(Easing.quad),
                useNativeDriver: true,
              }),
            ]),
            Animated.timing(likeWave1Scale, {
              toValue: 1.55,
              duration: 500,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.sequence([
              Animated.timing(likeWave1Opacity, {
                toValue: 0.95,
                duration: 90,
                useNativeDriver: true,
              }),
              Animated.timing(likeWave1Opacity, {
                toValue: 0,
                duration: 410,
                easing: Easing.out(Easing.quad),
                useNativeDriver: true,
              }),
            ]),
          ]),
          Animated.parallel([
            Animated.sequence([
              Animated.timing(likeScale, {
                toValue: 1.12,
                duration: 300,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
              }),
              Animated.timing(likeScale, {
                toValue: Math.max(coverScale, 1.05),
                duration: 280,
                easing: Easing.out(Easing.quad),
                useNativeDriver: true,
              }),
            ]),
            Animated.timing(likeGlow, {
              toValue: 0.36,
              duration: 600,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
          ]),
          Animated.delay(220),
        ]).start(() => resolve());
      };
      run().catch(() => resolve());
    });

  const playLikeFade = () =>
    new Promise((resolve) => {
      Animated.parallel([
        Animated.timing(likeOpacity, {
          toValue: 0,
          duration: 400,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(likeGlow, {
          toValue: 0,
          duration: 400,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(likeWave1Opacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setLikeFxOn(false);
        likeGlow.setValue(0);
        resolve();
      });
    });

  const playPassCover = () =>
    new Promise((resolve) => {
      Promise.all([measureInWindow(cardBoxRef), measureInWindow(fxHostRef)]).then(
        ([card, host]) => {
          const ox = host?.x || 0;
          const oy = host?.y || 0;
          if (card) {
            setPassOrigin({
              x: card.x + card.w / 2 - ox,
              y: card.y + card.h / 2 - oy,
            });
          } else {
            setPassOrigin({ x: SCREEN_W / 2, y: SCREEN_H * 0.38 });
          }
          passRotate.setValue(0);
          passMarkScale.setValue(0.2);
          passMarkOpacity.setValue(0);
          setPassFxOn(true);
          requestAnimationFrame(() => {
            Animated.parallel([
              Animated.timing(passMarkOpacity, {
                toValue: 1,
                duration: 160,
                useNativeDriver: true,
              }),
              Animated.timing(passRotate, {
                toValue: 1,
                duration: 420,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
              }),
              Animated.sequence([
                Animated.timing(passMarkScale, {
                  toValue: 1.12,
                  duration: 320,
                  easing: Easing.bezier(0.22, 1.2, 0.36, 1),
                  useNativeDriver: true,
                }),
                Animated.timing(passMarkScale, {
                  toValue: 1,
                  duration: 140,
                  easing: Easing.out(Easing.quad),
                  useNativeDriver: true,
                }),
                Animated.delay(320),
              ]),
            ]).start(() => resolve());
          });
        },
      );
    });

  const playPassReveal = () =>
    new Promise((resolve) => {
      Animated.parallel([
        Animated.timing(passMarkOpacity, {
          toValue: 0,
          duration: 280,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(passMarkScale, {
          toValue: 0.7,
          duration: 280,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(passRotate, {
          toValue: 1.35,
          duration: 280,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start(() => {
        setPassFxOn(false);
        passRotate.setValue(0);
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
    if (!userId || sending || actionLock.current) return;
    if (needsEmailVerify || needsFaceVerify) {
      openVerify();
      return;
    }
    if (promptPlanIfNeeded(false)) return;
    const now = Date.now();
    if (now - lastLikeAt.current < 480) return;
    lastLikeAt.current = now;
    const alreadyLiked = likedIds.current.has(String(userId));
    if (!alreadyLiked) likesUsedRef.current += 1;
    const hitCap = !isPremiumLikes(entitlement) && likesUsedRef.current >= likeLimitOf(entitlement);
    actionLock.current = true;
    setSending(true);
    setLikedFlash(true);
    let likeOk = alreadyLiked;
    let matched = false;
    const motion = playLikeHeart();
    try {
      if (!alreadyLiked) {
        const result = await likeProfile(userId, { kind: 'like', photoIndex });
        likedIds.current.add(String(userId));
        likeOk = true;
        const merged = mergeLikeEntitlement(entitlement, result?.entitlement);
        setEntitlement(merged);
        setLikesLeft(merged?.remaining ?? null);
        if (isFreeLikesExhausted(merged)) setLikesCapHit(true);
        matched = Boolean(result?.matched);
      }
      await motion;
      if (hitCap) setLikesCapHit(true);
      else removeCurrent(userId);
      await playLikeFade();
      if (matched) {
        setMatchParty({ visible: true, name: profile?.name || '' });
      }
    } catch (error) {
      setLikeFxOn(false);
      likeOpacity.setValue(0);
      likeGlow.setValue(0);
      likeWave1Opacity.setValue(0);
      if (!likeOk) likesUsedRef.current = Math.max(0, likesUsedRef.current - 1);
      const code = error?.response?.data?.data?.code;
      if (code === 'FACE_REQUIRED' || code === 'EMAIL_UNVERIFIED') {
        openVerify();
      } else if (
        code === 'LIKES_EXHAUSTED' ||
        code === 'GREETINGS_EXHAUSTED' ||
        code === 'SUBSCRIPTION_REQUIRED'
      ) {
        setLikesCapHit(true);
      } else {
        setLoadError(error?.response?.data?.message || 'Like not sent. Try again.');
      }
    } finally {
      setLikedFlash(false);
      setSending(false);
      actionLock.current = false;
    }
  };

  const reject = async () => {
    if (!profile || sending || actionLock.current) return;
    const userId = profile?.userId || profile?.id;
    actionLock.current = true;
    setSending(true);
    const cover = playPassCover();
    try {
      if (userId) await passProfile(userId);
      await cover;
      removeCurrent(userId);
      await playPassReveal();
    } catch (error) {
      setPassFxOn(false);
      passMarkOpacity.setValue(0);
      passRotate.setValue(0);
      setLoadError(error?.response?.data?.message || 'Could not pass. Try again.');
    } finally {
      setSending(false);
      actionLock.current = false;
    }
  };

  const openProfile = (extraParams = {}) => {
    if (sending || actionLock.current) return;
    const id = profile?.userId || profile?.id;
    if (!id) return;
    navigation.navigate('ProfileDetail', { userId: id, preview: profile, ...extraParams });
  };

  const openGreetingSheet = () => {
    const userId = profile?.userId || profile?.id;
    if (!userId || sending) return;
    if (isUnverified) {
      openVerify();
      return;
    }
    setGreetingOpen(true);
  };

  const sendGreeting = async (comment) => {
    const userId = profile?.userId || profile?.id;
    if (!userId || sending) return;
    const note = String(comment || '').trim();
    if (!note) return;
    if (!canGreet) {
      setGreetingOpen(false);
      setGreetGateOpen(true);
      return;
    }
    const now = Date.now();
    if (now - lastLikeAt.current < 480) return;
    lastLikeAt.current = now;
    setSending(true);
    setGreetingOpen(false);
    try {
      const result = await likeProfile(userId, {
        kind: 'greeting',
        photoIndex,
        comment: note,
      });
      const merged = mergeLikeEntitlement(entitlement, result?.entitlement);
      setEntitlement(merged);
      setLikesLeft(merged?.remaining ?? null);
      const exhausted = isFreeLikesExhausted(merged);
      const matched = Boolean(result?.matched);
      if (exhausted) setLikesCapHit(true);
      await playLikeHeart();
      if (!matched && !exhausted) removeCurrent(userId);
      await playLikeFade();
      if (matched) {
        setMatchParty({ visible: true, name: profile?.name || '' });
      } else {
        setSuccess({
          visible: true,
          title: 'Greeting sent',
          message: 'They’ll see your hello in Likes.',
          goMatches: false,
        });
      }
    } catch (error) {
      const code = error?.response?.data?.data?.code;
      if (
        code === 'LIKES_EXHAUSTED' ||
        code === 'GREETINGS_EXHAUSTED' ||
        code === 'SUBSCRIPTION_REQUIRED'
      ) {
        setGreetingOpen(false);
        setGreetGateOpen(true);
        return;
      }
      if (code === 'EMAIL_UNVERIFIED' || code === 'FACE_REQUIRED') {
        setGreetingOpen(false);
        openVerify();
        return;
      }
      setGreetingOpen(true);
      setLoadError(error?.response?.data?.message || 'Greeting not sent. Try again.');
    } finally {
      setSending(false);
    }
  };

  const shiftPhoto = useCallback(
    (delta) => {
      const count = gallery.length;
      if (count <= 1 || !delta) return;
      setPhotoIndex((value) => {
        const next = (value + delta + count) % count;
        photoFade.setValue(0.4);
        Animated.timing(photoFade, {
          toValue: 1,
          duration: 180,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }).start();
        return next;
      });
    },
    [gallery.length, photoFade],
  );

  const nextPhoto = useCallback(() => shiftPhoto(1), [shiftPhoto]);
  const prevPhoto = useCallback(() => shiftPhoto(-1), [shiftPhoto]);

  const finishPhotoHints = useCallback(() => {
    launchHintsDone = true;
    setHintsDismissed(true);
  }, []);

  gestureRef.current = { nextPhoto, prevPhoto, openProfile, sendLike, reject, cardW };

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
          <AppLoader size="large" />
          <AppText style={styles.stateCopy}>Loading people for your filters…</AppText>
        </View>
      ) : outOfFreeLikes && !sending && !likeFxOn ? (
        <View style={styles.centerState}>
          <EmptyStateCard
            kind="likes"
            plain
            title={`You've used all ${likeLimitOf(entitlement)} free likes`}
            message={resetCopy(entitlement)}
            ctaLabel="Buy plan"
            onCta={goPlans}
          />
        </View>
      ) : !profile ? (
        <View style={styles.centerState}>
          <EmptyStateCard
            kind="likes"
            plain
            title="No profiles to show right now"
            message="Try expanding your preferences to discover more people."
            ctaLabel="Change filters"
            onCta={() =>
              navigation.navigate('Filters', {
                onApply: (next) => loadDiscover(next),
              })
            }
            secondaryLabel="Refresh"
            onSecondary={() => loadDiscover()}
          />
        </View>
      ) : (
        <View
          style={styles.cardWrap}
          onLayout={(e) => {
            const next = Math.round(e.nativeEvent.layout.height);
            if (next > 0 && (stageH === 0 || next >= stageH)) setStageH(next);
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
          <Animated.View
            style={{
              opacity: cardOpacity,
              width: cardW,
              alignItems: 'center',
              transform: [{ translateX: cardDrag }],
            }}
          >
            <View style={[styles.cardStack, { width: cardW }]}>
              <View
                ref={cardBoxRef}
                collapsable={false}
                style={[styles.card, { width: cardW, height: cardH }]}
              >
                <Pressable
                  collapsable={false}
                  accessibilityLabel="Photo gestures"
                  android_ripple={{ color: 'transparent' }}
                  style={{ width: cardW, height: cardH, backgroundColor: '#D9D9D9' }}
                  onPressIn={(e) => {
                    const { pageX, pageY } = e.nativeEvent;
                    gestureRef.current.startX = pageX;
                    gestureRef.current.startY = pageY;
                    gestureRef.current.lastX = pageX;
                    gestureRef.current.lastY = pageY;
                    swipeLock.current = false;
                    cardDrag.stopAnimation();
                    cardDrag.setValue(0);
                  }}
                  onTouchMove={(e) => {
                    const { pageX, pageY } = e.nativeEvent;
                    gestureRef.current.lastX = pageX;
                    gestureRef.current.lastY = pageY;
                    const dx = pageX - (gestureRef.current.startX || 0);
                    const dy = pageY - (gestureRef.current.startY || 0);
                    if (Math.abs(dx) > 18 || Math.abs(dy) > 18) swipeLock.current = true;
                    if (Math.abs(dx) >= Math.abs(dy)) cardDrag.setValue(dx);
                  }}
                  onPressOut={() => {
                    const dx = (gestureRef.current.lastX || 0) - (gestureRef.current.startX || 0);
                    const dy = (gestureRef.current.lastY || 0) - (gestureRef.current.startY || 0);
                    const api = gestureRef.current;
                    const settle = () => {
                      Animated.spring(cardDrag, {
                        toValue: 0,
                        friction: 7,
                        useNativeDriver: true,
                      }).start();
                    };
                    if (!swipeLock.current || sending || actionLock.current) {
                      settle();
                      return;
                    }
                    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 36) {
                      settle();
                      if (dx > 0) api.reject();
                      else api.sendLike();
                      return;
                    }
                    settle();
                    if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 28) {
                      api.openProfile();
                    }
                  }}
                  onPress={(e) => {
                    if (swipeLock.current) return;
                    const x = e.nativeEvent.locationX;
                    if (x < cardW / 2) prevPhoto();
                    else nextPhoto();
                  }}
                >
                  {activePhoto ? (
                    <Animated.View
                      pointerEvents="none"
                      style={{ width: cardW, height: cardH, opacity: photoFade }}
                    >
                      {currentPhotoReady && nextPhotoUri && nextPhotoUri !== activePhoto ? (
                        <Image
                          source={{ uri: nextPhotoUri }}
                          style={{
                            position: 'absolute',
                            width: cardW,
                            height: cardH,
                            opacity: 0,
                          }}
                          resizeMode="cover"
                        />
                      ) : null}
                      <Image
                        source={{ uri: activePhoto }}
                        style={{ width: cardW, height: cardH }}
                        resizeMode="cover"
                        fadeDuration={0}
                        onLoadEnd={() => setReadyPhotoKey(activePhotoKey)}
                      />
                      <PhotoShade />
                      <BoostThunderIntro
                        key={String(profileId || `card-${index}`)}
                        playKey={String(profileId || `card-${index}`)}
                        profile={profile}
                        cardWidth={cardW}
                        cardHeight={cardH}
                      />
                    </Animated.View>
                  ) : (
                    <View style={[styles.photo, styles.photoEmpty]} pointerEvents="none">
                      <AppText style={styles.photoEmptyText}>No photo yet</AppText>
                      <BoostThunderIntro
                        key={String(profileId || `card-${index}`)}
                        playKey={String(profileId || `card-${index}`)}
                        profile={profile}
                        cardWidth={cardW}
                        cardHeight={cardH}
                      />
                    </View>
                  )}
                  <PhotoGestureHints
                    key={profileId || 'photo-hints'}
                    visible={
                    Boolean(profile) &&
                    hintsOn !== false &&
                    !launchHintsDone &&
                    !hintsDismissed
                  }
                    height={cardH}
                    hintBottom={fabBottom + 66 + 28}
                    onFinished={finishPhotoHints}
                  />
                  <SwipeArrowCue dragX={cardDrag} />
                </Pressable>

                <View style={[styles.actions, { bottom: fabBottom }]} pointerEvents="box-none">
                  <View style={styles.actionSide}>
                    <Pressable
                      style={[styles.undoFab, !canUndo && styles.undoSideOff]}
                      onPress={undoLast}
                      disabled={!canUndo || sending}
                      hitSlop={10}
                      accessibilityLabel="Back to previous profile"
                    >
                      <IconRewind color="#FFFFFF" size={18} />
                    </Pressable>
                    <Pressable
                      style={[styles.secondaryFab, sending && styles.fabDisabled]}
                      onPress={reject}
                      disabled={sending}
                      accessibilityLabel="Pass"
                    >
                      <SvgXml xml={DISCOVER_CROSS} width={SECONDARY_FAB} height={SECONDARY_FAB} />
                    </Pressable>
                  </View>
                  <View ref={likeBtnRef} collapsable={false}>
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
                        size={30}
                        filled
                      />
                    </Pressable>
                  </View>
                  <View style={[styles.actionSide, styles.actionSideRight]}>
                    <Pressable
                      style={[styles.greetingFab, sending && styles.fabDisabled]}
                      onPress={openGreetingSheet}
                      disabled={sending}
                      accessibilityLabel="Send greeting"
                    >
                      <SvgXml xml={DISCOVER_BOOKMARK} width={GREETING_FAB} height={GREETING_FAB} />
                    </Pressable>
                  </View>
                </View>
              </View>

              {/* Figma teal strip: km · name, age · | · gender/job */}
              <Pressable
                style={[styles.infoBar, { width: cardW, height: infoH }]}
                onPress={() => openProfile()}
                accessibilityLabel="Open profile details"
              >
                <View style={styles.distance}>
                  <SvgXml xml={DISCOVER_PIN} width={10} height={12} />
                  <AppText style={styles.distanceText}>
                    {profile?.distanceKm ?? profile?.distance ?? '—'} km
                  </AppText>
                </View>
                <View style={[styles.infoCluster, { height: infoH }]}>
                  <View style={styles.nameWrap}>
                    <AppText
                      style={[
                        styles.name,
                        {
                          fontSize: Math.round(26 * Math.min(scale, 1.05)),
                          lineHeight: Math.round(36 * Math.min(scale, 1.05)),
                        },
                      ]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.7}
                    >
                      {profile?.name || 'Member'}
                      {profileAge != null ? `, ${profileAge}` : ''}
                    </AppText>
                    <BoostBadge profile={profile} size={22} />
                  </View>
                  <View style={styles.metaPipeCol} accessible={false}>
                    <View style={styles.metaPipe} />
                  </View>
                  <View style={styles.metaCol}>
                    <AppText style={styles.pronouns} numberOfLines={1}>
                      {profile?.pronouns || profile?.gender || 'Member'}
                    </AppText>
                    <AppText style={styles.job} numberOfLines={1}>
                      {profile?.occupation || 'Open to connect'}
                    </AppText>
                  </View>
                </View>
              </Pressable>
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

      <GreetingNoteSheet
        visible={greetingOpen}
        photoUri={activePhoto}
        loading={sending}
        onClose={() => {
          if (!sending) setGreetingOpen(false);
        }}
        onSend={sendGreeting}
      />

      <SuccessMoment
        visible={success.visible}
        title={success.title}
        message={success.message}
        onDone={() => {
          setSuccess({ visible: false, title: '', message: '', goMatches: false });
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
      </Animated.View>
      <View
        ref={fxHostRef}
        collapsable={false}
        pointerEvents="box-none"
        style={styles.fxHost}
      >
        <DiscoverLikePassFx
          likeOn={likeFxOn}
          likeOrigin={likeOrigin}
          likeTx={likeTx}
          likeTy={likeTy}
          likeScale={likeScale}
          likeOpacity={likeOpacity}
          likeGlow={likeGlow}
          likeBox={likeBox}
          likeWave1Scale={likeWave1Scale}
          likeWave1Opacity={likeWave1Opacity}
          passOn={passFxOn}
          passOrigin={passOrigin}
          passMarkScale={passMarkScale}
          passMarkOpacity={passMarkOpacity}
          passRotate={passRotate}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  fxHost: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 80,
    elevation: 80,
  },
  header: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    marginBottom: 4,
    position: 'relative',
  },
  headerLeft: {
    zIndex: 2,
    width: 96,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  headerCenter: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
    pointerEvents: 'none',
  },
  headerTitle: {
    color: INK,
    fontSize: 18,
    lineHeight: 20,
    fontWeight: '500',
    textAlign: 'center',
    fontFamily: BrandFont.ui,
    includeFontPadding: false,
  },
  headerCity: {
    color: '#9B9B9B',
    fontSize: 11,
    lineHeight: 13,
    fontWeight: '300',
    marginTop: -1,
    textAlign: 'center',
    fontFamily: BrandFont.uiRegular,
    includeFontPadding: false,
  },
  headerRight: {
    zIndex: 2,
    minWidth: 96,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  undoSideOff: { opacity: 0.45 },
  undoFab: {
    width: UNDO_FAB,
    height: UNDO_FAB,
    borderRadius: UNDO_FAB / 2,
    backgroundColor: 'rgba(0,0,0,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  secondaryFab: {
    width: SECONDARY_FAB,
    height: SECONDARY_FAB,
    alignItems: 'center',
    justifyContent: 'center',
  },
  greetingFab: {
    width: GREETING_FAB,
    height: GREETING_FAB,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
    paddingHorizontal: 8,
    paddingBottom: 2,
  },
  cardStack: {
    alignItems: 'center',
    width: '100%',
    position: 'relative',
    overflow: 'visible',
  },
  card: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#D9D9D9',
    borderWidth: 4,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 24,
    shadowOffset: { width: 4, height: 4 },
  },
  photo: { width: '100%', height: '100%' },
  photoImage: { width: '100%', height: '100%' },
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
    zIndex: 20,
    elevation: 20,
  },
  actionSide: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    paddingRight: 12,
  },
  actionSideRight: {
    justifyContent: 'flex-start',
    paddingRight: 0,
    paddingLeft: 12,
  },
  fabDisabled: { opacity: 0.7 },
  likeFab: {
    width: 66,
    height: 66,
    borderRadius: 33,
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
    minHeight: HINT_H,
    marginTop: 2,
    marginBottom: 8,
    paddingTop: 2,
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
    overflow: 'hidden',
  },
  infoCluster: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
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
  nameWrap: {
    flexShrink: 1,
    minWidth: 0,
    maxWidth: '52%',
    height: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 6,
  },
  name: {
    color: '#FFFFFF',
    fontSize: 26,
    lineHeight: 28,
    fontWeight: '600',
    fontFamily: BrandFont.uiBold,
    includeFontPadding: false,
    textAlignVertical: 'center',
    paddingTop: 0,
    paddingBottom: 0,
  },
  metaPipeCol: {
    height: '100%',
    width: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaPipe: {
    width: 1.5,
    height: 32,
    borderRadius: 1,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  metaCol: {
    flexShrink: 1,
    minWidth: 0,
    maxWidth: '40%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  pronouns: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 10,
    lineHeight: 12,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
    textAlign: 'left',
    includeFontPadding: false,
  },
  job: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 18,
    marginTop: 1,
    fontFamily: BrandFont.ui,
    fontWeight: '600',
    textAlign: 'left',
    includeFontPadding: false,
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
