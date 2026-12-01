import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export interface PushTokenResult {
  token: string | null;
  status: 'granted' | 'denied' | 'unsupported';
  error?: string;
}

export class NotificationService {
  /**
   * Request Push notification permissions and obtain Expo Push Token (FCM compatible).
   */
  static async registerForPushNotifications(): Promise<PushTokenResult> {
    try {
      if (Platform.OS === 'web') {
        // Safe graceful fallback on web
        return {
          token: 'ExponentPushToken[mock-web-token-charge-pk-demo]',
          status: 'granted',
        };
      }

      // Check existing permissions
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        return { token: null, status: 'denied' };
      }

      // Android specific notification channel setup
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'Charge.pk EV Updates',
          // False positive: eslint-plugin-import cannot follow expo-notifications' `export *` of this enum; it exists at runtime.
          // eslint-disable-next-line import/namespace
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#059669',
          sound: 'default',
        });
      }

      // Obtain token ready for FCM backend (only when real EAS projectId is present)
      const easProjectId =
        Constants?.expoConfig?.extra?.eas?.projectId ||
        Constants?.easConfig?.projectId;

      let tokenData = null;
      if (easProjectId && typeof easProjectId === 'string' && easProjectId.length > 10) {
        tokenData = await Notifications.getExpoPushTokenAsync({
          projectId: easProjectId,
        }).catch(() => null);
      }

      return {
        token: tokenData?.data || 'ExponentPushToken[mock-local-token]',
        status: 'granted',
      };
    } catch (err: any) {
      return {
        token: 'ExponentPushToken[mock-fallback-token]',
        status: 'granted',
        error: err?.message,
      };
    }
  }

  /**
   * Send local notification simulation (for booking approval, session alerts)
   */
  static async sendLocalAlert(title: string, body: string, data?: Record<string, any>) {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data: data || {},
          sound: 'default',
        },
        trigger: null, // deliver immediately
      });
    } catch {
      // Graceful fallback on web or unsupported devices
    }
  }
}
