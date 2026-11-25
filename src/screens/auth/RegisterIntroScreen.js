import React, { useEffect } from 'react';
import { View } from 'react-native';

/** Legacy entry — always continue into the Figma signup wizard. */
const RegisterIntroScreen = ({ navigation, route }) => {
  useEffect(() => {
    navigation.replace('SignupWizard', { draft: route.params?.draft || {} });
  }, [navigation, route.params?.draft]);

  return <View style={{ flex: 1, backgroundColor: '#FFFFFF' }} />;
};

export default RegisterIntroScreen;
