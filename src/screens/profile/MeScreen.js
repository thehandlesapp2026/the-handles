import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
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
  getMyProfile,
  getMyProfileBundle,
  updateMyProfile,
} from '../../services/profileService';
import InterestPicker from '../../components/onboarding/InterestPicker';
import HandlesLockup from '../../components/onboarding/HandlesLockup';
import {
  GENDER_OPTIONS,
  PRONOUN_OPTIONS,
  RELIGION_OPTIONS,
  SEXUALITY_OPTIONS,
} from '../../data/onboardingOptions';
import { BrandFont } from '../../theme/fonts';

const ageFromBirthday = (birthday) => {
  if (!birthday) return null;
  const ms = Date.now() - new Date(birthday).getTime();
  if (Number.isNaN(ms)) return null;
  return Math.max(18, Math.floor(ms / (365.25 * 24 * 60 * 60 * 1000)));
};

const emptySlots = [null, null, null, null, null, null, null, null];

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

const MeScreen = ({ navigation }) => {
  const [mode, setMode] = useState('Edit');
  const [faceVerified, setFaceVerified] = useState(false);
  const [photos, setPhotos] = useState(emptySlots);
  const [draft, setDraft] = useState(defaultDraft);
  const [saveState, setSaveState] = useState({});
  const [membership, setMembership] = useState(null);
  const [shareBusy, setShareBusy] = useState(false);

  const patchDraft = (key, value) => setDraft((d) => ({ ...d, [key]: value }));

  const applyProfile = (profile) => {
    const list = Array.isArray(profile?.photos) ? profile.photos : [];
    const next = [...emptySlots];
    list.slice(0, 8).forEach((uri, i) => {
      next[i] = uri;
    });
    setPhotos(next);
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
    });
  };

  const profileAge = useMemo(() => ageFromBirthday(draft.birthday), [draft.birthday]);

  const viewGridTop = useMemo(
    () =>
      [
        { label: 'Age', value: profileAge ? String(profileAge) : '' },
        { label: 'Gender', value: draft.gender },
        { label: 'City', value: draft.city },
      ].filter((item) => item.value),
    [draft.city, draft.gender, profileAge],
  );

  const viewGridRest = useMemo(
    () =>
      [
        { label: 'Height', value: draft.height },
        { label: 'Work', value: draft.occupation },
        { label: 'Education', value: draft.education },
        { label: 'Looking for', value: draft.intention },
        { label: 'Drinking', value: draft.drinking },
        { label: 'Smoking', value: draft.smoking },
        { label: 'Religion', value: draft.religion },
      ].filter((item) => item.value),
    [draft],
  );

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
    ];
    const done = checks.filter(Boolean).length;
    return Math.round((done / checks.length) * 100);
  }, [draft, faceVerified, photos]);

  const reload = useCallback(async () => {
    const [me, bundle] = await Promise.all([
      fetchMe().catch(() => null),
      getMyProfileBundle().catch(() => null),
    ]);
    if (me?.user) {
      setFaceVerified(Boolean(me.user.faceVerified || bundle?.profile?.faceVerified));
    }
    if (bundle?.profile) applyProfile(bundle.profile);
    if (bundle?.membership) setMembership(bundle.membership);
  }, []);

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
      Alert.alert('Share unavailable', error?.response?.data?.message || 'Try again later.');
    } finally {
      setShareBusy(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      reload();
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

  return (
    <InkScaffold
      title="Your profile"
      right={
        <Pressable onPress={() => navigation.navigate('Settings')}>
          <AppText variant="caption" color={INK}>
            Settings
          </AppText>
        </Pressable>
      }
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <Text style={styles.headline}>
          Make it{'\n'}unforgettable
        </Text>
        <View style={styles.metaRow}>
          {faceVerified ? (
            <Pressable onPress={() => navigation.navigate('FaceVerify')}>
              <AppText color={ACCENT} style={styles.verified}>
                Face verified
              </AppText>
            </Pressable>
          ) : (
            <Pressable onPress={() => navigation.navigate('FaceVerify')}>
              <AppText color={INK_MUTED} style={styles.verified}>
                Verify face
              </AppText>
            </Pressable>
          )}
          {membership?.eligible && membership?.planName ? (
            <AppText style={styles.memberBadge}>{membership.planName}</AppText>
          ) : null}
        </View>
        <AppText color={INK_MUTED} style={styles.completion}>
          Profile {completion}% complete
        </AppText>
        <View style={styles.actionRow}>
          <Pressable
            style={styles.actionChip}
            onPress={onShareProfile}
            disabled={shareBusy}
          >
            <AppText style={styles.actionChipText}>
              {shareBusy ? 'Preparing…' : 'Share profile'}
            </AppText>
          </Pressable>
          <Pressable
            style={styles.actionChipGhost}
            onPress={() => navigation.navigate('PhotoUpload')}
          >
            <AppText style={styles.actionChipGhostText}>Edit photos</AppText>
          </Pressable>
          <Pressable
            style={styles.actionChipGhost}
            onPress={() => setMode('View')}
          >
            <AppText style={styles.actionChipGhostText}>Preview</AppText>
          </Pressable>
        </View>

        <View style={styles.toggle}>
          {['Edit', 'View'].map((item) => (
            <Pressable key={item} onPress={() => setMode(item)} style={styles.toggleItem}>
              <AppText
                color={mode === item ? ACCENT : INK_MUTED}
                style={mode === item && styles.toggleOn}
              >
                {item}
              </AppText>
              {mode === item ? <View style={styles.toggleBar} /> : null}
            </Pressable>
          ))}
        </View>

        {mode === 'View' && draft.name ? (
          <AppText style={styles.viewName}>{draft.name}</AppText>
        ) : null}

        <SectionHeader title="Photos" />
        <Pressable onPress={() => navigation.navigate('PhotoUpload')} style={styles.uploadCue}>
          <AppText color={ACCENT} style={styles.uploadCueText}>
            {mode === 'Edit' ? 'Upload photos / show your face' : 'Tap to manage photos'}
          </AppText>
        </Pressable>
        <View style={styles.grid}>
          {photos.map((uri, index) => (
            <Pressable
              key={`photo-${index}`}
              onPress={() => navigation.navigate('PhotoUpload')}
              style={styles.tile}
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

        {mode === 'View' ? (
          <>
            {draft.bio ? (
              <View style={styles.bioCard}>
                <AppText style={styles.bioCardLabel}>About me</AppText>
                <AppText style={styles.bioCardBody}>{draft.bio}</AppText>
              </View>
            ) : (
              <View style={styles.bioCardEmpty}>
                <AppText style={styles.bioCardEmptyText}>
                  Add a short bio in Edit to introduce yourself.
                </AppText>
              </View>
            )}

            <AppText variant="label" color={INK_MUTED} style={styles.sectionGap}>
              Basics
            </AppText>
            {viewGridTop.length || viewGridRest.length ? (
              <>
                <View style={styles.infoGrid}>
                  {viewGridTop.map((item) => (
                    <View key={item.label} style={styles.infoCell}>
                      <AppText style={styles.infoLabel}>{item.label}</AppText>
                      <AppText style={styles.infoValue}>{item.value}</AppText>
                    </View>
                  ))}
                </View>
                {viewGridRest.length ? (
                  <View style={[styles.infoGrid, styles.infoGridBelow]}>
                    {viewGridRest.map((item) => (
                      <View key={item.label} style={styles.infoCell}>
                        <AppText style={styles.infoLabel}>{item.label}</AppText>
                        <AppText style={styles.infoValue}>{item.value}</AppText>
                      </View>
                    ))}
                  </View>
                ) : null}
              </>
            ) : (
              <AppText color={INK_MUTED}>Add your basics in Edit.</AppText>
            )}

            {draft.interests?.length ? (
              <>
                <AppText variant="label" color={INK_MUTED} style={styles.sectionGap}>
                  Interests
                </AppText>
                <View style={styles.interestWrap}>
                  {draft.interests.map((item) => (
                    <View key={item} style={styles.interestChip}>
                      <AppText style={styles.interestChipText}>{item}</AppText>
                    </View>
                  ))}
                </View>
              </>
            ) : null}
          </>
        ) : (
          <>
            <SectionHeader
              title="Answers"
              onSave={() => runSave('answers', { bio: draft.bio })}
              saving={section('answers').loading}
            />
            <SaveFeedback state={section('answers')} />
            <TextInput
              value={draft.bio}
              onChangeText={(v) => patchDraft('bio', v)}
              placeholder="A short bio or prompt answer…"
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
              title="Preferences"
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
                else if (set.size < 12) set.add(item);
                patchDraft('interests', [...set]);
              }}
              onAddCustom={(item) => {
                const set = new Set(Array.isArray(draft.interests) ? draft.interests : []);
                if (set.size < 12) set.add(item);
                patchDraft('interests', [...set]);
              }}
            />

          </>
        )}

        <Pressable style={styles.cta} onPress={() => navigation.navigate('Subscription')}>
          <AppText variant="button" color={CANVAS} align="center">
            Plans & Boosts
          </AppText>
        </Pressable>

        <View style={styles.brandWrap}>
          <HandlesLockup size="signup" />
        </View>
      </ScrollView>
    </InkScaffold>
  );
};

const styles = StyleSheet.create({
  content: { paddingBottom: 40 },
  headline: {
    letterSpacing: -0.4,
    marginBottom: 8,
    fontSize: 34,
    lineHeight: 41,
    fontFamily: 'Gabarito-600',
    color: INK,
  },
  viewName: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '600',
    fontFamily: BrandFont.uiBold,
    color: INK,
    marginBottom: 8,
  },
  verified: {
    fontWeight: '700',
    fontFamily: BrandFont.ui,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  memberBadge: {
    color: ACCENT,
    fontSize: 12,
    fontWeight: '700',
    borderWidth: 1,
    borderColor: 'rgba(0,171,187,0.35)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: 'hidden',
  },
  completion: {
    marginBottom: 12,
    fontSize: 13,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 18,
  },
  actionChip: {
    backgroundColor: ACCENT,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  actionChipText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
    fontFamily: BrandFont.ui,
  },
  actionChipGhost: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1.5,
    borderColor: ACCENT,
    backgroundColor: CANVAS,
  },
  actionChipGhostText: {
    color: ACCENT,
    fontWeight: '700',
    fontSize: 13,
    fontFamily: BrandFont.ui,
  },
  bioCard: {
    marginTop: 22,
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
  bioCardEmpty: {
    marginTop: 22,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: INK_LINE,
  },
  bioCardEmptyText: {
    color: INK_MUTED,
    fontSize: 14,
    fontFamily: BrandFont.uiRegular,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  infoGridBelow: {
    marginTop: 10,
  },
  infoCell: {
    width: '31%',
    minWidth: '30%',
    flexGrow: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: CANVAS,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: INK_LINE,
  },
  infoLabel: {
    fontSize: 11,
    color: INK_MUTED,
    fontWeight: '600',
    marginBottom: 4,
    fontFamily: BrandFont.ui,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '700',
    color: INK,
    fontFamily: BrandFont.ui,
  },
  interestWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  interestChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(0,171,187,0.12)',
  },
  interestChipText: {
    color: ACCENT,
    fontWeight: '700',
    fontSize: 13,
    fontFamily: BrandFont.ui,
  },
  toggle: { flexDirection: 'row', gap: 22, marginBottom: 16 },
  toggleItem: { paddingBottom: 6, alignItems: 'center' },
  toggleOn: { fontWeight: '700', fontFamily: BrandFont.ui },
  toggleBar: {
    marginTop: 6,
    width: 28,
    height: 3,
    borderRadius: 2,
    backgroundColor: ACCENT,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 28,
    marginBottom: 10,
  },
  sectionGap: { marginTop: 28, marginBottom: 10 },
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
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
  basicRow: {
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: INK_LINE,
  },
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
  inlineCta: {
    alignSelf: 'flex-start',
    marginBottom: 8,
    paddingVertical: 8,
  },
  inlineCtaText: { fontWeight: '700', fontFamily: BrandFont.ui },
  cta: {
    marginTop: 28,
    minHeight: 56,
    borderRadius: 999,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandWrap: {
    marginTop: 28,
    marginBottom: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default MeScreen;