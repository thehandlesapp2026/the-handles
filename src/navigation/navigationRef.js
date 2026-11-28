import { createNavigationContainerRef } from '@react-navigation/native';

export const navigationRef = createNavigationContainerRef();

export const openFromPushData = (data = {}) => {
  if (!navigationRef.isReady()) return;
  const route = data.route || data.screen;
  if (!route) return;

  if (route === 'Subscription') {
    navigationRef.navigate('MainTabs', { screen: 'Profile', params: { screen: 'Subscription' } });
    return;
  }
  if (route === 'FaceVerify' || route === 'EmailVerify') {
    navigationRef.navigate('Auth', {
      screen: 'SignupWizard',
      params: { verifyOnly: true },
    });
    return;
  }
  if (route === 'Matches' || route === 'Chat') {
    navigationRef.navigate('MainTabs', { screen: 'Matches' });
    return;
  }
  if (route === 'Likes') {
    navigationRef.navigate('MainTabs', { screen: 'Likes' });
    return;
  }
  if (route === 'Discover') {
    navigationRef.navigate('MainTabs', { screen: 'Discover' });
  }
};
