import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import InkScaffold from '../../components/layout/InkScaffold';
import AppText from '../../components/AppText';
import SuccessMoment from '../../components/SuccessMoment';
import FloatingHearts from '../../components/FloatingHearts';
import ProfilePhotoBlock from '../../components/dating/ProfilePhotoBlock';
import ProfilePromptCard from '../../components/dating/ProfilePromptCard';
import ProfileBasicsCard from '../../components/dating/ProfileBasicsCard';
import PollPromptCard from '../../components/dating/PollPromptCard';
import VoicePromptCard from '../../components/dating/VoicePromptCard';
import LikeComposerSheet from '../../components/dating/LikeComposerSheet';
import LoadingSkeleton from '../../components/dating/LoadingSkeleton';
import { IconPremiumPlus, IconVerified } from '../../components/icons/SvgIcon';
import { getDiscoverProfile, likeProfile } from '../../services/accountService';
import { fetchMe } from '../../services/authService';
import { ACCENT, INK, INK_MUTED } from '../../theme/brand';
import { BrandFont } from '../../theme/fonts';

const { width: SCREEN_W } = Dimensions.get('window');
const PHOTO_H = Math.round((SCREEN_W - 32) * (5 / 4)); // Hinge 4:5

const normalizeBasics = (profile) => {
  if (profile?.basics?.length) {
    return profile.basics.map((item) => ({
      ...item,
      icon: item.icon === 'city' ? 'location' : item.icon,
    }));
  }
  return [
    profile?.age ? { icon: 'age', label: String(profile.age) } : null,
    profile?.height ? { icon: 'height', label: profile.height } : null,
    profile?.occupation ? { icon: 'job', label: profile.occupation } : null,
    profile?.education ? { icon: 'education', label: profile.education } : null,
    profile?.intention ? { icon: 'intention', label: profile.intention } : null,
    profile?.city ? { icon: 'location', label: profile.city } : null,
  ].filter(Boolean);
};

const normalizePrompts = (profile) => {
  if (profile?.prompts?.length) return profile.prompts;
  return [
    profile?.prompt ? { prompt: 'Prompt', answer: profile.prompt } : null,
    profile?.bio ? { prompt: 'About me', answer: profile.bio } : null,
  ].filter(Boolean);
};

/** Build Hinge-style sections: photo → prompt → photo → … with basics mid-scroll. */
const buildSections = (profile) => {
  const photos = profile?.photos?.length ? profile.photos : [];
  const prompts = normalizePrompts(profile);
  const basics = normalizeBasics(profile);
  const sections = [];
  const max = Math.max(photos.length, prompts.length, 1);

  for (let i = 0; i < max; i += 1) {
    if (photos[i]) {
      sections.push({ kind: 'photo', key: `photo-${i}`, uri: photos[i], index: i });
    }
    if (i === 0 && basics.length) {
      sections.push({ kind: 'basics', key: 'basics', items: basics });
    }
    if (i === 0 && profile?.poll?.options?.length) {
      sections.push({ kind: 'poll', key: 'poll', poll: profile.poll });
    }
    if (i === 0 && profile?.voicePrompt) {
      sections.push({
        kind: 'voice',
        key: 'voice',
        prompt: profile.voicePrompt,
      });
    }
    if (prompts[i]) {
      sections.push({
        kind: 'prompt',
        key: `prompt-${i}`,
        prompt: prompts[i].prompt,
        answer: prompts[i].answer,
      });
    }
  }

  return sections;
};

const ProfileDetailScreen = ({ navigation, route }) => {
  const userId = route.params?.userId;
  const [profile, setProfile] = useState(route.params?.preview || null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [success, setSuccess] = useState({ visible: false, title: '', message: '' });
  const [floatHearts, setFloatHearts] = useState(false);
  const [me, setMe] = useState(null);
  const [likeTarget, setLikeTarget] = useState(null);
  const openGreeting = Boolean(route.params?.openGreeting);

  const unverified = Boolean(
    me?.user && (!me.user.emailVerified || !me.user.faceVerified),
  );

  useEffect(() => {
    if (!openGreeting) return undefined;
    setSuccess({
      visible: true,
      title: 'Say hi',
      message: 'Like a photo or prompt — chat unlocks when you both match.',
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

  const sections = useMemo(() => buildSections(profile), [profile]);

  const openLike = useCallback(
    (item) => {
      if (!userId || profile?.likedByMe) return;
      if (unverified) {
        goVerification();
        return;
      }
      setLikeTarget({
        ...item,
        name: profile?.name || 'them',
      });
    },
    [goVerification, profile?.likedByMe, profile?.name, unverified, userId],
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
      // Backend like is profile-level today; comment kept for UX / future API.
      const result = await likeProfile(userId);
      void comment;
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

  const canLikeItems = !profile?.likedByMe;
  const showPlus = Boolean(profile?.isPremium || profile?.isPopular);

  return (
    <InkScaffold title="" onBack={() => navigation.goBack()}>
      {unverified ? (
        <Pressable style={styles.verifyBanner} onPress={goVerification}>
          <AppText style={styles.verifyBannerText}>Update your verification</AppText>
          <AppText style={styles.verifyBannerCta}>
            {!me?.user?.emailVerified ? 'Verify email' : 'Verify face'}
          </AppText>
        </Pressable>
      ) : null}

      {loading && !profile ? (
        <View style={styles.pad}>
          <LoadingSkeleton />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.headerBlock}>
            <View style={styles.nameRow}>
              <AppText style={styles.name}>
                {profile?.name || 'Member'}
              </AppText>
              {profile?.faceVerified ? (
                <View style={styles.badgeIcon} accessibilityLabel="Face verified">
                  <IconVerified color={ACCENT} size={20} />
                </View>
              ) : null}
              {showPlus ? (
                <View
                  style={styles.badgeIcon}
                  accessibilityLabel={
                    profile?.isPremium ? 'Premium member' : 'Popular profile'
                  }
                >
                  <IconPremiumPlus color={ACCENT} size={20} />
                </View>
              ) : null}
            </View>
            <View style={styles.metaRow}>
              {profile?.faceVerified ? (
                <AppText style={styles.badge}>Face verified</AppText>
              ) : null}
              {profile?.isPremium ? (
                <AppText style={styles.badge}>Premium</AppText>
              ) : null}
              <AppText style={styles.meta}>
                {[profile?.active || 'Active recently', profile?.city].filter(Boolean).join(' · ')}
              </AppText>
            </View>
          </View>

          {sections.map((section) => {
            if (section.kind === 'photo') {
              return (
                <ProfilePhotoBlock
                  key={section.key}
                  uri={section.uri}
                  height={PHOTO_H}
                  onLike={
                    canLikeItems
                      ? () =>
                          openLike({
                            type: 'photo',
                            uri: section.uri,
                            index: section.index,
                          })
                      : undefined
                  }
                />
              );
            }
            if (section.kind === 'prompt') {
              return (
                <ProfilePromptCard
                  key={section.key}
                  prompt={section.prompt}
                  answer={section.answer}
                  onLike={
                    canLikeItems
                      ? () =>
                          openLike({
                            type: 'prompt',
                            prompt: section.prompt,
                            answer: section.answer,
                          })
                      : undefined
                  }
                />
              );
            }
            if (section.kind === 'basics') {
              return <ProfileBasicsCard key={section.key} items={section.items} />;
            }
            if (section.kind === 'poll') {
              return (
                <PollPromptCard
                  key={section.key}
                  prompt={section.poll.prompt}
                  options={section.poll.options}
                  onLikeOption={
                    canLikeItems
                      ? (option) =>
                          openLike({
                            type: 'poll',
                            prompt: section.poll.prompt,
                            answer: option.label,
                          })
                      : undefined
                  }
                />
              );
            }
            if (section.kind === 'voice') {
              return (
                <VoicePromptCard
                  key={section.key}
                  prompt={section.prompt}
                  onLike={
                    canLikeItems
                      ? () => openLike({ type: 'voice', prompt: section.prompt })
                      : undefined
                  }
                />
              );
            }
            return null;
          })}

          {(profile?.interests?.length || profile?.languages?.length) ? (
            <View style={styles.extraBlock}>
              {profile?.interests?.length ? (
                <>
                  <AppText style={styles.extraTitle}>Interests</AppText>
                  <AppText style={styles.extraBody}>{profile.interests.join(', ')}</AppText>
                </>
              ) : null}
              {profile?.languages?.length ? (
                <>
                  <AppText style={[styles.extraTitle, { marginTop: 14 }]}>Languages</AppText>
                  <AppText style={styles.extraBody}>{profile.languages.join(', ')}</AppText>
                </>
              ) : null}
            </View>
          ) : null}

          <AppText style={styles.chatNote}>
            {profile?.canChat
              ? 'You’re a match — chat is open for both of you.'
              : 'Tap a heart on a photo or prompt to like with a note. Chat unlocks when you both like each other.'}
          </AppText>
        </ScrollView>
      )}

      <FloatingHearts active={floatHearts} onDone={() => setFloatHearts(false)} />

      {errorText ? (
        <AppText align="center" style={styles.error}>
          {errorText}
        </AppText>
      ) : null}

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
  pad: { paddingHorizontal: 16, paddingTop: 8 },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  headerBlock: {
    marginBottom: 16,
    paddingTop: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  name: {
    fontSize: 32,
    fontWeight: '600',
    color: INK,
    letterSpacing: -0.4,
    fontFamily: BrandFont.uiBold,
  },
  badgeIcon: {
    marginTop: 4,
  },
  metaRow: {
    marginTop: 8,
    gap: 6,
  },
  badge: {
    color: ACCENT,
    fontWeight: '700',
    fontSize: 13,
  },
  meta: {
    color: INK_MUTED,
    fontSize: 14,
  },
  extraBlock: {
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
    backgroundColor: '#FFFFFF',
  },
  extraTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: INK_MUTED,
    marginBottom: 6,
  },
  extraBody: {
    fontSize: 16,
    lineHeight: 22,
    color: INK,
  },
  chatNote: {
    marginTop: 4,
    marginBottom: 8,
    color: INK_MUTED,
    fontSize: 13,
    lineHeight: 18,
  },
  error: { color: '#E4574C', marginBottom: 8, paddingHorizontal: 16 },
});

export default ProfileDetailScreen;
