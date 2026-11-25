import React, { useState } from 'react';
import CinematicStep from '../../../components/onboarding/CinematicStep';

const GENDERS = ['Woman', 'Man', 'Non-binary', 'Prefer to self-describe'];

const GenderStepScreen = ({ navigation, route }) => {
  const draft = route.params?.draft || {};
  const [gender, setGender] = useState(draft.gender || '');

  const finish = () => {
    const parent = navigation.getParent();
    if (parent) {
      parent.reset({
        index: 0,
        routes: [{ name: 'MainTabs', params: { signupDraft: { ...draft, gender } } }],
      });
      return;
    }
    navigation.replace('MainTabs');
  };

  return (
    <CinematicStep
      stepLabel="4 of 4"
      title="How do you identify?"
      subtitle="Pick what feels right. You can update this later."
      choices={GENDERS}
      selectedChoice={gender}
      onSelectChoice={setGender}
      canContinue={Boolean(gender)}
      continueLabel="Finish"
      onBack={() => navigation.goBack()}
      onContinue={finish}
    />
  );
};

export default GenderStepScreen;
