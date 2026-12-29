import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Keyboard, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { markEmailJustVerified } from '../../../navigation/navigationRef';
import { showSuccessMoment } from '../../../components/SuccessHost';
import CinematicStep from '../../../components/onboarding/CinematicStep';
import AppToast from '../../../components/AppToast';
import GoogleContinueButton from '../../../components/auth/GoogleContinueButton';
import {
  checkPhoneAvailable,
  fetchMe,
  markHomeReached,
  register,
  resendVerification,
  updateEmail,
  verifyEmail,
} from '../../../services/authService';
import FaceVerifyScreen from '../FaceVerifyScreen';
import PhotoUploadStep from '../../../components/onboarding/PhotoUploadStep';
import { getMyProfile, syncLocalProfilePhotos, updateMyProfile } from '../../../services/profileService';
import { profilePhotoUri, setMyPhoto } from '../../../services/myPhoto';
import {
  GENDER_OPTIONS,
  INDIA_CITIES,
  INTEREST_OPTIONS,
  LANGUAGE_OPTIONS,
  MEET_OPTIONS,
  MAX_INTERESTS,
  RELIGION_PRESET_IDS,
  RELIGION_SIGNUP_GRID,
  SEXUALITY_OPTIONS,
} from '../../../data/onboardingOptions';
import { DEFAULT_COUNTRY } from '../../../constants/countryDialCodes';
import { useKeyboardHeight } from '../../../hooks/useKeyboardHeight';
import { useAssetCatalog } from '../../../hooks/useAssetCatalog';

const PREFERENCE_CHOICES = ['Yes', 'Sometimes', 'No', 'Prefer not to say'];

/**
 * Onboarding steps — phone first, then profile. Drink / smoke / religion match Figma.
 */
const STEPS = [
  {
    key: 'phone',
    title: 'Enter your mobile number',
    subtitle: 'Used for quick sign-in and account security.',
    label: 'Mobile Number',
    type: 'phone',
    placeholder: '123456789',
  },
  {
    key: 'password',
    title: 'Create a password',
    subtitle: 'At least 8 characters.',
    label: 'Password',
    type: 'text',
    placeholder: 'Pass@2000',
    autoCapitalize: 'none',
  },
  {
    key: 'name',
    title: 'What’s your name',
    subtitle: 'This is how you’ll appear on your profile.',
    label: 'Name',
    type: 'text',
    placeholder: 'Alex',
    autoCapitalize: 'words',
  },
  {
    key: 'birthday',
    title: 'When’s your birthday',
    subtitle: 'We use this to show your age. You must be 18+',
    type: 'date',
  },
  {
    key: 'gender',
    title: 'How do you\nIdentify yourself?',
    subtitle: "This is how you'll appear on your profile.",
    type: 'grid',
    options: GENDER_OPTIONS,
    columns: 2,
  },
  {
    key: 'sexuality',
    title: 'What’s your sexual orientation?',
    subtitle: 'Straight, gay, bisexual, and more — helps better matches.',
    type: 'choice',
    choices: SEXUALITY_OPTIONS.map((row) => row.id),
  },
  {
    key: 'interestedIn',
    title: 'Who are you hoping to meet?',
    subtitle: 'You can choose more than one.',
    type: 'grid-multi',
    options: MEET_OPTIONS,
    columns: 2,
  },
  {
    key: 'city',
    title: 'Where do you live?',
    subtitle: 'Enter your city, use GPS, or tap a city across India & Tamil Nadu.',
    type: 'city',
    options: INDIA_CITIES,
    columns: 3,
  },
  {
    key: 'intention',
    title: 'What are you looking for?',
    subtitle: 'Be honest - it helps the right people find you',
    type: 'choice',
    choices: [
      'Life partner',
      'Long-term relationship',
      'Short - term',
      'Figuring it out',
      'New friends',
    ],
  },
  {
    key: 'height',
    title: 'How tall are you?',
    subtitle: 'Optional, but many people filter by height.',
    type: 'height',
    skippable: true,
  },
  {
    key: 'education',
    title: 'Where did you study?',
    label: 'University',
    type: 'text',
    placeholder: 'Anna University',
    autoCapitalize: 'words',
  },
  {
    key: 'occupation',
    title: 'What do you do?',
    label: 'Work',
    type: 'text',
    placeholder: 'Graphic Designer',
    autoCapitalize: 'sentences',
  },
  {
    key: 'languages',
    title: 'Languages you speak',
    subtitle: 'Select every language you’re comfortable with.',
    type: 'grid-multi',
    options: LANGUAGE_OPTIONS,
    columns: 3,
  },
  {
    key: 'drinking',
    title: 'Do you drink?',
    type: 'choice',
    choices: PREFERENCE_CHOICES,
  },
  {
    key: 'smoking',
    title: 'Do you smoke?',
    type: 'choice',
    choices: PREFERENCE_CHOICES,
  },
  {
    key: 'religion',
    title: 'Any religious belief?',
    subtitle: 'Tap the symbol that fits you',
    type: 'grid',
    options: RELIGION_SIGNUP_GRID,
    columns: 2,
    rowsGrid: true,
  },
  {
    key: 'religionOther',
    title: 'Any religious belief?',
    subtitle: 'Type the belief that fits you.',
    label: 'Religion',
    type: 'text',
    placeholder: 'Enter your religion',
    autoCapitalize: 'words',
  },
  {
    key: 'interests',
    title: 'What are you into?',
    subtitle: 'Pick a few - they help spark conversation.',
    type: 'multi',
    choices: INTEREST_OPTIONS,
    allowCustom: true,
    interestCatalog: true,
  },
  {
    key: 'photos',
    title: 'Upload your image',
    type: 'photos',
  },
  {
    key: 'bio',
    title: 'A Short bio',
    label: 'Answer',
    type: 'text',
    placeholder: 'Coffee lover, weekend runner...',
    multiline: true,
    skippable: true,
    optional: true,
  },
];

const isBirthdayValid = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  const age = (Date.now() - date.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
  return age >= 18 && age < 100;
};

const isPhoneValid = (value, dialCode = '+91') => {
  const digits = String(value || '').replace(/\D/g, '');
  const dial = String(dialCode || '+91').replace(/\D/g, '') || '91';
  if (dial === '91') return /^\d{10}$/.test(digits);
  return digits.length >= 6 && digits.length <= 15;
};

/** Strip raw Mongo / axios noise into a short user message. */
const friendlyApiMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  const raw =
    error?.response?.data?.message ||
    error?.message ||
    fallback;
  const text = String(raw);
  if (/E11000|duplicate key/i.test(text)) {
    if (/phone/i.test(text)) return 'Phone number already registered';
    if (/email/i.test(text)) {
      return 'Could not create account. Please try again, or sign in if you already registered.';
    }
    return 'This account already exists. Try signing in.';
  }
  if (/network error|timeout|ECONNREFUSED/i.test(text)) {
    return 'Cannot reach the server. Check your connection and try again.';
  }
  if (/cloudinary|cloud_name|photo upload is unavailable|could not upload that photo/i.test(text)) {
    return 'Could not save photos. Try again, or pick a smaller image.';
  }
  // Cap very long technical dumps
  if (text.length > 160) return fallback;
  return text || fallback;
};

const SignupWizardScreen = ({ navigation, route }) => {
  const initialDraft = route.params?.draft || {};
  const verifyOnly = Boolean(route.params?.verifyOnly);
  const faceOnly = Boolean(route.params?.faceOnly);
  const keyboardH = useKeyboardHeight();
  const { cities } = useAssetCatalog();
  const [stage, setStage] = useState(
    faceOnly
      ? 'face'
      : verifyOnly
        ? String(initialDraft.email || route.params?.draft?.email || '').trim()
          ? 'email'
          : 'emailCollect'
        : 'steps',
  );
  const [code, setCode] = useState('');
  const [emailDraft, setEmailDraft] = useState(
    String(route.params?.draft?.email || initialDraft.email || ''),
  );
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const toastAfterClose = useRef(null);
  const [toast, setToast] = useState({
    visible: false,
    tone: 'error',
    title: '',
    message: '',
    actionLabel: '',
    onAction: null,
  });

  const clearToast = () => {
    const after = toastAfterClose.current;
    toastAfterClose.current = null;
    setToast((prev) => ({ ...prev, visible: false }));
    after?.();
  };

  const leaveVerified = useCallback(() => {
    markEmailJustVerified();
    const parent = navigation.getParent();
    if (parent?.canGoBack()) {
      parent.goBack();
      return;
    }
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    parent?.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
  }, [navigation]);

  useEffect(() => {
    if (!verifyOnly) return undefined;
    let alive = true;
    fetchMe()
      .then((data) => {
        if (alive && data?.user?.emailVerified) leaveVerified();
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [leaveVerified, verifyOnly]);

  const showError = (next) => {
    toastAfterClose.current = null;
    setToast({
      visible: true,
      tone: 'error',
      title: next.title || '',
      message: next.message || '',
      actionLabel: next.actionLabel || '',
      onAction: next.onAction || null,
    });
  };

  const showSuccess = (next, afterClose) => {
    toastAfterClose.current = afterClose || null;
    setToast({
      visible: true,
      tone: 'success',
      title: next.title || 'Success!',
      message: next.message || '',
      actionLabel: '',
      onAction: null,
    });
  };

  const jumpToStep = (key) => {
    const stepIndex = STEPS.findIndex((row) => row.key === key);
    setStage('steps');
    setIndex(stepIndex >= 0 ? stepIndex : 0);
  };

  const [draft, setDraft] = useState({
    phone: '',
    dialCode: DEFAULT_COUNTRY.dial,
    password: '',
    name: '',
    birthday: '',
    gender: '',
    pronouns: '',
    sexuality: '',
    interestedIn: [],
    city: '',
    state: '',
    intention: '',
    height: `5'8"`,
    education: '',
    occupation: '',
    languages: [],
    drinking: '',
    smoking: '',
    religion: '',
    religionOther: '',
    interests: [],
    bio: '',
    photos: [null, null, null, null, null, null],
    ...initialDraft,
  });
  const photosRef = useRef(draft.photos);
  photosRef.current = draft.photos;
  const registeredRef = useRef(false);

  useEffect(() => {
    const dial = route.params?.selectedDialCode;
    if (!dial) return;
    setDraft((prev) => ({ ...prev, dialCode: dial }));
    navigation.setParams({ selectedDialCode: undefined, selectedCountryCode: undefined });
  }, [navigation, route.params?.selectedDialCode]);

  const step = STEPS[index] || STEPS[0];

  const canContinue = useMemo(() => {
    const value = draft[step.key];
    if (step.type === 'date') return isBirthdayValid(value);
    if (step.type === 'height') return Boolean(value);
    if (step.type === 'phone') return isPhoneValid(value, draft.dialCode);
    if (step.type === 'photos') {
      return Array.isArray(value) && value.some(Boolean);
    }
    if (step.type === 'grid-multi' || step.type === 'multi') {
      return Array.isArray(value) && value.length > 0;
    }
    if (step.key === 'religion') {
      return Boolean(value);
    }
    if (step.key === 'religionOther') {
      return String(draft.religionOther || '').trim().length > 1;
    }
    if (step.type === 'grid' || step.type === 'city' || step.type === 'choice') {
      if (step.skippable) return true;
      return Boolean(value);
    }
    if (step.key === 'password') return String(value || '').length >= 8;
    if (step.optional) return true;
    if (step.skippable && !String(value || '').trim()) return true;
    return String(value || '').trim().length > 1;
  }, [draft, step]);

  const refreshTabProfilePhoto = async (localPhotos = []) => {
    try {
      await syncLocalProfilePhotos();
      const profile = await getMyProfile();
      let uri = profilePhotoUri(profile);
      if (!uri) {
        uri = (Array.isArray(localPhotos) ? localPhotos : []).find(Boolean) || '';
      }
      if (uri) setMyPhoto(uri);
    } catch {
      const fallback = (Array.isArray(localPhotos) ? localPhotos : []).find(Boolean);
      if (fallback) setMyPhoto(fallback);
    }
  };

  const goHome = async () => {
    try {
      await markHomeReached();
    } catch (error) {
      const codeName = error?.response?.data?.data?.code;
      if (codeName === 'EMAIL_UNVERIFIED') {
        showError({
          title: 'Email still unverified',
          message: error?.response?.data?.message || 'Add and confirm your email before continuing.',
        });
        setStage(draft.email || emailDraft ? 'email' : 'emailCollect');
        return;
      }
      // Phone-first users without email can still enter after face verify.
    }
    await refreshTabProfilePhoto(photosRef.current || draft.photos);
    const parent = navigation.getParent();
    if (parent) {
      parent.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
    } else {
      navigation.replace('MainTabs');
    }
  };

  const finish = async (nextDraft) => {
    setLoading(true);
    try {
      const dialCode = nextDraft.dialCode || DEFAULT_COUNTRY.dial;
      const phoneDigits = String(nextDraft.phone || '').replace(/\D/g, '');
      if (!registeredRef.current) {
        await register({
          phone: phoneDigits,
          dialCode,
          password: nextDraft.password,
        });
        registeredRef.current = true;
      }
      const cityMeta =
        cities.find((c) => c.id === nextDraft.city) ||
        INDIA_CITIES.find((c) => c.id === nextDraft.city);
      const shots = (nextDraft.photos || photosRef.current || []).filter(Boolean);
      const profileBody = {
        name: nextDraft.name,
        birthday: nextDraft.birthday,
        gender: nextDraft.gender,
        pronouns: nextDraft.pronouns,
        sexuality: nextDraft.sexuality,
        interestedIn: nextDraft.interestedIn,
        city: nextDraft.city,
        state: cityMeta?.state || nextDraft.state || '',
        intention: nextDraft.intention,
        height: nextDraft.height,
        education: nextDraft.education,
        occupation: nextDraft.occupation,
        languages: nextDraft.languages,
        drinking: nextDraft.drinking,
        smoking: nextDraft.smoking,
        religion:
          nextDraft.religion === 'More'
            ? String(nextDraft.religionOther || '').trim()
            : nextDraft.religion,
        interests: nextDraft.interests,
        bio: nextDraft.bio,
      };
      let saved;
      try {
        saved = await updateMyProfile({ ...profileBody, photos: shots });
      } catch {
        saved = await updateMyProfile(profileBody);
        if (shots[0]) setMyPhoto(shots[0]);
      }
      const photoUri =
        profilePhotoUri(saved?.profile)
        || shots.find(Boolean)
        || '';
      if (photoUri) setMyPhoto(photoUri);
      showSuccess(
        {
          title: 'Success!',
          message: '',
        },
        () => setStage('face'),
      );
    } catch (error) {
      const status = error?.response?.status;
      const apiMessage = friendlyApiMessage(
        error,
        'Could not complete signup. Is the API running?',
      );
      const lower = String(apiMessage).toLowerCase();

      if (status === 409 || lower.includes('already registered') || lower.includes('already exists')) {
        jumpToStep('phone');
        showError({
          title: 'Already registered',
          message: 'Try another number or sign in',
        });
        return;
      }

      if (lower.includes('phone') || lower.includes('number')) {
        jumpToStep('phone');
        showError({
          title: 'Check your number',
          message: apiMessage,
        });
        return;
      }

      if (lower.includes('password')) {
        jumpToStep('password');
        showError({
          title: 'Check your password',
          message: apiMessage,
        });
        return;
      }

      if (
        status === 502 ||
        status === 503 ||
        lower.includes('photo') ||
        lower.includes('upload') ||
        lower.includes('image')
      ) {
        showError({
          title: 'Could not save photos',
          message: apiMessage,
        });
        return;
      }

      if (lower.includes('name') || lower.includes('profile')) {
        jumpToStep('name');
        showError({
          title: 'Profile details needed',
          message: apiMessage,
        });
        return;
      }

      showError({
        title: 'Signup failed',
        message: apiMessage,
      });
    } finally {
      setLoading(false);
    }
  };

  const goNext = async (nextDraft = draft) => {
    if (step.key === 'phone') {
      setLoading(true);
      try {
        const dialCode = nextDraft.dialCode || DEFAULT_COUNTRY.dial;
        const phoneDigits = String(nextDraft.phone || '').replace(/\D/g, '');
        if (!isPhoneValid(phoneDigits, dialCode)) {
          showError({
            title: 'Invalid number',
            message:
              String(dialCode).replace(/\D/g, '') === '91'
                ? 'Enter a valid 10-digit Indian mobile number.'
                : 'Enter a valid phone number for your country.',
          });
          setLoading(false);
          return;
        }
        await checkPhoneAvailable(phoneDigits, dialCode);
        setDraft((prev) => ({ ...prev, phone: phoneDigits, dialCode }));
        setToast((prev) => ({ ...prev, visible: false }));
      } catch (error) {
        const apiMessage = friendlyApiMessage(error, 'This number cannot be used.');
        const status = error?.response?.status;
        if (status === 409 || String(apiMessage).toLowerCase().includes('already')) {
          showError({
            title: 'Already registered',
            message: 'Try another number or sign in',
          });
          setLoading(false);
          return;
        }
        showError({
          title: 'Check your number',
          message: apiMessage,
        });
        setLoading(false);
        return;
      }
      setLoading(false);
    }

    if (step.key === 'password') {
      const pwd = String(nextDraft.password || '');
      if (pwd.length < 8) {
        showError({
          title: 'Password too short',
          message: 'Use at least 8 characters.',
        });
        return;
      }
    }

    if (step.key === 'birthday' && !isBirthdayValid(nextDraft.birthday)) {
      showError({
        title: 'Age requirement',
        message: 'You must be 18 or older to join Handles.',
      });
      return;
    }

    if (step.key === 'religionOther') {
      const custom = String(nextDraft.religionOther || '').trim();
      if (custom.length < 2) {
        showError({
          title: 'Add your religion',
          message: 'Type your religious belief, then continue.',
        });
        return;
      }
      nextDraft = { ...nextDraft, religionOther: custom };
      setDraft((prev) => ({ ...prev, religionOther: custom }));
    }

    if (step.key === 'photos') {
      const shots = (nextDraft.photos || []).filter(Boolean);
      if (!shots.length) {
        showError({
          title: 'Photo required',
          message: 'Add at least one clear photo to continue.',
        });
        return;
      }
    }

    if (index >= STEPS.length - 1) {
      finish(nextDraft);
      return;
    }
    let next = index + 1;
    while (STEPS[next]?.key === 'religionOther' && nextDraft.religion !== 'More') {
      next += 1;
    }
    if (next >= STEPS.length) {
      finish(nextDraft);
      return;
    }
    setIndex(next);
  };

  const goBack = useCallback(() => {
    if (toast.visible) {
      clearToast();
      return true;
    }
    if (stage === 'email') {
      setStage('emailCollect');
      return true;
    }
    if (stage === 'emailCollect') {
      if (verifyOnly) {
        navigation.goBack();
        return true;
      }
      setStage('steps');
      setIndex(STEPS.length - 1);
      return true;
    }
    if (stage === 'face') {
      if (faceOnly || verifyOnly) {
        navigation.goBack();
        return true;
      }
      setStage('email');
      return true;
    }
    // stage === 'steps'
    if (index > 0) {
      let prev = index - 1;
      while (prev > 0 && STEPS[prev]?.key === 'religionOther' && draft.religion !== 'More') {
        prev -= 1;
      }
      setIndex(prev);
      return true;
    }
    navigation.goBack();
    return true;
  }, [
    faceOnly,
    index,
    navigation,
    stage,
    toast.visible,
    verifyOnly,
    draft.religion,
  ]);

  // Android hardware back → previous signup step (not landing).
  useFocusEffect(
    useCallback(() => {
      const onHardwareBack = () => {
        goBack();
        return true;
      };
      const sub = BackHandler.addEventListener('hardwareBackPress', onHardwareBack);
      return () => sub.remove();
    }, [goBack]),
  );

  const setField = (key, value) => setDraft((prev) => ({ ...prev, [key]: value }));

  const toggleMulti = (key, choice) => {
    setDraft((prev) => {
      const current = Array.isArray(prev[key]) ? prev[key] : [];
      const exists = current.includes(choice);
      if (!exists && key === 'interests' && current.length >= MAX_INTERESTS) {
        return prev;
      }
      return {
        ...prev,
        [key]: exists ? current.filter((item) => item !== choice) : [...current, choice],
      };
    });
  };

  const onSelectGrid = (option) => {
    if (step.type === 'grid-multi') {
      toggleMulti(step.key, option.id);
      return;
    }
    if (step.key === 'city') {
      setDraft((prev) => ({
        ...prev,
        city: option.id || '',
        state: option.id ? option.state || prev.state : '',
      }));
      return;
    }
    if (step.key === 'religion') {
      setDraft((prev) => ({
        ...prev,
        religion: option.id,
        religionOther: option.id === 'More' ? prev.religionOther : '',
      }));
      if (option.id === 'More') {
        const otherIndex = STEPS.findIndex((row) => row.key === 'religionOther');
        if (otherIndex >= 0) setIndex(otherIndex);
      }
      return;
    }
    setField(step.key, option.id);
  };

  const looksLikeEmail = (value) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());

  const submitEmailAddress = async () => {
    const email = String(emailDraft || '').trim().toLowerCase();
    if (!looksLikeEmail(email)) {
      showError({
        title: 'Invalid email',
        message: 'Enter a valid email address.',
      });
      return;
    }
    setLoading(true);
    try {
      const payload = await updateEmail(email);
      setDraft((prev) => ({ ...prev, email }));
      setEmailDraft(email);
      if (payload?.emailVerified) {
        leaveVerified();
        showSuccessMoment({
          title: 'Email verified',
          message: 'Your email is confirmed. You’re all set.',
        });
        return;
      }
      if (payload?.devCode) setCode(String(payload.devCode));
      showSuccess(
        {
          title: 'Code sent',
          message: payload?.emailDelivered
            ? 'Check your inbox for the 6-digit code'
            : payload?.devCode
              ? `Dev code: ${payload.devCode}`
              : 'Enter the code we sent',
        },
        () => setStage('email'),
      );
      setStage('email');
    } catch (error) {
      showError({
        title: 'Could not save email',
        message: friendlyApiMessage(error, 'Try another email address.'),
      });
    } finally {
      setLoading(false);
    }
  };

  const confirmEmail = async () => {
    setLoading(true);
    try {
      await verifyEmail(code.trim());
      markEmailJustVerified();
      if (verifyOnly) {
        leaveVerified();
        showSuccessMoment({
          title: 'Email verified',
          message: 'Your email is confirmed. You’re all set.',
        });
        return;
      }
      showSuccessMoment({
        title: 'Email verified',
        message: 'Next, a quick face scan.',
        onDone: () => setStage('face'),
      });
    } catch (error) {
      showError({
        title: 'Code not accepted',
        message: error?.response?.data?.message || 'Check the code and try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    try {
      const payload = await resendVerification();
      if (payload?.devCode) setCode(String(payload.devCode));
      showSuccess({
        title: 'Success!',
        message: payload?.emailDelivered
          ? 'Email sent — check your inbox'
          : payload?.devCode
            ? `Code ready: ${payload.devCode}`
            : 'Check your email for a new code',
      });
    } catch (error) {
      showError({
        title: 'Could not resend',
        message: error?.response?.data?.message || 'Wait a moment and try again.',
      });
    }
  };

  const toastNode = (
    <AppToast
      visible={toast.visible}
      tone={toast.tone}
      title={toast.title}
      message={toast.message}
      actionLabel={toast.actionLabel}
      onAction={toast.onAction}
      onClose={clearToast}
      keyboardOffset={keyboardH}
    />
  );

  if (stage === 'face') {
    return <FaceVerifyScreen required onDone={goHome} />;
  }

  if (stage === 'emailCollect') {
    return (
      <View style={{ flex: 1 }}>
        <CinematicStep
          title="Enter your email"
          subtitle="We’ll send a 6-digit code to verify your account."
          fieldLabel="Email"
          value={emailDraft}
          onChangeText={(text) => {
            if (toast.visible) setToast((prev) => ({ ...prev, visible: false }));
            setEmailDraft(text);
          }}
          placeholder="name@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          canContinue={looksLikeEmail(emailDraft)}
          loading={loading}
          continueLabel="Send code"
          onBack={() => (verifyOnly ? navigation.goBack() : setStage('steps'))}
          onContinue={submitEmailAddress}
        />
        {toastNode}
      </View>
    );
  }

  if (stage === 'email') {
    return (
      <View style={{ flex: 1 }}>
        <CinematicStep
          title="Confirm your email"
          subtitle={
            code.length === 6
              ? 'Code autofilled. Confirm it, or tap Resend if you need a new one.'
              : `Enter the 6-digit code sent to ${emailDraft || draft.email || 'your email'}.`
          }
          fieldLabel="Code"
          value={code}
          onChangeText={(text) => {
            if (toast.visible) setToast((prev) => ({ ...prev, visible: false }));
            setCode(text);
          }}
          placeholder="123456"
          keyboardType="number-pad"
          autoCapitalize="none"
          canContinue={code.trim().length === 6}
          loading={loading}
          continueLabel="Verify email"
          skipLabel="Resend"
          onSkip={resend}
          onBack={() => setStage('emailCollect')}
          onContinue={confirmEmail}
        />
        {toastNode}
      </View>
    );
  }

  if (step.type === 'photos') {
    return (
      <View style={{ flex: 1 }}>
        <PhotoUploadStep
          photos={draft.photos || []}
          onChangePhotos={(next) => setField('photos', next)}
          stepIndex={index}
          stepCount={STEPS.length}
          continueLabel="Upload"
          canContinue={canContinue}
          requireLegalAccept
          loading={loading}
          onBack={goBack}
          onContinue={() => goNext()}
        />
        {toastNode}
      </View>
    );
  }

  const isLastStep = index === STEPS.length - 1;
  const continueLabel =
    step.key === 'bio' || isLastStep ? 'Handle' : 'Continue';

  return (
    <View style={{ flex: 1 }}>
      <CinematicStep
        stepIndex={index}
        stepCount={STEPS.length}
        title={step.title}
        subtitle={step.subtitle}
        fieldLabel={step.label}
        value={typeof draft[step.key] === 'string' ? draft[step.key] : ''}
        onChangeText={(text) => {
          // Dismiss API/validation toast while the user is editing.
          if (toast.visible) setToast((prev) => ({ ...prev, visible: false }));
          if (step.type === 'phone') {
            setField('phone', String(text || '').replace(/\D/g, '').slice(0, 10));
            return;
          }
          setField(step.key, text);
        }}
        placeholder={step.placeholder}
        keyboardType={step.keyboardType || (step.type === 'phone' ? 'phone-pad' : 'default')}
        autoCapitalize={step.autoCapitalize || 'sentences'}
        multiline={Boolean(step.multiline)}
        secureTextEntry={step.key === 'password'}
        phoneMode={step.type === 'phone'}
        dialCode={draft.dialCode || DEFAULT_COUNTRY.dial}
        onChangeDialCode={(code) => {
          if (toast.visible) setToast((prev) => ({ ...prev, visible: false }));
          setField('dialCode', code);
        }}
        onOpenCountryPicker={() => {
          if (toast.visible) setToast((prev) => ({ ...prev, visible: false }));
          Keyboard.dismiss();
          navigation.navigate('CountryCode', {
            selectedDial: draft.dialCode || DEFAULT_COUNTRY.dial,
          });
        }}
        heightMode={step.type === 'height'}
        heightValue={draft.height || `5'8"`}
        onChangeHeight={(h) => setField('height', h)}
        choices={step.type === 'choice' || step.type === 'multi' ? step.choices : undefined}
        selectedChoice={step.type === 'choice' ? draft[step.key] : undefined}
        onSelectChoice={(choice) => setField(step.key, choice)}
        multiSelect={step.type === 'multi'}
        interestMode={Boolean(step.interestCatalog)}
        selectedChoices={step.type === 'multi' ? draft[step.key] || [] : []}
        onToggleChoice={(choice) => toggleMulti(step.key, choice)}
        allowCustomChoice={step.type === 'multi' && Boolean(step.allowCustom)}
        customChoiceLabel="Others+"
        onAddCustomChoice={(label) => {
          const cleaned = String(label || '').trim();
          if (!cleaned) return;
          setDraft((prev) => {
            const current = Array.isArray(prev[step.key]) ? prev[step.key] : [];
            if (current.includes(cleaned)) return prev;
            if (step.key === 'interests' && current.length >= MAX_INTERESTS) return prev;
            return { ...prev, [step.key]: [...current, cleaned] };
          });
        }}
        gridOptions={
          step.type === 'city'
            ? cities
            : step.type === 'grid' || step.type === 'grid-multi'
            ? step.options
            : undefined
        }
        gridMulti={step.type === 'grid-multi'}
        gridColumns={step.columns || 2}
        gridCompact={Boolean(step.compactGrid)}
        gridRows={Boolean(step.rowsGrid)}
        cityMode={step.type === 'city'}
        selectedGrid={
          step.key === 'religion'
            ? RELIGION_PRESET_IDS.includes(draft.religion)
              ? draft.religion
              : draft.religion === 'More'
                ? 'More'
                : draft[step.key]
            : step.type === 'grid-multi' || step.type === 'grid' || step.type === 'city'
              ? draft[step.key]
              : undefined
        }
        onSelectGrid={onSelectGrid}
        preferNotLabel={step.preferNotLabel}
        onPreferNot={
          step.preferNotLabel
            ? () => setField(step.key, step.preferNotLabel)
            : undefined
        }
        dateValue={step.type === 'date' ? draft.birthday || '1998-01-15' : undefined}
        onChangeDate={(value) => setField('birthday', value)}
        canContinue={canContinue}
        loading={loading}
        continueLabel={continueLabel}
        onSkip={step.skippable ? () => goNext() : undefined}
        onBack={goBack}
        onContinue={() => goNext()}
        footer={
          step.type === 'phone' ? (
            <GoogleContinueButton
              navigation={navigation}
              disabled={loading}
              inAuthStack
              showOr
              mode="signup"
              onError={(message) =>
                setToast({
                  visible: true,
                  tone: 'error',
                  title: 'Google sign-up failed',
                  message,
                })
              }
            />
          ) : null
        }
      />
      {toastNode}
    </View>
  );
};

export default SignupWizardScreen;
