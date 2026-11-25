import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  Image,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import AppText from '../../components/AppText';
import AppToast from '../../components/AppToast';
import HandlesLockup from '../../components/onboarding/HandlesLockup';
import { IconEnterProfile, IconHeart } from '../../components/icons/SvgIcon';
import {
  DISCOVER_CROSS,
  DISCOVER_FILTER,
  DISCOVER_PIN,
} from '../../assets/figma/svgs';
import { likeProfile, likeStatus, listDiscoverProfiles } from '../../services/accountService';
import { loadDiscoverFilters } from '../../services/discoverFilters';
import { ACCENT, INK } from '../../theme/brand';

const { width: SCREEN_W } = Dimensions.get('window');
const CARD_W = Math.min(372, SCREEN_W - 44);
const CARD_H = Math.min(560, CARD_W * 1.48);
const HEART_RED = '#FF2D55';

const DiscoverScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const [profiles, setProfiles] = useState([]);
  const [filters, setFilters] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [index, setIndex] = useState(0);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [sending, setSending] = useState(false);
  const [likesLeft, setLikesLeft] = useState(null);
  const [toast, setToast] = useState({ visible: false, title: '', message: '' });
  const [burst, setBurst] = useState(null); // 'like' | 'reject' | null

  const burstScale = useRef(new Animated.Value(0.2)).current;
  const burstOpacity = useRef(new Animated.Value(0)).current;
  const cardOpacity = useRef(new Animated.Value(1)).current;
  const lastTap = useRef(0);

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
    }, [loadDiscover, refreshLikes]),
  );

  const removeCurrent = useCallback(() => {
    setProfiles((rows) => {
      const next = rows.filter((_, i) => i !== index);
      setIndex((current) => (current >= next.length ? Math.max(0, next.length - 1) : current));
      setPhotoIndex(0);
      return next;
    });
  }, [index]);

  const playBurst = (type) =>
    new Promise((resolve) => {
      setBurst(type);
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
        Animated.delay(260),
        Animated.parallel([
          Animated.timing(burstOpacity, { toValue: 0, duration: 220, useNativeDriver: true }),
          Animated.timing(burstScale, { toValue: 1.55, duration: 220, useNativeDriver: true }),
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
    setSending(true);
    try {
      await playBurst('like');
      const result = await likeProfile(userId);
      setLikesLeft(result?.entitlement?.remaining ?? null);
      if (result?.matched) {
        setToast({
          visible: true,
          title: 'It’s a match!',
          message: 'You can chat now in Matches.',
        });
      }
      await animateAway();
      removeCurrent();
    } catch (error) {
      const code = error?.response?.data?.data?.code;
      if (code === 'FACE_REQUIRED') {
        navigation.navigate('FaceVerify');
        return;
      }
      if (code === 'LIKES_EXHAUSTED') {
        navigation.navigate('Subscription');
        return;
      }
      setToast({
        visible: true,
        title: 'Like not sent',
        message: error?.response?.data?.message || 'Try again.',
      });
    } finally {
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

  const openProfile = () => {
    const id = profile?.userId || profile?.id;
    if (!id) return;
    navigation.navigate('ProfileDetail', { userId: id, preview: profile });
  };

  const onCardPress = () => {
    const now = Date.now();
    if (now - lastTap.current < 280) {
      lastTap.current = 0;
      sendLike();
      return;
    }
    lastTap.current = now;
    setPhotoIndex((value) => (value + 1) % Math.max(photos.length, 1));
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + 8 }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <View style={styles.header}>
        <HandlesLockup size="header" />
        <View style={styles.headerCenter}>
          <AppText style={styles.headerTitle}>Discover</AppText>
          <AppText style={styles.headerCity}>
            {profile?.city || filters?.city || 'Nearby'}
          </AppText>
        </View>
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
        <View style={styles.cardWrap}>
          <View style={styles.segments}>
            {segments.map((item) => (
              <View
                key={`seg-${item}`}
                style={[styles.segment, item === photoIndex && styles.segmentActive]}
              />
            ))}
          </View>

          <Animated.View style={{ opacity: cardOpacity }}>
            <Pressable style={styles.card} onPress={onCardPress}>
              {activePhoto ? (
                <Image source={{ uri: activePhoto }} style={styles.photo} resizeMode="cover" />
              ) : (
                <View style={[styles.photo, styles.photoEmpty]}>
                  <AppText style={styles.photoEmptyText}>No photo yet</AppText>
                </View>
              )}
              <View style={styles.cardShade} />

              {burst ? (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.burst,
                    { opacity: burstOpacity, transform: [{ scale: burstScale }] },
                  ]}
                >
                  {burst === 'like' ? (
                    <IconHeart color={HEART_RED} size={108} filled />
                  ) : (
                    <View style={styles.rejectBurst}>
                      <AppText style={styles.rejectX}>✕</AppText>
                    </View>
                  )}
                </Animated.View>
              ) : null}

              <View style={styles.actions}>
                <Pressable style={styles.sideAction} onPress={reject} disabled={sending}>
                  <SvgXml xml={DISCOVER_CROSS} width={60} height={60} />
                </Pressable>
                <Pressable
                  onPress={sendLike}
                  disabled={sending}
                  style={({ pressed }) => [styles.likeFab, { opacity: pressed || sending ? 0.85 : 1 }]}
                >
                  <IconHeart color="#FFFFFF" size={36} filled />
                </Pressable>
                <Pressable style={styles.sideAction} onPress={openProfile}>
                  <View style={styles.enterFab}>
                    <IconEnterProfile color="#1C1C1C" size={26} />
                  </View>
                </Pressable>
              </View>
            </Pressable>
          </Animated.View>

          <View style={styles.infoBar}>
            <View style={styles.distance}>
              <SvgXml xml={DISCOVER_PIN} width={10} height={12} />
              <AppText style={styles.distanceText}>
                {profile?.city ? String(profile.city).slice(0, 12) : 'Nearby'}
              </AppText>
            </View>
            <AppText style={styles.name}>
              {profile?.name || 'Member'}
              {profile?.age ? `, ${profile.age}` : ''}
            </AppText>
            <View style={styles.metaDivider} />
            <View style={styles.metaCol}>
              <AppText style={styles.pronouns}>{profile?.gender || 'Member'}</AppText>
              <AppText style={styles.job} numberOfLines={1}>
                {profile?.occupation || 'Open to connect'}
              </AppText>
            </View>
          </View>

          <AppText style={styles.hint}>
            {likesLeft == null
              ? `${profiles.length} people · Double-tap for red heart`
              : `${likesLeft} free likes · ${profiles.length} in deck`}
          </AppText>
          {profile?.faceVerified ? (
            <AppText style={styles.verified}>Face verified</AppText>
          ) : null}
        </View>
      )}

      <AppToast
        visible={toast.visible}
        title={toast.title}
        message={toast.message}
        onClose={() => setToast((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    paddingHorizontal: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  headerCenter: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  headerTitle: { color: INK, fontSize: 20, fontWeight: '500' },
  headerCity: { color: '#9B9B9B', fontSize: 12, fontWeight: '300', marginTop: 1 },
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
  segments: { flexDirection: 'row', gap: 8, width: CARD_W, marginBottom: 10 },
  segment: { flex: 1, height: 6, borderRadius: 10, backgroundColor: 'rgba(84,84,84,0.18)' },
  segmentActive: { backgroundColor: '#545454' },
  cardWrap: { flex: 1, alignItems: 'center', paddingBottom: 12, paddingTop: 8 },
  card: {
    width: CARD_W,
    height: CARD_H,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#D9D9D9',
    borderWidth: 5,
    borderColor: '#FFFFFF',
    elevation: 6,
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
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(28,28,28,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectX: { color: '#FFFFFF', fontSize: 42, fontWeight: '700' },
  actions: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 78,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  sideAction: { marginTop: 10 },
  likeFab: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: HEART_RED,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: HEART_RED,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  enterFab: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E8E6EA',
  },
  infoBar: {
    marginTop: -8,
    width: CARD_W,
    minHeight: 61,
    borderRadius: 15,
    backgroundColor: 'rgba(0,171,187,0.92)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 10,
  },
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
    fontSize: 24,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    flexShrink: 1,
  },
  metaDivider: { width: 1, height: 28, backgroundColor: 'rgba(255,255,255,0.35)' },
  metaCol: { flex: 1 },
  pronouns: { color: 'rgba(255,255,255,0.45)', fontSize: 10, fontWeight: '600' },
  job: {
    color: '#FFFFFF',
    fontSize: 13,
    marginTop: 2,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  hint: {
    marginTop: 12,
    color: '#B4B4B4',
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
    paddingHorizontal: 24,
  },
  verified: { marginTop: 4, color: ACCENT, fontWeight: '700', fontSize: 12 },
});

export default DiscoverScreen;
