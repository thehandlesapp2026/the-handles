import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { ThemeProvider } from './src/theme';
import RootNavigator from './src/navigation/RootNavigator';
import store from './src/redux/store';
import { bootstrapFirebaseMessaging } from './src/services/firebaseApp';
import { getAccessToken } from './src/services/apiClient';
import { loadAssetCatalog } from './src/services/assetCatalog';
import { connectSocket } from './src/services/socketService';
import NotificationHost from './src/components/NotificationHost';
import PrivacyOverlay from './src/components/PrivacyOverlay';

function App() {
  useEffect(() => {
    (async () => {
      try {
        await loadAssetCatalog();
        if (await getAccessToken()) {
          await bootstrapFirebaseMessaging();
          await connectSocket().catch(() => {});
        }
      } catch (error) {
        // eslint-disable-next-line no-console
        console.warn('FCM setup skipped:', error?.message || error);
      }
    })();
  }, []);

  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <ThemeProvider initialMode="light">
          {/* Match Figma open start (teal) until SplashScreen takes over */}
          <StatusBar barStyle="light-content" backgroundColor="#00ABBB" />
          <RootNavigator />
          <NotificationHost />
          <PrivacyOverlay />
        </ThemeProvider>
      </SafeAreaProvider>
    </Provider>
  );
}

export default App;
