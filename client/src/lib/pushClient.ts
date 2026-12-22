import { apiRequest } from './apiClient';

export interface PushStatusResponse {
  configured: boolean;
  vapidPublicKey: string | null;
  activeSubscriptions: number;
  scheduledCount: number;
  iosNote: string;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const buffer = new ArrayBuffer(raw.length);
  const output = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i += 1) {
    output[i] = raw.charCodeAt(i);
  }
  return output;
}

export async function fetchPushStatus(): Promise<PushStatusResponse | null> {
  try {
    return await apiRequest<PushStatusResponse>('/integrations/push/status');
  } catch {
    return null;
  }
}

export async function subscribeRealWebPush(): Promise<{
  permission: NotificationPermission;
  subscribedServer: boolean;
  message: string;
}> {
  if (typeof Notification === 'undefined' || !('serviceWorker' in navigator)) {
    throw new Error('This browser does not support OS notifications or Service Workers.');
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return {
      permission,
      subscribedServer: false,
      message: 'Notification permission was denied in browser settings.',
    };
  }

  const registration = await navigator.serviceWorker.ready;
  const status = await fetchPushStatus();

  if (status?.configured && status.vapidPublicKey && 'PushManager' in window) {
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(status.vapidPublicKey),
    });
    const json = subscription.toJSON();
    await apiRequest('/integrations/push/subscribe', {
      method: 'POST',
      body: JSON.stringify({
        endpoint: json.endpoint,
        keys: json.keys,
      }),
    });
    return {
      permission,
      subscribedServer: true,
      message: 'Real Web Push subscribed! Background OS notifications are active.',
    };
  }

  return {
    permission,
    subscribedServer: false,
    message:
      'OS Notification permission granted! Add VAPID keys to server/.env to enable background closed-tab Web Push.',
  };
}

export async function sendTestRealNotification(title = 'Life Edit', body = 'Your real OS notification is live!'): Promise<string> {
  const status = await fetchPushStatus();
  if (status?.configured && status.activeSubscriptions > 0) {
    await apiRequest('/integrations/push/test', {
      method: 'POST',
      body: JSON.stringify({ title, body }),
    });
    return 'Sent via Web Push server to your OS notification tray!';
  }

  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
    throw new Error('Grant notification permission first.');
  }

  if ('serviceWorker' in navigator) {
    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification(title, {
      body,
      icon: '/icon.svg',
      badge: '/icon.svg',
    });
  } else {
    new Notification(title, { body, icon: '/icon.svg' });
  }
  return 'Sent real OS notification directly from this browser!';
}
