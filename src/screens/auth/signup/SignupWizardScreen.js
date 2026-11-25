import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import CinematicStep from '../../../components/onboarding/CinematicStep';
import AppToast from '../../../components/AppToast';
import { markHomeReached, register, resendVerification, verifyEmail } from '../../../services/authService';
import FaceVerifyScreen from '../FaceVerifyScreen';
import PhotoUploadStep from '../../../components/onboarding/PhotoUploadStep';
import { updateMyProfile } from '../../../services/profileService';
import {
  GENDER_OPTIONS,
  INDIA_CITIES,
  INTEREST_OPTIONS,
  LANGUAGE_OPTIONS,
  MEET_OPTIONS,
  RELIGION_OPTIONS,
} from '../../../data/onboardingOptions';

const STEPS = [
  {
    key: 'email',
    title: 'What’s your email?',
    subtitle: 'We’ll use this to sign you in securely',
    label: 'Email',
    type: 'text',
    placeholder: 'name@example.com',
    keyboardType: 'email-address',
    autoCapitalize: 'none',
  },
  {
    key: 'password',
    title: 'Create a password',
    subtitle: 'At least 8 Characters.',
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
    subtitle: 'We use this to show your age. You must be 18+.',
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
      'Short-term',
      'Figuring it out',
      'New friends',
    ],
  },
  {
    key: 'height',
    title: 'How tall are you?',
    subtitle: 'Optional, but many people filter by height.',
    label: 'Height',
    type: 'text',
    placeholder: `5'8" or 173 cm`,
    skippable: true,
  },
  {
    key: 'education',
    title: 'Where did you study?',
    label: 'University',
    type: 'text',
    placeholder: 'Anna University',
    autoCapitalize: 'words',
    skippable: true,
  },
  {
    key: 'occupation',
    title: 'What do you do?',
    label: 'Work',
    type: 'text',
    placeholder: 'Graphic Designer',
    autoCapitalize: 'sentences',
    skippable: true,
  },
  {
    key: 'drinking',
    title: 'Do you drink?',
    type: 'choice',
    choices: ['Yes', 'Sometimes', 'No', 'Prefer not to say'],
  },
  {
    key: 'smoking',
    title: 'Do you smoke?',
    type: 'choice',
    choices: ['Yes', 'Sometimes', 'No', 'Prefer not to say'],
  },
  {
    key: 'religion',
    title: 'Any religious belief?',
    subtitle: 'Optional - tap the symbol that fits you.',
    type: 'grid',
    options: RELIGION_OPTIONS,
    columns: 2,
    skippable: true,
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
    key: 'interests',
    title: 'What are you into?',
    subtitle: 'Pick a few — they help spark conversation.',
    type: 'multi',
    choices: INTEREST_OPTIONS,
  },
  {
    key: 'bio',
    title: 'A Short bio',
    label: 'Bio',
    type: 'text',
    placeholder: 'Coffee snob. Weekend runner.',
    multiline: true,
    skippable: true,
  },
  {
    key: 'photos',
    title: 'Upload your Image.',
    type: 'photos',
  },
];

const isBirthdayValid = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  const age = (Date.now() - date.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
  return age >= 18 && age < 100;
};

const SignupWizardScreen = ({ navigation, route }) => {
  const initialDraft = route.params?.draft || {};
  const verifyOnly = Boolean(route.params?.verifyOnly);
  const faceOnly = Boolean(route.params?.faceOnly);
  const [stage, setStage] = useState(faceOnly ? 'face' : verifyOnly ? 'email' : 'steps');
  const [code, setCode] = useState('');
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ visible: false, title: '', message: '' });
  const [draft, setDraft] = useState({
    email: '',
    password: '',
    name: '',
    birthday: '',
    gender: '',
    interestedIn: [],
    city: '',
    state: '',
    intention: '',
    height: '',
    education: '',
    occupation: '',
    drinking: '',
    smoking: '',
    religion: '',
    languages: [],
    interests: [],
    bio: '',
    photos: [null, null, null, null],
    ...initialDraft,
  });

  const step = STEPS[index];

  const canContinue = useMemo(() => {
    const value = draft[step.key];
    if (step.type === 'date') return isBirthdayValid(value);
    if (step.type === 'photos') {
      return Array.isArray(value) && value.some(Boolean);
    }
    if (step.type === 'grid-multi' || step.type === 'multi') {
      return Array.isArray(value) && value.length > 0;
    }
    if (step.type === 'grid' || step.type === 'city' || step.type === 'choice') {
      return Boolean(value);
    }
    if (step.key === 'email') return String(value || '').includes('@');
    if (step.key === 'password') return String(value || '').length >= 8;
    return String(value || '').trim().length > 1;
  }, [draft, step]);

  const goHome = async () => {
    try {
      await markHomeReached();
    } catch (error) {
      setToast({
        visible: true,
        title: 'Email still unverified',
        message: error?.response?.data?.message || 'Confirm the code before continuing.',
      });
      setStage('email');
      return;
    }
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
      const payload = await register({
        email: nextDraft.email,
        password: nextDraft.password,
      });
      if (payload?.devCode) setCode(String(payload.devCode));
      const cityMeta = INDIA_CITIES.find((c) => c.id === nextDraft.city);
      await updateMyProfile({
        name: nextDraft.name,
        birthday: nextDraft.birthday,
        gender: nextDraft.gender,
        interestedIn: nextDraft.interestedIn,
        city: nextDraft.city,
        state: cityMeta?.state || nextDraft.state || '',
        intention: nextDraft.intention,
        height: nextDraft.height,
        education: nextDraft.education,
        occupation: nextDraft.occupation,
        drinking: nextDraft.drinking,
        smoking: nextDraft.smoking,
        religion: nextDraft.religion,
        languages: nextDraft.languages,
        interests: nextDraft.interests,
        bio: nextDraft.bio,
        photos: (nextDraft.photos || []).filter(Boolean),
      });
      setStage('email');
    } catch (error) {
      setToast({
        visible: true,
        title: 'Signup failed',
        message:
          error?.response?.data?.message ||
          error?.message ||
          'Could not complete signup. Is the API running?',
      });
    } finally {
      setLoading(false);
    }
  };

  const goNext = (nextDraft = draft) => {
    if (index >= STEPS.length - 1) {
      finish(nextDraft);
      return;
    }
    setIndex((v) => v + 1);
  };

  const goBack = () => {
    if (index === 0) {
      navigation.goBack();
      return;
    }
    setIndex((v) => v - 1);
  };

  const setField = (key, value) => setDraft((prev) => ({ ...prev, [key]: value }));

  const toggleMulti = (key, choice) => {
    setDraft((prev) => {
      const current = Array.isArray(prev[key]) ? prev[key] : [];
      const exists = current.includes(choice);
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
    setField(step.key, option.id);
  };

  const confirmEmail = async () => {
    setLoading(true);
    try {
      await verifyEmail(code.trim());
      setStage('face');
    } catch (error) {
      setToast({
        visible: true,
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
      setToast({
        visible: true,
        title: 'Code sent',
        message: payload?.devCode
          ? `Development code: ${payload.devCode}`
          : 'Check your email for a new code.',
      });
    } catch (error) {
      setToast({
        visible: true,
        title: 'Could not resend',
        message: error?.response?.data?.message || 'Wait a moment and try again.',
      });
    }
  };

  if (stage === 'face') {
    return <FaceVerifyScreen required onDone={goHome} />;
  }

  if (stage === 'email') {
    return (
      <View style={{ flex: 1 }}>
        <CinematicStep
          title="Confirm your email"
          subtitle="Enter the 6-digit code. Home stays locked until this matches."
          fieldLabel="Code"
          value={code}
          onChangeText={setCode}
          placeholder="123456"
          keyboardType="number-pad"
          autoCapitalize="none"
          canContinue={code.trim().length === 6}
          loading={loading}
          continueLabel="Verify email"
          skipLabel="Resend"
          onSkip={resend}
          onBack={() => (verifyOnly ? navigation.goBack() : setStage('steps'))}
          onContinue={confirmEmail}
        />
        <AppToast
          visible={toast.visible}
          title={toast.title}
          message={toast.message}
          onClose={() => setToast((prev) => ({ ...prev, visible: false }))}
        />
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
          continueLabel={index === STEPS.length - 1 ? 'Enter Handles' : 'Upload'}
          canContinue={canContinue}
          loading={loading}
          onBack={goBack}
          onContinue={() => goNext()}
        />
        <AppToast
          visible={toast.visible}
          title={toast.title}
          message={toast.message}
          onClose={() => setToast((prev) => ({ ...prev, visible: false }))}
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <CinematicStep
        stepIndex={index}
        stepCount={STEPS.length}
        title={step.title}
        subtitle={step.subtitle}
        fieldLabel={step.label}
        value={typeof draft[step.key] === 'string' ? draft[step.key] : ''}
        onChangeText={(text) => setField(step.key, text)}
        placeholder={step.placeholder}
        keyboardType={step.keyboardType || 'default'}
        autoCapitalize={step.autoCapitalize || 'sentences'}
        multiline={Boolean(step.multiline)}
        secureTextEntry={step.key === 'password'}
        choices={step.type === 'choice' || step.type === 'multi' ? step.choices : undefined}
        selectedChoice={step.type === 'choice' ? draft[step.key] : undefined}
        onSelectChoice={(choice) => setField(step.key, choice)}
        multiSelect={step.type === 'multi'}
        selectedChoices={step.type === 'multi' ? draft[step.key] || [] : []}
        onToggleChoice={(choice) => toggleMulti(step.key, choice)}
        gridOptions={
          step.type === 'grid' || step.type === 'grid-multi' || step.type === 'city'
            ? step.options
            : undefined
        }
        gridMulti={step.type === 'grid-multi'}
        gridColumns={step.columns || 2}
        cityMode={step.type === 'city'}
        selectedGrid={
          step.type === 'grid-multi' || step.type === 'grid' || step.type === 'city'
            ? draft[step.key]
            : undefined
        }
        onSelectGrid={onSelectGrid}
        dateValue={step.type === 'date' ? draft.birthday || '1998-01-15' : undefined}
        onChangeDate={(value) => setField('birthday', value)}
        canContinue={canContinue}
        loading={loading}
        continueLabel={index === STEPS.length - 1 ? 'Enter Handles' : 'Continue'}
        onSkip={step.skippable ? () => goNext() : undefined}
        onBack={goBack}
        onContinue={() => goNext()}
      />
      <AppToast
        visible={toast.visible}
        title={toast.title}
        message={toast.message}
        onClose={() => setToast((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
};

export default SignupWizardScreen;
