import React, { useState } from 'react';
import CinematicStep from '../../../components/onboarding/CinematicStep';

const CityStepScreen = ({ navigation, route }) => {
  const draft = route.params?.draft || {};
  const [city, setCity] = useState(draft.city || '');

  return (
    <CinematicStep
      stepLabel="1 of 4"
      title="Where do you live?"
      subtitle="Share your city so we can show people nearby."
      value={city}
      onChangeText={setCity}
      placeholder="Chennai"
      autoCapitalize="words"
      canContinue={city.trim().length > 1}
      onBack={() => navigation.goBack()}
      onContinue={() =>
        navigation.navigate('SignupState', {
          draft: { ...draft, city: city.trim() },
        })
      }
    />
  );
};

export default CityStepScreen;
