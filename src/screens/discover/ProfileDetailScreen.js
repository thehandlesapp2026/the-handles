import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppText from '../../components/AppText';
import SuccessMoment from '../../components/SuccessMoment';
import FloatingHearts from '../../components/FloatingHearts';
import ProfilePhotoBlock from '../../components/dating/ProfilePhotoBlock';
import ProfileSectionCard, {
  ProfileChipRow,
  ProfileFactRow,
} from '../../components/dating/ProfileSectionCard';
import LikeComposerSheet from '../../components/dating/LikeComposerSheet';
import AppLoader from '../../components/AppLoader';
import CircleControl from '../../components/dating/CircleControl';
import {
  IconBack,
  IconClose,
  IconHeart,
  IconMore,
  IconPremiumPlus,
  IconVerified,
} from '../../components/icons/SvgIcon';
import { getDiscoverProfile, likeProfile } from '../../services/accountService';
import { fetchMe } from '../../services/authService';
import { blockUser } from '../../services/profileService';
import { ACCENT, CANVAS, INK, INK_LINE, INK_MUTED } from '../../theme/brand';
import { BrandFont } from '../../theme/fonts';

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
  const [floatHearts, setFloatHearts] = useState(false);
  const [me, setMe] = useState(null);
  const [likeTarget, setLikeTarget] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(null);

  const unverified = Boolean(
    me?.user && (!me.user.emailVerified || !me.user.faceVerified),
  );
  const showPhotoLike = !fromMatch && !profile?.canChat;

  useEffect(() => {
    fetchMe()
      .then((data) => setMe(data))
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
    return list.slice(0, 8);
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

  const promptRows = useMemo(() => {
    const rows = Array.isArray(profile?.prompts) ? profile.prompts : [];
    const aboutLower = aboutText.toLowerCase();
    const structured = rows
      .map((row, index) => ({
        question: textValue(row?.question || row?.prompt),
        answer: textValue(row?.answer),
        order: row?.order != null ? row.order : index,
      }))
      .filter((row) => {
        if (!row.answer) return false;
        const q = row.question.toLowerCase();
        // Keep About me in its own card — don’t duplicate here.
        if (q.includes('about')) return false;
        if (aboutLower && row.answer.toLowerCase() === aboutLower) return false;
        return true;
      })
      .sort((a, b) => a.order - b.order);
    return structured;
  }, [profile, aboutText]);

  const locationLine = [textValue(profile?.city), textValue(profile?.state)]
    .filter(Boolean)
    .join(', ');
  const distanceLabel =
    profile?.distanceKm != null || profile?.distance != null
      ? `${profile.distanceKm ?? profile.distance} km away`
      : '';

  const basicFacts = useMemo(
    () =>
      [
        { label: 'Gender', value: textValue(profile?.gender) },
        { label: 'Pronouns', value: textValue(profile?.pronouns) },
        { label: 'Sexual orientation', value: textValue(profile?.sexuality) },
        { label: 'Height', value: textValue(profile?.height) },
        { label: 'Age', value: age != null ? String(age) : '' },
        { label: 'Location', value: locationLine },
      ].filter((row) => row.value),
    [profile, age, locationLine],
  );

  const datingFacts = useMemo(
    () =>
      [{ label: 'Looking for', value: textValue(profile?.intention) }].filter(
        (row) => row.value,
      ),
    [profile],
  );

  const pronounsLabel = textValue(profile?.pronouns);

  const lifestyleFacts = useMemo(
    () =>
      [
        { label: 'Drinking', value: textValue(profile?.drinking) },
        { label: 'Smoking', value: textValue(profile?.smoking) },
      ].filter((row) => row.value),
    [profile],
  );

  const careerFacts = useMemo(
    () =>
      [
        { label: 'Occupation', value: textValue(profile?.occupation) },
        { label: 'Education', value: textValue(profile?.education) },
      ].filter((row) => row.value),
    [profile],
  );

  const valuesFacts = useMemo(
    () =>
      [{ label: 'Religion', value: textValue(profile?.religion) }].filter((row) => row.value),
    [profile],
  );

  const videoUrl = textValue(profile?.videoUrl) || textValue(profile?.profileVideo) || null;
  const videoPoster = textValue(profile?.videoPoster) || photos[0] || null;

  const canLike = showPhotoLike && !profile?.likedByMe && Boolean(userId);

  const openLike = useCallback(
    (item) => {
      if (!canLike) return;
      if (unverified) {
        goVerification();
        return;
      }
      setLikeTarget({
        ...item,
        name: profile?.name || 'them',
      });
    },
    [canLike, goVerification, profile?.name, unverified],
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
        kind: 'like',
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
    Alert.alert(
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
              Alert.alert('Blocked', 'This person was blocked.');
              navigation.goBack();
            } catch (error) {
              Alert.alert(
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
    Alert.alert(
      'Report this profile?',
      'Our safety team will review this account.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Report',
          style: 'destructive',
          onPress: () =>
            Alert.alert('Report submitted', 'Thanks — our team will review this.'),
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
        <AppText style={styles.name}>
          {textValue(profile?.name) || 'Member'}
          {age != null ? `, ${age}` : ''}
        </AppText>
        {profile?.faceVerified ? <IconVerified color={ACCENT} size={20} /> : null}
        {profile?.isPremium || profile?.isPopular ? (
          <IconPremiumPlus color={ACCENT} size={20} />
        ) : null}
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

  const basicsBlock = <FactSection title="Basics" rows={basicFacts} />;
  const datingBlock =
    datingFacts.length || interestedInList.length ? (
      <ProfileSectionCard title="Dating preferences">
        {datingFacts.map((row) => (
          <ProfileFactRow key={row.label} label={row.label} value={row.value} />
        ))}
        {interestedInList.length ? (
          <View style={styles.interestedWrap}>
            <AppText style={styles.interestedLabel}>Interested in</AppText>
            <ProfileChipRow items={interestedInList} />
          </View>
        ) : null}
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
  const valuesBlock = <FactSection title="Values" rows={valuesFacts} />;
  const moreBlock = promptRows.length ? (
    <ProfileSectionCard title="More about me">
      {promptRows.map((row) => (
        <View key={`${row.order}-${row.question}`} style={styles.moreRow}>
          {row.question ? <AppText style={styles.moreLabel}>{row.question}</AppText> : null}
          <AppText style={styles.moreBody}>{row.answer}</AppText>
        </View>
      ))}
    </ProfileSectionCard>
  ) : null;

  const videoBlock =
    videoUrl != null ? (
      <Pressable
        style={[styles.videoCard, { height: PHOTO_H * 0.72 }]}
        onPress={() => {
          Linking.openURL(videoUrl).catch(() => {
            Alert.alert('Video unavailable', 'Could not open this profile video.');
          });
        }}
      >
        {videoPoster ? (
          <Image source={{ uri: videoPoster }} style={styles.videoPoster} resizeMode="cover" />
        ) : (
          <View style={styles.videoFallback} />
        )}
        <View style={styles.playBtn}>
          <AppText style={styles.playGlyph}>▶</AppText>
        </View>
        <AppText style={styles.videoHint}>Profile video</AppText>
      </Pressable>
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
    if (index === 1) return <>{datingBlock}{lifestyleBlock}</>;
    if (index === 2) return <>{careerBlock}{interestsBlock}</>;
    if (index === 3) return <>{languagesBlock}{valuesBlock}</>;
    if (index === 4) return moreBlock;
    return null;
  };

  const leftoverSections = () => {
    const n = photos.length;
    return (
      <>
        {n <= 1 ? (
          <>
            {datingBlock}
            {lifestyleBlock}
          </>
        ) : null}
        {n <= 2 ? (
          <>
            {careerBlock}
            {interestsBlock}
          </>
        ) : null}
        {n <= 3 ? (
          <>
            {languagesBlock}
            {valuesBlock}
          </>
        ) : null}
        {n <= 4 ? moreBlock : null}
      </>
    );
  };

  const bottomPad = Math.max(insets.bottom, 24) + 28;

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

      {loading && !profile ? (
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
                  liked={Boolean(profile?.likedByMe)}
                  onPress={() => setViewerIndex(index)}
                  onLike={
                    canLike
                      ? () => openLike({ type: 'photo', uri, index })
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
              {videoBlock}
            </>
          )}

          {leftoverSections()}

          {errorText ? (
            <AppText style={styles.error} align="center">
              {errorText}
            </AppText>
          ) : null}

          {profile?.canChat ? (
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
          ) : null}
        </ScrollView>
      )}

      <FloatingHearts active={floatHearts} onDone={() => setFloatHearts(false)} />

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
            renderItem={({ item }) => (
              <View style={styles.viewerPage}>
                <Image source={{ uri: item }} style={styles.viewerImage} resizeMode="contain" />
              </View>
            )}
          />
          {canLike && viewerIndex != null ? (
            <View style={[styles.viewerLikeWrap, { bottom: insets.bottom + 24 }]}>
              <CircleControl
                size={56}
                background={ACCENT}
                onPress={() => {
                  const idx = viewerIndex || 0;
                  setViewerIndex(null);
                  openLike({ type: 'photo', uri: photos[idx], index: idx });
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
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '700',
    color: INK,
    fontFamily: BrandFont.uiBold,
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
  interestedWrap: {
    marginTop: 6,
  },
  interestedLabel: {
    color: INK_MUTED,
    fontSize: 14,
    marginBottom: 10,
    fontFamily: BrandFont.uiRegular,
  },
  moreRow: {
    marginBottom: 14,
  },
  moreLabel: {
    color: INK_MUTED,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
    marginBottom: 6,
    fontFamily: BrandFont.ui,
  },
  moreBody: {
    color: INK,
    fontSize: 16,
    lineHeight: 24,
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
});

export default ProfileDetailScreen;
