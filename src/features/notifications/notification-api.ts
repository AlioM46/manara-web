import { apiRequest } from '../../lib/api';

type NotificationRecord = Record<string, unknown>;

const NOTIFICATIONS_UPDATED_EVENT = 'notifications:updated';
const UNREAD_NOTIFICATIONS_STORAGE_KEY = 'notifications-unread-count';

export type NotificationItem = {
  id: number | string;
  title: string;
  description: string;
  date: string;
  time: string;
  createdAt: string | null;
  isRead: boolean;
  type: string | null;
  raw: unknown;
};

type NotificationResponse = {
  success?: boolean;
  message?: string;
  data?: unknown;
  notifications?: unknown;
  unread_count?: unknown;
  count?: unknown;
};

function asRecord(value: unknown): NotificationRecord | null {
  return value && typeof value === 'object' ? (value as NotificationRecord) : null;
}

function getNestedRecord(source: NotificationRecord | null, key: string) {
  return asRecord(source?.[key]);
}

function getString(source: NotificationRecord | null, keys: string[]) {
  for (const key of keys) {
    const value = source?.[key];

    if (typeof value === 'string' && value.trim()) {
      return value;
    }
  }

  return null;
}

function getNumber(source: NotificationRecord | null, keys: string[]) {
  for (const key of keys) {
    const value = source?.[key];

    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }

    if (typeof value === 'string' && value.trim()) {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }

  return null;
}

function getIdentifier(source: NotificationRecord | null, keys: string[]) {
  for (const key of keys) {
    const value = source?.[key];

    if (typeof value === 'string' && value.trim() && value.trim() !== '0') {
      return value.trim();
    }

    if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
      return value;
    }
  }

  return null;
}

function formatNotificationDateParts(value: string | null) {
  if (!value) {
    return {
      createdAt: null,
      date: 'بدون تاريخ',
      time: '',
    };
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return {
      createdAt: value,
      date: value,
      time: '',
    };
  }

  return {
    createdAt: parsed.toISOString(),
    date: new Intl.DateTimeFormat('ar', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(parsed),
    time: new Intl.DateTimeFormat('ar', {
      hour: 'numeric',
      minute: '2-digit',
    }).format(parsed),
  };
}

function extractNotificationArray(payload: NotificationResponse | unknown): unknown[] {
  if (Array.isArray(payload)) {
    return payload;
  }

  const record = asRecord(payload);
  if (!record) {
    return [];
  }

  for (const key of ['data', 'notifications']) {
    const value = record[key];
    if (Array.isArray(value)) {
      return value;
    }
  }

  const dataRecord = asRecord(record.data);
  if (!dataRecord) {
    return [];
  }

  for (const key of ['data', 'notifications', 'items']) {
    const value = dataRecord[key];
    if (Array.isArray(value)) {
      return value;
    }
  }

  return [];
}

function extractUnreadCount(payload: NotificationResponse | unknown) {
  if (typeof payload === 'number' && Number.isFinite(payload)) {
    return payload;
  }

  const record = asRecord(payload);
  if (!record) {
    return null;
  }

  const directCount = getNumber(record, ['unread_count', 'count', 'total']);
  if (directCount !== null) {
    return directCount;
  }

  const dataRecord = asRecord(record.data);
  if (!dataRecord) {
    return null;
  }

  return getNumber(dataRecord, ['unread_count', 'count', 'total']);
}

function isReadNotification(record: NotificationRecord | null) {
  if (!record) {
    return false;
  }

  if (record.is_read === true || record.read === true) {
    return true;
  }

  const readAt = getString(record, ['read_at', 'readAt']);
  return Boolean(readAt);
}

function mapNotification(item: unknown, index: number): NotificationItem {
  const record = asRecord(item);
  const dataRecord = getNestedRecord(record, 'data');
  const createdAtValue =
    getString(record, ['created_at', 'createdAt', 'sent_at', 'updated_at', 'date']) ??
    getString(dataRecord, ['created_at', 'createdAt', 'sent_at', 'updated_at', 'date']);
  const formattedDate = formatNotificationDateParts(createdAtValue);
  const title =
    getString(record, ['title', 'subject', 'heading', 'name']) ??
    getString(dataRecord, ['title', 'subject', 'heading', 'name']) ??
    'إشعار جديد';
  const description =
    getString(record, ['description', 'body', 'message', 'text']) ??
    getString(dataRecord, ['description', 'body', 'message', 'text']) ??
    'لا يوجد تفاصيل إضافية.';

  return {
    id: getIdentifier(record, ['id', 'notification_id', 'uuid']) ?? `notification-${index}`,
    title,
    description,
    date: formattedDate.date,
    time: formattedDate.time,
    createdAt: formattedDate.createdAt,
    isRead: isReadNotification(record),
    type: getString(record, ['type', 'category']) ?? getString(dataRecord, ['type', 'category']),
    raw: item,
  };
}

function writeStoredUnreadNotificationsCount(count: number) {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(UNREAD_NOTIFICATIONS_STORAGE_KEY, String(Math.max(0, count)));
}

export function readStoredUnreadNotificationsCount() {
  if (typeof window === 'undefined') {
    return 0;
  }

  const rawValue = window.localStorage.getItem(UNREAD_NOTIFICATIONS_STORAGE_KEY);
  const parsed = rawValue ? Number(rawValue) : 0;

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function notifyNotificationsUpdated(count?: number) {
  if (typeof window === 'undefined') {
    return;
  }

  if (typeof count === 'number') {
    writeStoredUnreadNotificationsCount(count);
  }

  window.dispatchEvent(new CustomEvent<number | undefined>(NOTIFICATIONS_UPDATED_EVENT, { detail: count }));
}

export function subscribeToNotificationUpdates(listener: (count?: number) => void) {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const wrappedListener = (event: Event) => {
    const detail = event instanceof CustomEvent ? (event.detail as number | undefined) : undefined;
    listener(detail);
  };

  window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, wrappedListener);

  return () => {
    window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, wrappedListener);
  };
}

function countUnreadNotifications(items: NotificationItem[]) {
  return items.reduce((count, item) => count + (item.isRead ? 0 : 1), 0);
}

export async function getNotifications(token: string) {
  const payload = await apiRequest<NotificationResponse>('/api/notifications', {
    method: 'GET',
    token,
  });

  const items = extractNotificationArray(payload).map(mapNotification);
  notifyNotificationsUpdated(countUnreadNotifications(items));

  return items;
}

export async function getUnreadNotifications(token: string) {
  const payload = await apiRequest<NotificationResponse>('/api/notifications/unread', {
    method: 'GET',
    token,
  });

  const items = extractNotificationArray(payload).map(mapNotification);
  notifyNotificationsUpdated(items.length);

  return items;
}

export async function getUnreadNotificationsCount(token: string) {
  const payload = await apiRequest<NotificationResponse>('/api/notifications/unread-count', {
    method: 'GET',
    token,
  });

  const count = extractUnreadCount(payload) ?? 0;
  notifyNotificationsUpdated(count);

  return count;
}

export async function markAllNotificationsAsRead(token: string) {
  const payload = await apiRequest<NotificationResponse>('/api/notifications/mark-all-read', {
    method: 'POST',
    token,
  });

  notifyNotificationsUpdated(0);
  return payload;
}
