/**
 * @format
 */
import { AppRegistry } from 'react-native';
import {
  getMessaging,
  setBackgroundMessageHandler,
} from '@react-native-firebase/messaging';
import App from './App';
import { name as appName } from './app.json';
import {
  displayFromRemoteMessage,
  registerNotifeeBackground,
} from './src/services/systemPush';

// Must be registered outside React — handles data pushes when app is backgrounded.
try {
  const messaging = getMessaging();
  setBackgroundMessageHandler(messaging, async (remoteMessage) => {
    // If FCM already includes a `notification` block, Android shows it.
    // Display locally only for data-only messages so we don't double up.
    if (remoteMessage?.notification?.title || remoteMessage?.notification?.body) {
      return;
    }
    await displayFromRemoteMessage(remoteMessage);
  });
  registerNotifeeBackground();
} catch (_) {
  // Native Firebase module missing in some builds.
}

AppRegistry.registerComponent(appName, () => App);
