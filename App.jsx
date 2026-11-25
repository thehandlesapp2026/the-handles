import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { ThemeProvider } from './src/theme';
import RootNavigator from './src/navigation/RootNavigator';
import store from './src/redux/store';
import { bootstrapFirebaseMessaging } from './src/services/firebaseApp';
import { getAccessToken } from './src/services/apiClient';
import { connectSocket } from './src/services/socketService';
import NotificationHost from './src/components/NotificationHost';
import { INK } from './src/theme/brand';

function App() {
  useEffect(() => {
    (async () => {
      try {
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
          <StatusBar barStyle="light-content" backgroundColor={INK} />
          <RootNavigator />
          <NotificationHost />
        </ThemeProvider>
      </SafeAreaProvider>
    </Provider>
  );
}

export default App;
