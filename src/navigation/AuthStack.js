import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import LoginScreen from '../screens/auth/LoginScreen';
import LoginSuccessScreen from '../screens/auth/LoginSuccessScreen';
import PhoneLoginScreen from '../screens/auth/PhoneLoginScreen';
import PhoneOtpScreen from '../screens/auth/PhoneOtpScreen';
import PhoneVerifyScreen from '../screens/auth/PhoneVerifyScreen';
import ProfileSetupScreen from '../screens/onboarding/ProfileSetupScreen';
import SignupWizardScreen from '../screens/auth/signup/SignupWizardScreen';
import PronounsStepScreen from '../screens/auth/signup/PronounsStepScreen';
import SexualityStepScreen from '../screens/auth/signup/SexualityStepScreen';
import CountryCodeScreen from '../screens/auth/CountryCodeScreen';
import LegalDocumentScreen from '../screens/legal/LegalDocumentScreen';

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
    <Stack.Screen
      name="PronounsStep"
      component={PronounsStepScreen}
      options={{ animation: 'slide_from_right' }}
    />
    <Stack.Screen
      name="SexualityStep"
      component={SexualityStepScreen}
      options={{ animation: 'slide_from_right' }}
    />
    <Stack.Screen
      name="CountryCode"
      component={CountryCodeScreen}
      options={{ animation: 'slide_from_right' }}
    />
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="PhoneLogin" component={PhoneLoginScreen} />
    <Stack.Screen name="PhoneOtp" component={PhoneOtpScreen} />
    <Stack.Screen
      name="LoginSuccess"
      component={LoginSuccessScreen}
      options={{ animation: 'fade', gestureEnabled: false }}
    />
    <Stack.Screen name="PhoneVerify" component={PhoneVerifyScreen} />
    <Stack.Screen name="ProfileSetup" component={ProfileSetupScreen} />
    <Stack.Screen
      name="LegalDocument"
      component={LegalDocumentScreen}
      options={{ animation: 'slide_from_right' }}
    />
  </Stack.Navigator>
);

export default AuthStack;
