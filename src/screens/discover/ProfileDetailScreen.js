import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import InkScaffold from '../../components/layout/InkScaffold';
import AppText from '../../components/AppText';
import SuccessMoment from '../../components/SuccessMoment';
import FloatingHearts from '../../components/FloatingHearts';
import { IconChat, IconHeart } from '../../components/icons/SvgIcon';
import { getDiscoverProfile, likeProfile } from '../../services/accountService';
import { fetchMe } from '../../services/authService';
import { startConversation } from '../../services/chatService';
import { getMyProfile } from '../../services/profileService';
import { ACCENT, INK, INK_MUTED } from '../../theme/brand';

const HEART_RED = '#FF2D55';

const Row = ({ label, value }) => {
  if (!value || (Array.isArray(value) && !value.length)) return null;
  const text = Array.isArray(value) ? value.join(', ') : String(value);
  return (
    <View style={styles.row}>
      <AppText style={styles.rowLabel}>{label}</AppText>
      <AppText style={styles.rowValue}>{text}</AppText>
    </View>
  );
};

const ProfileDetailScreen = ({ navigation, route }) => {
  const userId = route.params?.userId;
  const [profile, setProfile] = useState(route.params?.preview || null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [myAvatar, setMyAvatar] = useState(route.params?.myAvatar || null);
  const [errorText, setErrorText] = useState('');
  const [success, setSuccess] = useState({ visible: false, title: '', message: '' });
  const [floatHearts, setFloatHearts] = useState(false);
  const [me, setMe] = useState(null);
  const heartScale = useRef(new Animated.Value(1)).current;
  const openGreeting = Boolean(route.params?.openGreeting);

  const unverified = Boolean(
    me?.user && (!me.user.emailVerified || !me.user.faceVerified),
  );

  useEffect(() => {
    if (!openGreeting) return undefined;
    setSuccess({
      visible: true,
      title: 'Say hi',
      message: 'Like them from here — chat unlocks when you both match.',
    });
    return undefined;
  }, [openGreeting]);

  useEffect(() => {
    fetchMe()
      .then((data) => setMe(data))
      .catch(() => {});
  }, []);

  const goVerification = useCallback(() => {
    if (!me?.user?.emailVerified) {
      navigation.getParent()?.navigate('Auth', {
        screen: 'SignupWizard',
        params: { verifyOnly: true, draft: { email: me?.user?.email } },
      });
      return;
    }
    navigation.navigate('FaceVerify');
  }, [me?.user?.email, me?.user?.emailVerified, navigation]);

  useEffect(() => {
    let mounted = true;
    getMyProfile()
      .then((me) => {
        if (mounted) setMyAvatar(me?.photos?.[0] || null);
      })
      .catch(() => {});
    if (!userId) {
      setLoading(false);
      return undefined;
    }
    getDiscoverProfile(userId)
      .then((data) => {
        if (mounted) setProfile(data);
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

  const pulseHeart = () => {
    heartScale.setValue(0.35);
    Animated.sequence([
      Animated.spring(heartScale, { toValue: 1.25, friction: 4, useNativeDriver: true }),
      Animated.timing(heartScale, { toValue: 1, duration: 120, useNativeDriver: true }),
    ]).start();
  };

  const onLike = async () => {
    if (!userId || busy || profile?.likedByMe) return;
    if (unverified) {
      goVerification();
      return;
    }
    setBusy(true);
    pulseHeart();
    setFloatHearts(true);
    try {
      const result = await likeProfile(userId);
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

  const onChat = async () => {
    if (unverified) {
      goVerification();
      return;
    }
    if (!profile?.canChat) {
      setErrorText('Both of you must like each other before you can chat.');
      return;
    }
    setBusy(true);
    try {
      let conversationId = profile.conversationId;
      if (!conversationId) {
        const conversation = await startConversation(userId);
        conversationId = conversation?.id || conversation?._id;
      }
      navigation.navigate('Matches', {
        screen: 'Chat',
        params: {
          conversationId,
          threadId: conversationId,
          name: profile.name,
          avatar: profile.photos?.[0],
          otherAvatar: profile.photos?.[0],
          myAvatar,
        },
      });
    } catch (error) {
      const code = error?.response?.data?.data?.code;
      setToast({
        visible: true,
        title: 'Chat unavailable',
        message:
          code === 'MATCH_REQUIRED'
            ? 'Both of you must like each other first.'
            : error?.response?.data?.message || 'Try again.',
      });
    } finally {
      setBusy(false);
    }
  };

  const photos = profile?.photos?.length ? profile.photos : [];

  return (
    <InkScaffold title={profile?.name || 'Profile'} onBack={() => navigation.goBack()}>
      {unverified ? (
        <Pressable style={styles.verifyBanner} onPress={goVerification}>
          <AppText style={styles.verifyBannerText}>Update your verification</AppText>
          <AppText style={styles.verifyBannerCta}>
            {!me?.user?.emailVerified ? 'Verify email' : 'Verify face'}
          </AppText>
        </Pressable>
      ) : null}
      {loading && !profile ? (
        <ActivityIndicator color={ACCENT} style={{ marginTop: 40 }} />
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
            {photos.length ? (
              photos.map((uri) => <Image key={uri} source={{ uri }} style={styles.hero} />)
            ) : (
              <View style={[styles.hero, styles.heroEmpty]} />
            )}
          </ScrollView>

          <AppText style={styles.name}>
            {profile?.name || 'Member'}
            {profile?.age ? `, ${profile.age}` : ''}
          </AppText>
          <AppText style={styles.meta}>
            {[profile?.city, profile?.occupation].filter(Boolean).join(' · ') || 'Nearby'}
          </AppText>
          {profile?.faceVerified ? (
            <AppText style={styles.verified}>Face verified</AppText>
          ) : null}

          {profile?.bio ? (
            <View style={styles.block}>
              <AppText style={styles.blockTitle}>About</AppText>
              <AppText style={styles.blockBody}>{profile.bio}</AppText>
            </View>
          ) : null}
          {profile?.prompt ? (
            <View style={styles.block}>
              <AppText style={styles.blockTitle}>Prompt</AppText>
              <AppText style={styles.blockBody}>{profile.prompt}</AppText>
            </View>
          ) : null}

          <View style={styles.block}>
            <AppText style={styles.blockTitle}>Details</AppText>
            <Row label="Gender" value={profile?.gender} />
            <Row label="Looking for" value={profile?.interestedIn} />
            <Row label="Intention" value={profile?.intention} />
            <Row label="Height" value={profile?.height} />
            <Row label="Education" value={profile?.education} />
            <Row label="Job" value={profile?.occupation} />
            <Row label="Religion" value={profile?.religion} />
            <Row label="Languages" value={profile?.languages} />
            <Row label="Interests" value={profile?.interests} />
          </View>

          <AppText style={styles.chatNote}>
            {profile?.canChat
              ? 'You’re a match — chat is open for both of you.'
              : 'Chat unlocks only after you both like each other. Text messages only (no photos or documents).'}
          </AppText>
        </ScrollView>
      )}

      <FloatingHearts active={floatHearts} onDone={() => setFloatHearts(false)} />

      <View style={styles.footer}>
        <Pressable
          disabled={busy || profile?.likedByMe}
          onPress={onLike}
          style={({ pressed }) => [
            styles.actionBtn,
            styles.likeBtn,
            profile?.likedByMe && styles.likeBtnLiked,
            { opacity: busy || profile?.likedByMe ? 0.9 : pressed ? 0.88 : 1 },
          ]}
        >
          <Animated.View style={{ transform: [{ scale: heartScale }] }}>
            <IconHeart
              color={profile?.likedByMe || floatHearts ? HEART_RED : '#FFFFFF'}
              size={28}
              filled
            />
          </Animated.View>
          <AppText style={styles.likeLabel}>{profile?.likedByMe ? 'Liked' : 'Like'}</AppText>
        </Pressable>
        <Pressable
          disabled={busy}
          onPress={onChat}
          style={({ pressed }) => [
            styles.actionBtn,
            styles.chatBtn,
            !profile?.canChat && styles.chatBtnLocked,
            { opacity: pressed ? 0.88 : 1 },
          ]}
        >
          <IconChat color="#FFFFFF" size={24} />
          <AppText style={styles.chatLabel}>
            {profile?.canChat ? 'Chat' : 'Chat locked'}
          </AppText>
        </Pressable>
      </View>

      {errorText ? (
        <AppText align="center" style={{ color: '#E4574C', marginBottom: 8, paddingHorizontal: 16 }}>
          {errorText}
        </AppText>
      ) : null}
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
    </InkScaffold>
  );
};

const styles = StyleSheet.create({
  verifyBanner: {
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(0,171,187,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(0,171,187,0.35)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  verifyBannerText: { color: INK, fontSize: 13, fontWeight: '600', flex: 1 },
  verifyBannerCta: { color: ACCENT, fontSize: 13, fontWeight: '700', marginLeft: 8 },
  content: { paddingBottom: 110 },
  hero: { width: 340, height: 400, borderRadius: 16, backgroundColor: '#E8EEF0' },
  heroEmpty: { alignSelf: 'center' },
  name: { marginTop: 18, fontSize: 28, fontWeight: '700', color: INK },
  meta: { marginTop: 6, color: INK_MUTED, fontSize: 15 },
  verified: { marginTop: 8, color: ACCENT, fontWeight: '700', fontSize: 13 },
  block: {
    marginTop: 22,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(0,0,0,0.08)',
  },
  blockTitle: { fontSize: 16, fontWeight: '700', color: INK, marginBottom: 8 },
  blockBody: { fontSize: 15, lineHeight: 22, color: '#444' },
  row: { marginBottom: 10 },
  rowLabel: { fontSize: 12, color: INK_MUTED, marginBottom: 2 },
  rowValue: { fontSize: 15, color: INK, fontWeight: '500' },
  chatNote: { marginTop: 18, marginBottom: 8, color: INK_MUTED, fontSize: 13, lineHeight: 18 },
  footer: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 18,
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  likeBtn: {
    backgroundColor: ACCENT,
    borderWidth: 0,
  },
  likeBtnLiked: {
    backgroundColor: '#E8E8E8',
  },
  likeLabel: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  chatBtn: { backgroundColor: ACCENT },
  chatBtnLocked: { backgroundColor: '#9BB8BC' },
  chatLabel: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
});

export default ProfileDetailScreen;
