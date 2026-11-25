import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import LoginScreen from '../screens/auth/LoginScreen';
import PhoneVerifyScreen from '../screens/auth/PhoneVerifyScreen';
import ProfileSetupScreen from '../screens/onboarding/ProfileSetupScreen';
import SignupWizardScreen from '../screens/auth/signup/SignupWizardScreen';

const Stack = createNativeStackNavigator();

const AuthStack = () => (
  <Stack.Navigator
    initialRouteName="SignupWizard"
    screenOptions={{
      headerShown: false,
      animation: 'fade_from_bottom',
      contentStyle: { backgroundColor: '#FFFFFF' },
    }}
  >
    <Stack.Screen name="SignupWizard" component={SignupWizardScreen} />
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="PhoneVerify" component={PhoneVerifyScreen} />
    <Stack.Screen name="ProfileSetup" component={ProfileSetupScreen} />
  </Stack.Navigator>
);

export default AuthStack;
