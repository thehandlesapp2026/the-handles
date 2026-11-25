import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTheme } from '../theme';
import SplashScreen from '../screens/SplashScreen';
import WelcomeScreen from '../screens/auth/WelcomeScreen';
import AuthStack from './AuthStack';
import MainTabs from './MainTabs';
import ProfileSetupScreen from '../screens/onboarding/ProfileSetupScreen';
import { resolveSessionRoute } from '../services/authService';
import { ACCENT, CANVAS } from '../theme/brand';

const Stack = createNativeStackNavigator();

const RootNavigator = () => {
  const { theme } = useTheme();
  const [boot, setBoot] = useState({ ready: false, initialRoute: 'Splash' });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const route = await resolveSessionRoute();
        if (!alive) return;
        // Fully signed-in users skip Welcome entirely.
        if (route && (route.name === 'MainTabs' || route.soft)) {
          setBoot({ ready: true, initialRoute: 'MainTabs' });
          return;
        }
        setBoot({ ready: true, initialRoute: 'Splash' });
      } catch (_) {
        if (alive) setBoot({ ready: true, initialRoute: 'Splash' });
      }
    })();
    return () => {
      alive = false;
    };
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

  if (!boot.ready) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: CANVAS,
        }}
      >
        <ActivityIndicator color={ACCENT} size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator
        initialRouteName={boot.initialRoute}
        screenOptions={{ headerShown: false, animation: 'fade' }}
      >
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Welcome" component={WelcomeScreen} />
        <Stack.Screen name="Auth" component={AuthStack} />
        <Stack.Screen name="ProfileSetup" component={ProfileSetupScreen} />
        <Stack.Screen name="MainTabs" component={MainTabs} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default RootNavigator;
