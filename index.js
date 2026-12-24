/**
 * @format
 */

import { AppRegistry } from 'react-native';
import notifee from '@notifee/react-native';
import {
  getMessaging,
  setBackgroundMessageHandler,
} from '@react-native-firebase/messaging';
import App from './App';
import { name as appName } from './app.json';

// Handle FCM background/quit-state messages cleanly (Android displays notification payload natively)
try {
  const messaging = getMessaging();
  setBackgroundMessageHandler(messaging, async () => {
    // System tray notification is already rendered by FCM from Laravel's notification payload.
  });
} catch {
  // Ignore if native Firebase app isn't initialized yet
}

notifee.onBackgroundEvent(async () => {
  // Handled on app launch via getInitialNotification / onNotificationOpenedApp
});

AppRegistry.registerComponent(appName, () => App);
