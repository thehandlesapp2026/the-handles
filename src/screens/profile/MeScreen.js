import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Image,
  PanResponder,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import InkScaffold from '../../components/layout/InkScaffold';
import AppLoader from '../../components/AppLoader';
import AppText from '../../components/AppText';
import { CANVAS, INK, INK_LINE, INK_MUTED, ACCENT } from '../../theme/brand';
import { fetchMe } from '../../services/authService';
import {
  createShareLink,
  getMyProfileBundle,
  updateMyProfile,
} from '../../services/profileService';
import InterestPicker from '../../components/onboarding/InterestPicker';
import HandlesLockup from '../../components/onboarding/HandlesLockup';
import ProfileShowcase from '../../components/dating/ProfileShowcase';
import BoostPurchaseSheet from '../../components/subscription/BoostPurchaseSheet';
import { showSuccessMoment } from '../../components/SuccessHost';
import {
  IconBolt,
  IconEmail,
  IconHeart,
  IconSearch,
  IconVerified,
} from '../../components/icons/SvgIcon';
import { getSubscriptionMe } from '../../services/accountService';
import { getMyPhoto, profilePhotoUri, setMyPhoto } from '../../services/myPhoto';
import {
  GENDER_OPTIONS,
  LANGUAGE_OPTIONS,
  MEET_OPTIONS,
  PRONOUN_OPTIONS,
  MAX_INTERESTS,
  RELIGION_OPTIONS,
  SEXUALITY_OPTIONS,
} from '../../data/onboardingOptions';
import { BrandFont } from '../../theme/fonts';
import { showAppAlert } from '../../components/AppAlertHost';
import {
  getDiscoverHintsPref,
  setDiscoverHintsPref,
} from '../../services/discoverHints';
import ProfileEditMedia from '../../components/profile/ProfileEditMedia';

const ageFromBirthday = (birthday) => {
  if (!birthday) return null;
  const ms = Date.now() - new Date(birthday).getTime();
  if (Number.isNaN(ms)) return null;
  return Math.max(18, Math.floor(ms / (365.25 * 24 * 60 * 60 * 1000)));
};

const emptySlots = [null, null, null, null, null, null];
const TABS = [
  { id: 'getmore', label: 'Get more' },
  { id: 'safety', label: 'Safety' },
  { id: 'myprofile', label: 'My profile' },
];

const PREFERENCE_CHOICES = ['Yes', 'Sometimes', 'No', 'Prefer not to say'];
const INTENTION_CHOICES = [
  'Life partner',
  'Long-term relationship',
  'Short - term',
  'Figuring it out',
  'New friends',
];

const defaultDraft = () => ({
  bio: '',
  name: '',
  birthday: '',
  gender: '',
  pronouns: '',
  sexuality: '',
  height: '',
  city: '',
  intention: '',
  occupation: '',
  education: '',
  drinking: '',
  smoking: '',
  religion: '',
  interests: [],
  languages: [],
  interestedIn: [],
});

const SectionHeader = ({ title, onSave, saving, disabled }) => (
  <View style={styles.sectionHead}>
    <AppText variant="label" color={INK_MUTED}>
      {title}
    </AppText>
    {onSave ? (
      <Pressable
        onPress={onSave}
        disabled={disabled || saving}
        style={({ pressed }) => [
          styles.saveBtn,
          (disabled || saving) && styles.saveBtnDisabled,
          pressed && !disabled && !saving && { opacity: 0.85 },
        ]}
      >
        {saving ? (
          <AppLoader size="small" style={{ padding: 0 }} />
        ) : (
          <AppText variant="caption" color={ACCENT} style={styles.saveBtnText}>
            Save
          </AppText>
        )}
      </Pressable>
    ) : null}
  </View>
);

const SaveFeedback = ({ state }) => {
  if (!state?.error && !state?.success) return null;
  return (
    <AppText
      variant="caption"
      color={state.error ? '#E4574C' : ACCENT}
      style={styles.feedback}
    >
      {state.error || state.success}
    </AppText>
  );
};

const ChoiceChips = ({ choices, value, onChange, multi = false, allowAdd = false }) => {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const base = Array.isArray(choices) ? choices : [];
  const extra =
    multi && Array.isArray(value)
      ? value.filter((v) => !base.some((item) => (typeof item === 'string' ? item : item.id) === v))
      : [];
  const all = [...base, ...extra.map((id) => ({ id, label: id }))];

  const commitAdd = () => {
    const next = draft.trim();
    if (!next) {
      setAdding(false);
      return;
    }
    const set = new Set(Array.isArray(value) ? value : []);
    set.add(next);
    onChange([...set]);
    setDraft('');
    setAdding(false);
  };

  return (
    <View style={styles.chipRow}>
      {all.map((item) => {
        const id = typeof item === 'string' ? item : item.id;
        const label = typeof item === 'string' ? item : item.label;
        const active = multi
          ? Array.isArray(value) && value.includes(id)
          : value === id;
        return (
          <Pressable
            key={id}
            onPress={() => {
              if (multi) {
                const set = new Set(Array.isArray(value) ? value : []);
                if (set.has(id)) set.delete(id);
                else set.add(id);
                onChange([...set]);
              } else {
                onChange(active ? '' : id);
              }
            }}
            style={[styles.chip, active && styles.chipOn]}
          >
            <AppText color={active ? CANVAS : INK} style={styles.chipText}>
              {label}
            </AppText>
          </Pressable>
        );
      })}
      {allowAdd && multi ? (
        adding ? (
          <View style={styles.chipAddField}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Your talent"
              placeholderTextColor="rgba(95,95,95,0.35)"
              autoFocus
              maxLength={24}
              onSubmitEditing={commitAdd}
              style={styles.chipAddInput}
            />
            <Pressable onPress={commitAdd} style={styles.chipAddConfirm}>
              <AppText style={styles.chipAddConfirmText}>Add</AppText>
            </Pressable>
          </View>
        ) : (
          <Pressable onPress={() => setAdding(true)} style={styles.chipAdd}>
            <AppText style={styles.chipAddText}>+ Add</AppText>
          </Pressable>
        )
      ) : null}
    </View>
  );
};

const LabeledField = ({ label, value, onChangeText, placeholder, multiline }) => (
  <View style={styles.fieldBlock}>
    <AppText variant="caption" color={INK_MUTED} style={styles.fieldLabel}>
      {label}
    </AppText>
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={INK_MUTED}
      multiline={multiline}
      selectionColor={ACCENT}
      style={[styles.fieldInput, multiline && styles.fieldInputMulti]}
    />
  </View>
);

const FeatureRow = ({ icon, title, subtitle, badge, onPress }) => (
  <Pressable onPress={onPress} style={({ pressed }) => [styles.featureRow, pressed && { opacity: 0.85 }]}>
    <View style={styles.featureIconWrap}>
      {icon}
      {badge != null ? (
        <View style={styles.featureBadge}>
          <AppText style={styles.featureBadgeText}>{badge}</AppText>
        </View>
      ) : null}
    </View>
    <View style={styles.featureCopy}>
      <AppText style={styles.featureTitle}>{title}</AppText>
      <AppText style={styles.featureSub}>{subtitle}</AppText>
    </View>
  </Pressable>
);

const MeScreen = ({ navigation }) => {
  const [tab, setTab] = useState('getmore');
  const tabRef = useRef(tab);
  tabRef.current = tab;
  const swipeTabs = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 18 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.5,
      onPanResponderRelease: (_, gesture) => {
        const index = TABS.findIndex((row) => row.id === tabRef.current);
        if (index < 0) return;
        if (gesture.dx < -48 && index < TABS.length - 1) {
          setTab(TABS[index + 1].id);
        } else if (gesture.dx > 48 && index > 0) {
          setTab(TABS[index - 1].id);
        }
      },
      onPanResponderTerminationRequest: () => true,
    }),
  ).current;
  const [profileMode, setProfileMode] = useState('Edit');
  const [faceVerified, setFaceVerified] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [photos, setPhotos] = useState(() => {
    const keep = getMyPhoto();
    if (!keep) return emptySlots;
    const next = [...emptySlots];
    next[0] = keep;
    return next;
  });
  const [avatarUri, setAvatarUri] = useState(() => getMyPhoto() || '');
  const [draft, setDraft] = useState(defaultDraft);
  const [saveState, setSaveState] = useState({});
  const [membership, setMembership] = useState(null);
  const [boostCredits, setBoostCredits] = useState(0);
  const [boostSheetOpen, setBoostSheetOpen] = useState(false);
  const [shareBusy, setShareBusy] = useState(false);
  const [discoverHints, setDiscoverHints] = useState(true);
  const [profileMedia, setProfileMedia] = useState({
    videoUrl: '',
    videoPoster: '',
    voiceUrl: '',
    voiceDuration: 0,
    voiceTitle: '',
  });
  const patchDraft = (key, value) => setDraft((d) => ({ ...d, [key]: value }));

  const applyProfile = (profile) => {
    const list = Array.isArray(profile?.photos) ? profile.photos.filter(Boolean) : [];
    const next = [...emptySlots];
    list.slice(0, emptySlots.length).forEach((uri, i) => {
      next[i] = uri;
    });
    const shown = profilePhotoUri(profile) || list[0] || getMyPhoto() || '';
    if (!next[0] && shown) next[0] = shown;
    setPhotos(next);
    setAvatarUri(shown);
    if (shown) setMyPhoto(shown);
    setDraft({
      bio: profile?.bio || '',
      name: profile?.name || '',
      birthday: profile?.birthday || '',
      gender: profile?.gender || '',
      pronouns: profile?.pronouns || '',
      sexuality: profile?.sexuality || '',
      height: profile?.height || '',
      city: profile?.city || '',
      intention: profile?.intention || '',
      occupation: profile?.occupation || '',
      education: profile?.education || '',
      drinking: profile?.drinking || '',
      smoking: profile?.smoking || '',
      religion: profile?.religion || '',
      interests: Array.isArray(profile?.interests) ? profile.interests : [],
      languages: Array.isArray(profile?.languages) ? profile.languages : [],
      interestedIn: Array.isArray(profile?.interestedIn) ? profile.interestedIn : [],
    });
    setProfileMedia({
      videoUrl: profile?.profileVideoUrl || profile?.videoUrl || '',
      videoPoster: profile?.profileVideoPosterUrl || profile?.videoPoster || '',
      voiceUrl: profile?.voicePromptUrl || '',
      voiceDuration: Number(profile?.voicePromptDuration) || 0,
      voiceTitle: profile?.voicePromptTitle || '',
    });
  };

  const profileAge = useMemo(() => ageFromBirthday(draft.birthday), [draft.birthday]);
  const primaryPhoto = avatarUri || photos.find(Boolean) || null;

  const completion = useMemo(() => {
    const checks = [
      Boolean(draft.name),
      Boolean(draft.birthday),
      Boolean(draft.gender),
      Boolean(draft.city),
      Boolean(draft.bio),
      Boolean(draft.intention),
      (draft.interests || []).length > 0,
      photos.filter(Boolean).length >= 1,
      photos.filter(Boolean).length >= 3,
      faceVerified,
      Boolean(profileMedia.voiceUrl),
      Boolean(profileMedia.videoUrl),
    ];
    const done = checks.filter(Boolean).length;
    return Math.round((done / checks.length) * 100);
  }, [draft, faceVerified, photos, profileMedia]);

  const reload = useCallback(async () => {
    const [me, bundle, sub] = await Promise.all([
      fetchMe().catch(() => null),
      getMyProfileBundle().catch(() => null),
      getSubscriptionMe().catch(() => null),
    ]);
    if (me?.user) {
      setFaceVerified(Boolean(me.user.faceVerified || bundle?.profile?.faceVerified));
      setEmailVerified(Boolean(me.user.emailVerified));
      setUserEmail(String(me.user.email || '').trim());
    }
    if (bundle?.profile) applyProfile(bundle.profile);
    if (bundle?.membership) setMembership(bundle.membership);
    setBoostCredits(Math.max(0, Number(sub?.boost?.credits) || 0));
  }, []);

  const hasEmail = Boolean(userEmail);
  const needsEmailVerify = !emailVerified;

  const openEmailVerify = useCallback(() => {
    navigation.navigate('VerifyRequired', { email: userEmail || undefined });
  }, [navigation, userEmail]);

  const showEditEmailVerify = needsEmailVerify;

  const onShareProfile = async () => {
    setShareBusy(true);
    try {
      const share = await createShareLink();
      await Share.share({
        message:
          share?.message ||
          `Check out my profile on Handles 💚\nLet's connect!\n${share?.url || ''}`,
        url: share?.url,
        title: 'Share my Handles profile',
      });
    } catch (error) {
      showAppAlert('Share unavailable', error?.response?.data?.message || 'Try again later.');
    } finally {
      setShareBusy(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      reload();
      getDiscoverHintsPref().then(setDiscoverHints);
    }, [reload]),
  );

  const runSave = async (key, payloadOrFn) => {
    setSaveState((s) => ({ ...s, [key]: { loading: true, error: '', success: '' } }));
    try {
      if (typeof payloadOrFn === 'function') {
        await payloadOrFn();
      } else {
        await updateMyProfile(payloadOrFn);
      }
      await reload();
      setSaveState((s) => ({
        ...s,
        [key]: { loading: false, error: '', success: 'Saved' },
      }));
      setTimeout(() => {
        setSaveState((s) => ({
          ...s,
          [key]: { ...s[key], success: '' },
        }));
      }, 2500);
    } catch (error) {
      const message =
        error?.response?.data?.message || error?.message || 'Could not save. Try again.';
      setSaveState((s) => ({
        ...s,
        [key]: { loading: false, error: message, success: '' },
      }));
    }
  };

  const section = (key) => saveState[key] || { loading: false, error: '', success: '' };

  const renderGetMore = () => (
    <View>
      <Pressable
        style={styles.offerCard}
        onPress={() => navigation.navigate('Subscription')}
      >
        <AppText style={styles.offerEyebrow}>Handles Premium</AppText>
        <AppText style={styles.offerTitle}>
          {membership?.eligible
            ? `${membership.planName || 'Premium'} is active`
            : membership?.status === 'cancelled'
              ? `${membership.planName || 'Elite'} is cancelled`
              : 'Make meaningful connections with Handles Premium'}
        </AppText>
        <AppText style={styles.offerBody}>
          {membership?.eligible
            ? 'Manage your plan, Boosts, and renewals anytime.'
            : membership?.status === 'cancelled'
              ? 'Your Elite plan is cancelled. Renew to see who likes you and unlock Elite features.'
              : 'See who likes you, send more likes, and stand out in Discover.'}
        </AppText>
        <View style={styles.offerBtn}>
          <AppText style={styles.offerBtnText}>
            {membership?.eligible ? 'Manage plan' : 'View Elite plans'}
          </AppText>
        </View>
      </Pressable>

      <FeatureRow
        icon={<IconBolt color={ACCENT} size={26} />}
        title="Boost"
        subtitle="Get your profile seen by more people"
        badge={boostCredits}
        onPress={() => setBoostSheetOpen(true)}
      />

      <Pressable
        style={styles.signalsRow}
        onPress={() => {
          const parent = navigation.getParent();
          if (parent) parent.navigate('Likes');
          else navigation.navigate('Subscription');
        }}
      >
        <View style={styles.signalsIcon}>
          <IconHeart color={ACCENT} size={18} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText style={styles.featureTitle}>Check your likes</AppText>
          <AppText style={styles.featureSub}>See who’s already interested in you</AppText>
        </View>
        <AppText style={styles.chevron}>›</AppText>
      </Pressable>
    </View>
  );

  const renderSafety = () => (
    <View style={styles.safetyBlock}>
      <AppText style={styles.safetyTitle}>Stay in control</AppText>
      <AppText style={styles.safetyBody}>
        Safety tools and privacy controls for your Handles account.
      </AppText>

      <Pressable
        style={styles.safetyItem}
        onPress={() => navigation.navigate('FaceVerify')}
      >
        <View style={styles.safetyItemInner}>
          <View style={{ flex: 1 }}>
            <AppText style={styles.featureTitle}>
              {faceVerified ? 'Face verified' : 'Verify your face'}
            </AppText>
            <AppText style={styles.featureSub}>
              {faceVerified
                ? 'You’re verified — tap to review'
                : 'Build trust with a quick face check'}
            </AppText>
          </View>
          {faceVerified ? (
            <IconVerified color={ACCENT} size={22} />
          ) : (
            <AppText style={styles.chevron}>›</AppText>
          )}
        </View>
      </Pressable>

      <Pressable
        style={styles.safetyItem}
        onPress={() => navigation.navigate('Settings')}
      >
        <AppText style={styles.featureTitle}>Blocked users</AppText>
        <AppText style={styles.featureSub}>Review and unblock people you’ve blocked</AppText>
      </Pressable>

      <View style={[styles.safetyItem, styles.safetyItemInner]}>
        <View style={{ flex: 1 }}>
          <AppText style={styles.featureTitle}>Gesture tutorial</AppText>
          <AppText style={styles.featureSub}>
            Show swipe and tap tips when you open Discover. Turn this off if you do not want to see them.
          </AppText>
        </View>
        <Switch
          value={discoverHints}
          onValueChange={(value) => {
            setDiscoverHints(value);
            setDiscoverHintsPref(value);
          }}
          trackColor={{ false: INK_LINE, true: 'rgba(0,171,187,0.45)' }}
          thumbColor={discoverHints ? ACCENT : '#f4f4f4'}
        />
      </View>

      <Pressable
        style={styles.safetyItem}
        onPress={() => navigation.navigate('Settings')}
      >
        <AppText style={styles.featureTitle}>Privacy settings</AppText>
        <AppText style={styles.featureSub}>Visibility, pause profile, and preview controls</AppText>
      </Pressable>

      <Pressable
        style={styles.safetyItem}
        onPress={() => navigation.navigate('Settings')}
      >
        <AppText style={styles.featureTitle}>Account security</AppText>
        <AppText style={styles.featureSub}>Password, email, and account deletion</AppText>
      </Pressable>

      <Pressable
        style={styles.safetyItem}
        onPress={onShareProfile}
        disabled={shareBusy}
      >
        <AppText style={styles.featureTitle}>
          {shareBusy ? 'Preparing link…' : 'Share your profile'}
        </AppText>
        <AppText style={styles.featureSub}>Send a private link to someone you trust</AppText>
      </Pressable>

      <Pressable
        style={styles.safetyItem}
        onPress={() => navigation.navigate('LegalDocument', { doc: 'terms' })}
      >
        <AppText style={styles.featureTitle}>Terms & conditions</AppText>
        <AppText style={styles.featureSub}>Rules for using Handles, including 18+ eligibility</AppText>
      </Pressable>

      <Pressable
        style={styles.safetyItem}
        onPress={() => navigation.navigate('LegalDocument', { doc: 'privacy' })}
      >
        <AppText style={styles.featureTitle}>Privacy policy</AppText>
        <AppText style={styles.featureSub}>How we collect, use, and protect your information</AppText>
      </Pressable>
    </View>
  );

  const renderMyProfileEdit = () => (
    <>
      {showEditEmailVerify ? (
        <Pressable
          onPress={openEmailVerify}
          style={({ pressed }) => [
            styles.editEmailCard,
            pressed && { opacity: 0.9 },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Verify email"
        >
          <View style={styles.editEmailIcon}>
            <IconEmail color={INK_MUTED} size={22} />
          </View>
          <View style={styles.editEmailCopy}>
            <AppText style={styles.featureTitle}>Verify your email</AppText>
            <AppText style={styles.featureSub} numberOfLines={2}>
              {hasEmail
                ? userEmail
                : 'Add your email to like profiles and unlock Matches'}
            </AppText>
          </View>
          <AppText style={styles.chevron}>›</AppText>
        </Pressable>
      ) : null}

      <AppText variant="label" color={INK_MUTED} style={styles.hingeSection}>
        PHOTOS
      </AppText>
      <Pressable onPress={() => navigation.navigate('PhotoUpload')} style={styles.uploadCue}>
        <AppText color={ACCENT} style={styles.uploadCueText}>
          Upload or reorder photos (up to 6)
        </AppText>
      </Pressable>
      <View style={styles.gridHinge}>
        {photos.map((uri, index) => (
          <Pressable
            key={`photo-${index}`}
            onPress={() => navigation.navigate('PhotoUpload')}
            style={styles.tileHinge}
          >
            {uri ? (
              <Image source={{ uri }} style={styles.tileImage} />
            ) : (
              <AppText color={INK_MUTED} align="center">
                +
              </AppText>
            )}
          </Pressable>
        ))}
      </View>

      <ProfileEditMedia
        {...profileMedia}
        profilePhotoUrl={primaryPhoto}
        onProfileUpdated={(profile) => {
          if (profile) applyProfile(profile);
        }}
      />

      <SectionHeader
        title="About me"
        onSave={() => runSave('answers', { bio: draft.bio })}
        saving={section('answers').loading}
      />
      <SaveFeedback state={section('answers')} />
      <TextInput
        value={draft.bio}
        onChangeText={(v) => patchDraft('bio', v)}
        placeholder="A short intro about you…"
        placeholderTextColor={INK_MUTED}
        multiline
        selectionColor={ACCENT}
        style={styles.bioInput}
      />

      <SectionHeader
        title="Basics"
        onSave={() =>
          runSave('basics', {
            name: draft.name,
            birthday: draft.birthday,
            gender: draft.gender,
            pronouns: draft.pronouns,
            sexuality: draft.sexuality,
            height: draft.height,
            city: draft.city,
            intention: draft.intention,
            occupation: draft.occupation,
            education: draft.education,
            interestedIn: draft.interestedIn,
          })
        }
        saving={section('basics').loading}
      />
      <SaveFeedback state={section('basics')} />
      <LabeledField
        label="Name"
        value={draft.name}
        onChangeText={(v) => patchDraft('name', v)}
        placeholder="First name"
      />
      <LabeledField
        label="Birthday"
        value={draft.birthday}
        onChangeText={(v) => patchDraft('birthday', v)}
        placeholder="YYYY-MM-DD"
      />
      <AppText variant="caption" color={INK_MUTED} style={styles.subLabel}>
        Gender
      </AppText>
      <ChoiceChips
        choices={GENDER_OPTIONS}
        value={draft.gender}
        onChange={(v) => patchDraft('gender', v)}
      />
      <AppText variant="caption" color={INK_MUTED} style={styles.subLabel}>
        Pronouns
      </AppText>
      <ChoiceChips
        choices={PRONOUN_OPTIONS}
        value={draft.pronouns}
        onChange={(v) => patchDraft('pronouns', v)}
      />
      <AppText variant="caption" color={INK_MUTED} style={styles.subLabel}>
        Sexual orientation
      </AppText>
      <ChoiceChips
        choices={SEXUALITY_OPTIONS}
        value={draft.sexuality}
        onChange={(v) => patchDraft('sexuality', v)}
      />
      <LabeledField
        label="Height"
        value={draft.height}
        onChangeText={(v) => patchDraft('height', v)}
        placeholder={`5'8" or 173 cm`}
      />
      <LabeledField
        label="City"
        value={draft.city}
        onChangeText={(v) => patchDraft('city', v)}
        placeholder="Your city"
      />
      <AppText variant="caption" color={INK_MUTED} style={styles.subLabel}>
        Who you want to meet
      </AppText>
      <ChoiceChips
        choices={MEET_OPTIONS}
        value={draft.interestedIn}
        onChange={(v) => patchDraft('interestedIn', v)}
        multi
      />
      <AppText variant="caption" color={INK_MUTED} style={styles.subLabel}>
        Intention
      </AppText>
      <ChoiceChips
        choices={INTENTION_CHOICES}
        value={draft.intention}
        onChange={(v) => patchDraft('intention', v)}
      />
      <LabeledField
        label="Occupation"
        value={draft.occupation}
        onChangeText={(v) => patchDraft('occupation', v)}
        placeholder="What you do"
      />
      <LabeledField
        label="Education"
        value={draft.education}
        onChangeText={(v) => patchDraft('education', v)}
        placeholder="School or university"
      />

      <SectionHeader
        title="Drinking, smoking & religion"
        onSave={() =>
          runSave('preferences', {
            drinking: draft.drinking,
            smoking: draft.smoking,
            religion: draft.religion,
          })
        }
        saving={section('preferences').loading}
      />
      <SaveFeedback state={section('preferences')} />
      <AppText variant="caption" color={INK_MUTED} style={styles.subLabel}>
        Drinking
      </AppText>
      <ChoiceChips
        choices={PREFERENCE_CHOICES}
        value={draft.drinking}
        onChange={(v) => patchDraft('drinking', v)}
      />
      <AppText variant="caption" color={INK_MUTED} style={styles.subLabel}>
        Smoking
      </AppText>
      <ChoiceChips
        choices={PREFERENCE_CHOICES}
        value={draft.smoking}
        onChange={(v) => patchDraft('smoking', v)}
      />
      <AppText variant="caption" color={INK_MUTED} style={styles.subLabel}>
        Religion
      </AppText>
      <ChoiceChips
        choices={RELIGION_OPTIONS}
        value={draft.religion}
        onChange={(v) => patchDraft('religion', v)}
      />

      <SectionHeader
        title="Interests"
        onSave={() => runSave('interests', { interests: draft.interests })}
        saving={section('interests').loading}
      />
      <SaveFeedback state={section('interests')} />
      <InterestPicker
        selected={draft.interests}
        onToggle={(item) => {
          const set = new Set(Array.isArray(draft.interests) ? draft.interests : []);
          if (set.has(item)) set.delete(item);
          else if (set.size < MAX_INTERESTS) set.add(item);
          patchDraft('interests', [...set]);
        }}
        onAddCustom={(item) => {
          const set = new Set(Array.isArray(draft.interests) ? draft.interests : []);
          if (set.size < MAX_INTERESTS) set.add(item);
          patchDraft('interests', [...set]);
        }}
      />

      <SectionHeader
        title="Languages"
        onSave={() => runSave('languages', { languages: draft.languages })}
        saving={section('languages').loading}
      />
      <SaveFeedback state={section('languages')} />
      <ChoiceChips
        choices={LANGUAGE_OPTIONS}
        value={draft.languages}
        onChange={(v) => patchDraft('languages', v)}
        multi
      />
    </>
  );

  const renderMyProfile = () => (
    <View>
      <View style={styles.profileToggle}>
        {['Edit', 'View'].map((item) => (
          <Pressable
            key={item}
            onPress={() => setProfileMode(item)}
            style={styles.profileToggleItem}
          >
            <AppText
              color={profileMode === item ? ACCENT : INK_MUTED}
              style={profileMode === item && styles.toggleOn}
            >
              {item}
            </AppText>
            {profileMode === item ? <View style={styles.toggleBar} /> : null}
          </Pressable>
        ))}
      </View>

      <AppText color={INK_MUTED} style={styles.completion}>
        Profile {completion}% complete
      </AppText>

      {profileMode === 'View' ? (
        <ProfileShowcase
          profile={{
            name: draft.name,
            birthday: draft.birthday,
            age: profileAge,
            city: draft.city,
            gender: draft.gender,
            height: draft.height,
            occupation: draft.occupation,
            education: draft.education,
            intention: draft.intention,
            religion: draft.religion,
            pronouns: draft.pronouns,
            sexuality: draft.sexuality,
            drinking: draft.drinking,
            smoking: draft.smoking,
            bio: draft.bio,
            interests: draft.interests,
            languages: draft.languages,
            photos: photos.filter(Boolean),
            profileVideoUrl: profileMedia.videoUrl,
            profileVideoPosterUrl: profileMedia.videoPoster,
            videoUrl: profileMedia.videoUrl,
            videoPoster: profileMedia.videoPoster,
            voicePromptUrl: profileMedia.voiceUrl,
            voicePromptDuration: profileMedia.voiceDuration,
            voicePromptTitle: profileMedia.voiceTitle,
            faceVerified,
            active: 'Active recently',
          }}
          matchPercent={null}
          showHeart={false}
          pagePad={24}
        />
      ) : (
        renderMyProfileEdit()
      )}
    </View>
  );

  return (
    <InkScaffold title="">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        {...swipeTabs.panHandlers}
      >
        <View style={styles.topBar}>
          <HandlesLockup size="header" />
          <View style={styles.topActions}>
            <Pressable
              onPress={() => navigation.navigate('Filters')}
              hitSlop={10}
              style={styles.topIconBtn}
              accessibilityLabel="Discovery preferences"
            >
              <IconSearch color={INK} size={20} />
            </Pressable>
            <Pressable
              onPress={() => navigation.navigate('Settings')}
              hitSlop={10}
              style={styles.topIconBtn}
              accessibilityLabel="Settings"
            >
              <AppText style={styles.settingsGlyph}>⚙</AppText>
            </Pressable>
          </View>
        </View>

        <View style={styles.hero}>
          <Pressable
            onPress={() => navigation.navigate('PhotoUpload')}
            style={styles.avatarWrap}
            accessibilityLabel="Edit photos"
          >
            {primaryPhoto ? (
              <Image
                key={primaryPhoto}
                source={{ uri: primaryPhoto }}
                style={styles.avatar}
              />
            ) : (
              <View style={[styles.avatar, styles.avatarEmpty]}>
                <AppText color={INK_MUTED}>+</AppText>
              </View>
            )}
            <View style={styles.editBadge}>
              <AppText style={styles.editBadgeText}>✎</AppText>
            </View>
          </Pressable>

          <View style={styles.nameRow}>
            <AppText style={styles.name}>
              {draft.name || 'Your name'}
              {profileAge != null ? `, ${profileAge}` : ''}
            </AppText>
            {faceVerified ? (
              <IconVerified color={ACCENT} size={20} />
            ) : null}
          </View>
        </View>

        <View style={styles.tabs}>
          {TABS.map((item) => {
            const active = tab === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => setTab(item.id)}
                style={styles.tabItem}
              >
                <AppText style={[styles.tabLabel, active && styles.tabLabelOn]}>
                  {item.label}
                </AppText>
                {active ? <View style={styles.tabUnderline} /> : null}
              </Pressable>
            );
          })}
        </View>

        {tab === 'getmore'
          ? renderGetMore()
          : tab === 'safety'
            ? renderSafety()
            : renderMyProfile()}
      </ScrollView>

      <BoostPurchaseSheet
        visible={boostSheetOpen}
        onClose={() => setBoostSheetOpen(false)}
        navigation={navigation}
        onPurchased={(pack) => {
          reload();
          showSuccessMoment({
            title: 'Boost pack added',
            message: pack?.name
              ? `${pack.name} added — ready to use from Likes.`
              : 'Your Boosts are ready to use from Likes.',
          });
        }}
      />
    </InkScaffold>
  );
};

const styles = StyleSheet.create({
  content: { paddingBottom: 48 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  topIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsGlyph: {
    fontSize: 18,
    color: INK,
  },
  hero: {
    alignItems: 'center',
    marginBottom: 8,
    paddingTop: 4,
  },
  signalsIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,171,187,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarWrap: {
    width: 108,
    height: 108,
    marginBottom: 14,
  },
  avatar: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: '#E8E8E8',
  },
  avatarEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: INK_LINE,
  },
  editBadge: {
    position: 'absolute',
    right: 2,
    top: 2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editBadgeText: {
    fontSize: 13,
    color: INK,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    color: INK,
    fontFamily: BrandFont.uiBold,
  },
  tabs: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 18,
    marginBottom: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: INK_LINE,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingBottom: 12,
  },
  tabLabel: {
    fontSize: 15,
    color: INK_MUTED,
    fontFamily: BrandFont.ui,
    fontWeight: '600',
  },
  tabLabelOn: {
    color: INK,
  },
  tabUnderline: {
    position: 'absolute',
    bottom: 0,
    width: 42,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: INK,
  },
  offerCard: {
    borderRadius: 20,
    padding: 22,
    marginBottom: 18,
    backgroundColor: '#1A1C1E',
    overflow: 'hidden',
  },
  offerEyebrow: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 8,
    fontFamily: BrandFont.ui,
  },
  offerTitle: {
    color: '#FFFFFF',
    fontSize: 26,
    lineHeight: 32,
    fontFamily: BrandFont.quote,
    marginBottom: 10,
  },
  offerBody: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 18,
    fontFamily: BrandFont.uiRegular,
  },
  offerBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  offerBtnText: {
    color: INK,
    fontWeight: '700',
    fontSize: 14,
    fontFamily: BrandFont.ui,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: INK_LINE,
  },
  featureIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(0,171,187,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  featureBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  featureBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  featureCopy: { flex: 1 },
  featureTitle: {
    color: INK,
    fontSize: 16,
    fontWeight: '700',
    fontFamily: BrandFont.ui,
  },
  featureSub: {
    marginTop: 2,
    color: INK_MUTED,
    fontSize: 13,
    lineHeight: 18,
    fontFamily: BrandFont.uiRegular,
  },
  signalsRow: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: '#F3F4F5',
  },
  chevron: {
    fontSize: 28,
    color: INK_MUTED,
    lineHeight: 28,
  },
  safetyBlock: { paddingTop: 4 },
  safetyTitle: {
    fontSize: 24,
    lineHeight: 30,
    color: INK,
    fontFamily: BrandFont.quote,
    marginBottom: 8,
  },
  safetyBody: {
    color: INK_MUTED,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 18,
    fontFamily: BrandFont.uiRegular,
  },
  safetyItem: {
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: INK_LINE,
  },
  safetyItemInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editEmailCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    backgroundColor: CANVAS,
  },
  editEmailIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(30,33,45,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editEmailCopy: { flex: 1, minWidth: 0 },
  profileToggle: {
    flexDirection: 'row',
    gap: 22,
    marginBottom: 10,
  },
  profileToggleItem: {
    paddingBottom: 6,
    alignItems: 'center',
  },
  toggleOn: { fontWeight: '700', fontFamily: BrandFont.ui },
  toggleBar: {
    marginTop: 6,
    width: 28,
    height: 3,
    borderRadius: 2,
    backgroundColor: ACCENT,
  },
  completion: {
    marginBottom: 14,
    fontSize: 13,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 28,
    marginBottom: 10,
  },
  saveBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: ACCENT,
    minWidth: 64,
    alignItems: 'center',
  },
  saveBtnDisabled: { opacity: 0.45 },
  saveBtnText: { fontWeight: '700', fontFamily: BrandFont.ui },
  feedback: { marginBottom: 8, fontFamily: BrandFont.uiRegular },
  uploadCue: { marginBottom: 14 },
  uploadCueText: { fontWeight: '700', fontSize: 14, fontFamily: BrandFont.ui },
  hingeSection: {
    letterSpacing: 0.6,
    marginTop: 4,
    marginBottom: 4,
    fontFamily: BrandFont.ui,
  },
  gridHinge: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tileHinge: {
    width: '48%',
    aspectRatio: 4 / 5,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: INK_LINE,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: CANVAS,
  },
  tile: {
    width: '31%',
    aspectRatio: 0.78,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: INK_LINE,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: CANVAS,
  },
  tileImage: { width: '100%', height: '100%' },
  bioInput: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: INK_LINE,
    borderRadius: 12,
    padding: 14,
    minHeight: 100,
    fontSize: 16,
    color: INK,
    textAlignVertical: 'top',
    fontFamily: BrandFont.uiRegular,
  },
  fieldBlock: { marginBottom: 14 },
  fieldLabel: { marginBottom: 6, fontFamily: BrandFont.ui },
  fieldInput: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: INK_LINE,
    paddingVertical: 10,
    fontSize: 16,
    color: INK,
    fontFamily: BrandFont.uiRegular,
  },
  fieldInputMulti: { minHeight: 44 },
  subLabel: { marginTop: 8, marginBottom: 8, fontFamily: BrandFont.ui },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: INK_LINE,
    backgroundColor: CANVAS,
  },
  chipOn: {
    backgroundColor: ACCENT,
    borderColor: ACCENT,
  },
  chipText: { fontSize: 14, fontWeight: '600', fontFamily: BrandFont.ui },
  chipAdd: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: ACCENT,
    borderStyle: 'dashed',
    backgroundColor: CANVAS,
  },
  chipAddText: {
    color: ACCENT,
    fontSize: 14,
    fontWeight: '700',
    fontFamily: BrandFont.ui,
  },
  chipAddField: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 150,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: ACCENT,
    backgroundColor: CANVAS,
    paddingLeft: 12,
    paddingRight: 4,
    paddingVertical: 2,
    gap: 6,
  },
  chipAddInput: {
    flex: 1,
    minWidth: 80,
    fontSize: 14,
    fontWeight: '600',
    color: INK,
    paddingVertical: 8,
    fontFamily: BrandFont.ui,
  },
  chipAddConfirm: {
    backgroundColor: ACCENT,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  chipAddConfirmText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 12,
    fontFamily: BrandFont.ui,
  },
});

export default MeScreen;
