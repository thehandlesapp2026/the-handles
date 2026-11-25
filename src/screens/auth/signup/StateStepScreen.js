import React, { useState } from 'react';
import CinematicStep from '../../../components/onboarding/CinematicStep';

const StateStepScreen = ({ navigation, route }) => {
  const draft = route.params?.draft || {};
  const [state, setState] = useState(draft.state || '');

  return (
    <CinematicStep
      stepLabel="2 of 4"
      title="Which state?"
      subtitle="This stays private — only used for better matches."
      value={state}
      onChangeText={setState}
      placeholder="Tamil Nadu"
      autoCapitalize="words"
      canContinue={state.trim().length > 1}
      onBack={() => navigation.goBack()}
      onContinue={() =>
        navigation.navigate('SignupAge', {
          draft: { ...draft, state: state.trim() },
        })
      }
    />
  );
};

export default StateStepScreen;
