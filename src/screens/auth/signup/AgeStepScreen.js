import React, { useState } from 'react';
import CinematicStep from '../../../components/onboarding/CinematicStep';

const AgeStepScreen = ({ navigation, route }) => {
  const draft = route.params?.draft || {};
  const [age, setAge] = useState(draft.age ? String(draft.age) : '');
  const ageNum = Number(age);
  const valid = Number.isFinite(ageNum) && ageNum >= 18 && ageNum <= 99;

  return (
    <CinematicStep
      stepLabel="3 of 4"
      title="How old are you?"
      subtitle="You must be 18 or older. Age shows on your profile."
      value={age}
      onChangeText={(text) => setAge(text.replace(/[^0-9]/g, '').slice(0, 2))}
      placeholder="24"
      keyboardType="number-pad"
      canContinue={valid}
      onBack={() => navigation.goBack()}
      onContinue={() =>
        navigation.navigate('SignupGender', {
          draft: { ...draft, age: ageNum },
        })
      }
    />
  );
};

export default AgeStepScreen;
