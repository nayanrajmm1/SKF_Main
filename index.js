/**
 * @format
 */

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {registerBackgroundNotificationHandler} from './src/services/pushNotifications';
import {STORAGE_KEYS} from './src/constants/app';

registerBackgroundNotificationHandler(async record => {
  const existing = await AsyncStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
  const list = existing ? JSON.parse(existing) : [];
  const next = [record, ...list].slice(0, 30);
  await AsyncStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(next));
});

AppRegistry.registerComponent(appName, () => App);
