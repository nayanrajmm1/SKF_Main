import {NativeModules, Platform} from 'react-native';
import notifee, {AndroidImportance} from '@notifee/react-native';
import {
  FirebaseMessagingTypes,
  AuthorizationStatus,
  getMessaging,
  getToken,
  onMessage,
  onTokenRefresh,
  requestPermission,
  setBackgroundMessageHandler,
} from '@react-native-firebase/messaging';
import {NotificationRecord} from '../types/app';

function hasMessagingNativeModule() {
  return Boolean(NativeModules.RNFBMessagingModule);
}

function hasNotifeeNativeModule() {
  return Boolean(NativeModules.NotifeeApiModule);
}

function buildNotificationRecord(message: FirebaseMessagingTypes.RemoteMessage): NotificationRecord {
  return {
    id: message.messageId || `notification_${Date.now()}`,
    title: message.notification?.title || 'Shri Krishna Furniture',
    body: message.notification?.body || '',
    read: false,
    receivedAt: new Date().toISOString(),
    receivedAtMs: Date.now(),
  };
}

export async function ensurePushPermission() {
  if (!hasMessagingNativeModule()) return false;
  const messaging = getMessaging();
  const status = await requestPermission(messaging);
  return (
    status === AuthorizationStatus.AUTHORIZED ||
    status === AuthorizationStatus.PROVISIONAL
  );
}

export async function getPushToken() {
  if (!hasMessagingNativeModule()) return null;
  const messaging = getMessaging();
  return getToken(messaging);
}

async function ensureAndroidChannel() {
  if (!hasNotifeeNativeModule() || Platform.OS !== 'android') return;
  await notifee.createChannel({
    id: 'default',
    name: 'Default',
    importance: AndroidImportance.HIGH,
  });
}

export async function displaySystemNotification(record: NotificationRecord) {
  if (!hasNotifeeNativeModule()) return;
  await ensureAndroidChannel();
  await notifee.displayNotification({
    title: record.title,
    body: record.body,
    android: {
      channelId: 'default',
      smallIcon: 'ic_launcher',
      pressAction: {
        id: 'default',
      },
    },
  });
}

export function watchForegroundMessages(
  callback: (record: NotificationRecord) => void,
) {
  if (!hasMessagingNativeModule()) return () => {};
  const messaging = getMessaging();
  return onMessage(messaging, async message => {
    const record = buildNotificationRecord(message);
    callback(record);
    await displaySystemNotification(record).catch(() => {});
  });
}

export function watchPushToken(
  callback: (token: string) => void,
) {
  if (!hasMessagingNativeModule()) return () => {};
  const messaging = getMessaging();
  return onTokenRefresh(messaging, callback);
}

export function registerBackgroundNotificationHandler(
  callback: (record: NotificationRecord) => Promise<void>,
) {
  if (!hasMessagingNativeModule()) return;
  setBackgroundMessageHandler(getMessaging(), async message => {
    const record = buildNotificationRecord(message);
    await callback(record);
    await displaySystemNotification(record).catch(() => {});
  });
}
