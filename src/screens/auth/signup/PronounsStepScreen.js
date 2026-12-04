import React, { useState } from 'react';
import CinematicStep from '../../../components/onboarding/CinematicStep';
import { PRONOUN_OPTIONS } from '../../../data/onboardingOptions';

/**
 * Standalone pronouns screen — used from Auth stack / profile edit flows.
 */
const PronounsStepScreen = ({ navigation, route }) => {
  const draft = route.params?.draft || {};
  const [pronouns, setPronouns] = useState(draft.pronouns || '');
  const onDone = route.params?.onDone;

  const continueNext = () => {
    const nextDraft = { ...draft, pronouns };
    if (typeof onDone === 'function') {
      onDone(nextDraft);
      return;
    }
    navigation.navigate('SexualityStep', { draft: nextDraft });
  };

  return (
    <CinematicStep
      title="What are your pronouns?"
      subtitle="Shown on your profile. You can change this later."
      choices={PRONOUN_OPTIONS.map((row) => row.id)}
      selectedChoice={pronouns}
      onSelectChoice={setPronouns}
      canContinue={Boolean(pronouns)}
      continueLabel="Continue"
      skipLabel="Skip"
      onSkip={() => {
        const nextDraft = { ...draft, pronouns: pronouns || '' };
        if (typeof onDone === 'function') {
          onDone(nextDraft);
          return;
        }
        navigation.navigate('SexualityStep', { draft: nextDraft });
      }}
      onBack={() => navigation.goBack()}
      onContinue={continueNext}
    />
  );
};

export default PronounsStepScreen;
