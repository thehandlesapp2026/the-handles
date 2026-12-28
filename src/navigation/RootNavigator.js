import React, { useEffect } from 'react';
import { Linking } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTheme } from '../theme';
import SplashScreen from '../screens/SplashScreen';
import WelcomeScreen from '../screens/auth/WelcomeScreen';
import AuthStack from './AuthStack';
import MainTabs from './MainTabs';
import ProfileSetupScreen from '../screens/onboarding/ProfileSetupScreen';
import VerifyRequiredScreen from '../screens/auth/VerifyRequiredScreen';
import LegalDocumentScreen from '../screens/legal/LegalDocumentScreen';
import SuccessHost from '../components/SuccessHost';
import AppAlertHost from '../components/AppAlertHost';
import {
  flushPendingPushNavigation,
  navigationRef,
  openFromShareUrl,
} from './navigationRef';

const Stack = createNativeStackNavigator();

/**
 * Always open on Splash so the Figma open sequence plays on every cold start
 * (teal pulses → invert → logo rises → Handles wordmark → landing).
 * SplashScreen then routes to Welcome / Auth / MainTabs.
 */
const RootNavigator = () => {
  const { theme } = useTheme();

  useEffect(() => {
    const handleUrl = ({ url }) => openFromShareUrl(url);
    Linking.getInitialURL().then((url) => {
      if (url) openFromShareUrl(url);
    });
    const sub = Linking.addEventListener('url', handleUrl);
    return () => sub.remove();
  }, []);

  const navigationTheme = {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      primary: theme.colors.primary,
      background: theme.colors.background,
      card: theme.colors.surface,
      text: theme.colors.textPrimary,
      border: theme.colors.border,
      notification: theme.colors.secondary,
    },
  };

  return (
    <NavigationContainer
      ref={navigationRef}
      theme={navigationTheme}
      onReady={flushPendingPushNavigation}
      onStateChange={flushPendingPushNavigation}
    >
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{ headerShown: false, animation: 'fade' }}
      >
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Welcome" component={WelcomeScreen} />
        <Stack.Screen name="Auth" component={AuthStack} />
        <Stack.Screen name="ProfileSetup" component={ProfileSetupScreen} />
        <Stack.Screen name="MainTabs" component={MainTabs} />
        <Stack.Screen
          name="VerifyEmail"
          component={VerifyRequiredScreen}
          options={{ animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="LegalDocument"
          component={LegalDocumentScreen}
          options={{ animation: 'slide_from_right' }}
        />
      </Stack.Navigator>
      <SuccessHost />
      <AppAlertHost />
    </NavigationContainer>
  );
};

export default RootNavigator;
