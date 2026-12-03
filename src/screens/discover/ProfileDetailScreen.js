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
import { IconChat, IconEmail, IconPremiumPlus, IconVerified } from '../../components/icons/SvgIcon';
import { getDiscoverProfile, likeProfile } from '../../services/accountService';
import { fetchMe } from '../../services/authService';
import { ACCENT, INK, INK_MUTED } from '../../theme/brand';
import { BrandFont } from '../../theme/fonts';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width: SCREEN_W } = Dimensions.get('window');
const PHOTO_H = Math.round((SCREEN_W - 32) * (5 / 4)); // Hinge 4:5

const normalizeBasics = (profile) => {
  const fromApi = Array.isArray(profile?.basics) ? profile.basics : [];
  const mapped = fromApi.map((item) => ({
    ...item,
    icon: item.icon === 'city' ? 'location' : item.icon,
  }));
  const has = (icon) => mapped.some((i) => i.icon === icon || (icon === 'location' && i.icon === 'city'));

  const extras = [
    !has('age') && profile?.age ? { icon: 'age', label: String(profile.age) } : null,
    !has('gender') && profile?.gender ? { icon: 'gender', label: profile.gender } : null,
    !has('location') && profile?.city ? { icon: 'location', label: profile.city } : null,
    !has('height') && profile?.height ? { icon: 'height', label: profile.height } : null,
    !has('job') && profile?.occupation ? { icon: 'job', label: profile.occupation } : null,
    !has('education') && profile?.education ? { icon: 'education', label: profile.education } : null,
    !has('intention') && profile?.intention ? { icon: 'intention', label: profile.intention } : null,
  ].filter(Boolean);

  const merged = [...mapped, ...extras];
  const pick = (icons) => merged.filter((i) => icons.includes(i.icon));
  const top = pick(['age', 'gender', 'location']);
  const rest = merged.filter((i) => !['age', 'gender', 'location', 'city'].includes(i.icon));
  return [...top, ...rest];
};

const normalizePrompts = (profile) => {
  if (profile?.prompts?.length) {
    return profile.prompts.filter(
      (p) => !/about me/i.test(String(p.prompt || '')) && String(p.answer || '') !== String(profile.bio || ''),
    );
  }
  return [
    profile?.prompt ? { prompt: 'Prompt', answer: profile.prompt } : null,
  ].filter(Boolean);
};

/** photo → bio → basics grid → prompts… */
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
    if (i === 0 && profile?.bio) {
      sections.push({ kind: 'bio', key: 'bio', text: profile.bio });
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
  const insets = useSafeAreaInsets();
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
      const result = await likeProfile(userId, {
        kind: likeTarget?.type === 'greeting' ? 'greeting' : 'like',
        photoIndex: likeTarget?.index,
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

  const canLikeItems = !profile?.likedByMe;
  const showPlus = Boolean(profile?.isPremium || profile?.isPopular);

  const needsEmail = Boolean(me?.user && !me.user.emailVerified);
  const needsFace = Boolean(me?.user && me.user.emailVerified && !me.user.faceVerified);

  return (
    <View style={styles.root}>
    <InkScaffold title="" onBack={() => navigation.goBack()}>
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
            if (section.kind === 'bio') {
              return (
                <View key={section.key} style={styles.bioCard}>
                  <AppText style={styles.bioCardLabel}>About me</AppText>
                  <AppText style={styles.bioCardBody}>{section.text}</AppText>
                </View>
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

      <Pressable
        onPress={() => {
          if (!profile?.canChat) {
            setErrorText('Chat unlocks when you both like each other.');
            return;
          }
          if (profile?.conversationId) {
            navigation.navigate('Matches', {
              screen: 'Chat',
              params: { conversationId: profile.conversationId },
            });
            return;
          }
          navigation.navigate('Matches');
        }}
        style={[
          styles.chatFab,
          { bottom: Math.max(insets.bottom, 12) + 16 },
          !profile?.canChat && styles.chatFabDisabled,
        ]}
        accessibilityLabel={profile?.canChat ? 'Open chat' : 'Chat locked until mutual like'}
      >
        <IconChat color="#FFFFFF" size={26} filled />
      </Pressable>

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

    {needsEmail || needsFace ? (
      <Pressable
        onPress={goVerification}
        style={[styles.emailFab, { top: Math.max(insets.top, 8) + 56 }]}
        accessibilityLabel={needsEmail ? 'Verify email' : 'Verify face'}
      >
        <IconEmail color="#FFFFFF" size={22} />
      </Pressable>
    ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  emailFab: {
    position: 'absolute',
    left: 16,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    zIndex: 40,
  },
  bioCard: {
    marginBottom: 16,
    padding: 18,
    borderRadius: 18,
    backgroundColor: '#F4FBFC',
    borderWidth: 1,
    borderColor: 'rgba(0,171,187,0.22)',
  },
  bioCardLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: ACCENT,
    marginBottom: 8,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    fontFamily: BrandFont.ui,
  },
  bioCardBody: {
    fontSize: 17,
    lineHeight: 26,
    color: INK,
    fontFamily: BrandFont.uiRegular,
  },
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
    paddingRight: 8,
  },
  name: {
    fontSize: 30,
    fontWeight: '600',
    color: INK,
    letterSpacing: -0.4,
    fontFamily: BrandFont.uiBold,
    lineHeight: 36,
  },
  badgeIcon: {
    marginTop: 2,
  },
  metaRow: {
    marginTop: 6,
    gap: 4,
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
  chatFab: {
    position: 'absolute',
    right: 18,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    zIndex: 20,
  },
  chatFabDisabled: {
    backgroundColor: '#B7B7B7',
    opacity: 0.85,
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
