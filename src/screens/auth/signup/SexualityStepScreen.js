import React, { useState } from 'react';
import CinematicStep from '../../../components/onboarding/CinematicStep';
import { SEXUALITY_OPTIONS } from '../../../data/onboardingOptions';

/**
 * Standalone sexual orientation screen — Straight, Gay, Bisexual, and more.
 */
const SexualityStepScreen = ({ navigation, route }) => {
  const draft = route.params?.draft || {};
  const [sexuality, setSexuality] = useState(draft.sexuality || '');
  const onDone = route.params?.onDone;

  const finish = () => {
    const nextDraft = { ...draft, sexuality };
    if (typeof onDone === 'function') {
      onDone(nextDraft);
      return;
    }
    navigation.goBack();
  };

  return (
    <CinematicStep
      title="What’s your sexual orientation?"
      subtitle="This helps us show you better matches. Private to your filters & profile."
      choices={SEXUALITY_OPTIONS.map((row) => row.id)}
      selectedChoice={sexuality}
      onSelectChoice={setSexuality}
      canContinue={Boolean(sexuality)}
      continueLabel="Continue"
      skipLabel="Skip"
      onSkip={() => {
        const nextDraft = { ...draft, sexuality: sexuality || '' };
        if (typeof onDone === 'function') {
          onDone(nextDraft);
          return;
        }
        navigation.goBack();
      }}
      onBack={() => navigation.goBack()}
      onContinue={finish}
    />
  );
};

export default SexualityStepScreen;
