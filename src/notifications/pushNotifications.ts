import { PermissionsAndroid, Platform } from 'react-native';
import notifee, {
  AndroidImportance,
  AuthorizationStatus as NotifeeAuthStatus,
  EventType,
} from '@notifee/react-native';
import {
  deleteToken,
  getInitialNotification,
  getMessaging,
  getToken,
  onMessage,
  onNotificationOpenedApp,
  onTokenRefresh,
  RemoteMessage,
} from '@react-native-firebase/messaging';
import {
  registerDeviceTokenApi,
  removeDeviceTokenApi,
} from '../api/orderApi';
import { OrderStatus } from '../types/models';

export const ORDER_CHANNEL_ID = 'iumami_orders';

let channelCreated = false;

export async function ensureOrderNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android' || channelCreated) {
    return;
  }

  try {
    await notifee.createChannel({
      id: ORDER_CHANNEL_ID,
      name: 'Order Updates',
      description: 'Live alerts when your iUMAMi order is accepted, picked up, or delivered',
      importance: AndroidImportance.HIGH,
      sound: 'default',
      vibration: true,
    });
    channelCreated = true;
  } catch {
    // Ignore if Notifee native module isn't rebuilt yet
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      if (typeof Platform.Version === 'number' && Platform.Version >= 33) {
        const result = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
        );
        return result === PermissionsAndroid.RESULTS.GRANTED;
      }
      return true;
    }

    const settings = await notifee.requestPermission();
    return (
      settings.authorizationStatus === NotifeeAuthStatus.AUTHORIZED ||
      settings.authorizationStatus === NotifeeAuthStatus.PROVISIONAL
    );
  } catch {
    return false;
  }
}

export async function registerPushTokenWithBackend(): Promise<string | null> {
  const granted = await requestNotificationPermission();
  if (!granted) {
    return null;
  }

  await ensureOrderNotificationChannel();

  try {
    const messaging = getMessaging();
    const token = await getToken(messaging);
    if (!token) {
      return null;
    }

    await registerDeviceTokenApi({
      token,
      platform: Platform.OS === 'ios' ? 'ios' : 'android',
      device_name: Platform.OS === 'ios' ? 'iOS Device' : 'Android Device',
    });

    return token;
  } catch {
    return null;
  }
}

export async function deleteLocalFcmToken(): Promise<void> {
  try {
    const messaging = getMessaging();
    await deleteToken(messaging);
  } catch {
    // Ignore native Firebase cleanup errors
  }
}

export async function unregisterPushTokenFromBackend(
  knownToken?: string | null
): Promise<string | null> {
  let token: string | null = knownToken ?? null;

  try {
    if (!token) {
      const messaging = getMessaging();
      token = await getToken(messaging).catch(() => null);
    }
    if (token) {
      await removeDeviceTokenApi(token).catch(() => {});
    }
  } catch {
    // Ignore network or native errors during logout
  } finally {
    // Always invalidate local FCM token so a logged-out device cannot receive stale pushes
    await deleteLocalFcmToken();
  }

  return token;
}

function extractOrderId(data?: Record<string, unknown>): number | null {
  const raw = data?.order_id;
  if (raw === undefined || raw === null) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

interface NotificationListenerCallbacks {
  onOpenOrder: (orderId: number) => void;
  onOrderStatusReceived?: (orderId: number, status?: OrderStatus) => void;
  onTokenRefreshed?: (token: string) => void;
  isAuthenticated?: () => boolean | Promise<boolean>;
}

export function setupPushNotificationListeners({
  onOpenOrder,
  onOrderStatusReceived,
  onTokenRefreshed,
  isAuthenticated,
}: NotificationListenerCallbacks): () => void {
  ensureOrderNotificationChannel();
  const canDeliver = async (): Promise<boolean> =>
    isAuthenticated ? Boolean(await isAuthenticated()) : true;

  let unsubMessage: (() => void) | null = null;
  let unsubOpened: (() => void) | null = null;
  let unsubRefresh: (() => void) | null = null;
  let unsubNotifee: (() => void) | null = null;

  try {
    const messaging = getMessaging();

    // 1. Foreground FCM push -> display crisp Notifee heads-up notification + live store update
    unsubMessage = onMessage(messaging, async (remoteMessage: RemoteMessage) => {
      if (!(await canDeliver())) {
        return;
      }

      const title =
        remoteMessage.notification?.title || 'iUMAMi Order Update';
      const body =
        remoteMessage.notification?.body || 'Your order status has been updated.';
      const data = remoteMessage.data ?? {};
      const orderId = extractOrderId(data);
      const status =
        typeof data.status === 'string'
          ? (data.status as OrderStatus)
          : undefined;

      if (orderId && onOrderStatusReceived) {
        onOrderStatusReceived(orderId, status);
      }

      try {
        await ensureOrderNotificationChannel();
        await notifee.displayNotification({
          title,
          body,
          data: Object.fromEntries(
            Object.entries(data).map(([k, v]) => [k, String(v)])
          ),
          android: {
            channelId: ORDER_CHANNEL_ID,
            importance: AndroidImportance.HIGH,
            pressAction: { id: 'default' },
            sound: 'default',
          },
        });
      } catch {
        // Ignore foreground banner errors
      }
    });

    // 2. User tapped a foreground Notifee notification
    unsubNotifee = notifee.onForegroundEvent(async ({ type, detail }) => {
      if (type === EventType.PRESS && (await canDeliver())) {
        const orderId = extractOrderId(detail.notification?.data);
        if (orderId) {
          onOpenOrder(orderId);
        }
      }
    });

    // 3. User tapped an FCM notification while app was in background
    unsubOpened = onNotificationOpenedApp(
      messaging,
      async (remoteMessage: RemoteMessage) => {
        if (!(await canDeliver())) {
          return;
        }
        const orderId = extractOrderId(remoteMessage.data);
        if (orderId) {
          onOpenOrder(orderId);
        }
      }
    );

    // 4. App launched from killed/quit state via FCM notification tap
    getInitialNotification(messaging)
      .then(async (initialMessage) => {
        if (!initialMessage || !(await canDeliver())) {
          return;
        }
        const orderId = extractOrderId(initialMessage.data);
        if (orderId) {
          onOpenOrder(orderId);
        }
      })
      .catch(() => {});

    // 5. FCM token rotated -> keep backend device_tokens synced
    unsubRefresh = onTokenRefresh(messaging, (newToken: string) => {
      if (newToken && onTokenRefreshed) {
        onTokenRefreshed(newToken);
      }
    });
  } catch {
    // Gracefully skip if Firebase native module isn't linked yet
  }

  return () => {
    unsubMessage?.();
    unsubOpened?.();
    unsubRefresh?.();
    unsubNotifee?.();
  };
}
