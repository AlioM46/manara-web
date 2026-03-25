import { useEffect, useState } from 'react';
import { AlertCircle, Bell, RefreshCcw, Wallet } from 'lucide-react';
import { motion } from 'motion/react';
import { Header } from '../components/layout/Header';
import { useAuth } from '../features/auth/AuthContext';
import {
  getNotifications,
  getUnreadNotifications,
  getUnreadNotificationsCount,
  markAllNotificationsAsRead,
  type NotificationItem,
} from '../features/notifications/notification-api';
import { ApiError } from '../lib/api';
import { cn } from '../lib/cn';

type NotificationFilter = 'all' | 'unread';

function getNotificationIcon(notification: NotificationItem) {
  if (notification.type === 'wallet_topup') {
    return Wallet;
  }

  return Bell;
}

export function NotificationsPage() {
  const { session } = useAuth();
  const [filter, setFilter] = useState<NotificationFilter>('all');
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isCancelled = false;

    async function loadNotifications() {
      if (!session?.token) {
        setError('لا يوجد رمز دخول صالح لجلب الإشعارات.');
        setNotifications([]);
        setUnreadCount(0);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError('');
      setActionError('');

      try {
        const [items, count] = await Promise.all([
          filter === 'unread' ? getUnreadNotifications(session.token) : getNotifications(session.token),
          getUnreadNotificationsCount(session.token),
        ]);

        if (!isCancelled) {
          setNotifications(items);
          setUnreadCount(count);
        }
      } catch (err) {
        if (isCancelled) {
          return;
        }

        if (err instanceof ApiError && err.status === 401) {
          setError('انتهت الجلسة أو أن رمز الدخول غير صالح. سجل الدخول مرة أخرى.');
        } else if (err instanceof Error) {
          setError(err.message);
        } else {
          setError('تعذر جلب الإشعارات حالياً.');
        }

        setNotifications([]);
        setUnreadCount(0);
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadNotifications();

    return () => {
      isCancelled = true;
    };
  }, [filter, reloadKey, session?.token]);

  async function handleMarkAllAsRead() {
    if (!session?.token) {
      setActionError('لا يمكن تحديث الإشعارات بدون تسجيل الدخول.');
      return;
    }

    setActionError('');
    setIsMarkingAll(true);

    try {
      await markAllNotificationsAsRead(session.token);
      setNotifications((current) =>
        filter === 'unread' ? [] : current.map((notification) => ({ ...notification, isRead: true })),
      );
      setUnreadCount(0);
    } catch (err) {
      if (err instanceof Error) {
        setActionError(err.message);
      } else {
        setActionError('تعذر تحديد جميع الإشعارات كمقروءة.');
      }
    } finally {
      setIsMarkingAll(false);
    }
  }

  return (
    <div className="min-h-full bg-gray-50 pb-24" dir="rtl">
      <Header title="الإشعارات" />

      <div className="px-6 mt-4 space-y-4">
        <div className="bg-white rounded-[28px] p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <p className="text-sm text-gray-900 font-medium">مركز الإشعارات</p>
              <p className="text-xs text-gray-400 mt-1">{unreadCount} إشعار غير مقروء</p>
            </div>
            <button
              onClick={handleMarkAllAsRead}
              disabled={isLoading || isMarkingAll || unreadCount === 0}
              className="px-4 py-2 rounded-2xl border border-brand-purple/20 text-brand-purple text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-brand-purple/5 transition-colors"
            >
              {isMarkingAll ? 'جارٍ التحديث...' : 'تحديد الكل كمقروء'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setFilter('all')}
              className={cn(
                'px-4 py-2 rounded-2xl text-sm font-medium transition-colors',
                filter === 'all' ? 'bg-brand-purple text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200',
              )}
            >
              الكل
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={cn(
                'px-4 py-2 rounded-2xl text-sm font-medium transition-colors',
                filter === 'unread' ? 'bg-brand-purple text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200',
              )}
            >
              غير المقروءة
            </button>
          </div>
        </div>

        {actionError ? (
          <div className="rounded-[24px] border border-red-100 bg-red-50/70 px-4 py-3 text-sm text-red-500">{actionError}</div>
        ) : null}

        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={`notification-skeleton-${index}`} className="bg-white p-5 rounded-3xl border border-gray-100 animate-pulse">
                <div className="flex gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-gray-100 shrink-0" />
                  <div className="flex-1 space-y-3">
                    <div className="flex justify-between gap-3">
                      <div className="h-4 w-32 rounded-full bg-gray-100" />
                      <div className="h-4 w-20 rounded-full bg-gray-100" />
                    </div>
                    <div className="h-3 w-full rounded-full bg-gray-100" />
                    <div className="h-3 w-2/3 rounded-full bg-gray-100" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="border border-red-100 rounded-[28px] p-6 text-center bg-red-50/40">
            <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-500 flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-6 h-6" />
            </div>
            <p className="text-sm text-red-500 leading-relaxed mb-4">{error}</p>
            <button
              onClick={() => {
                setReloadKey((current) => current + 1);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl border border-brand-purple text-brand-purple text-sm font-medium hover:bg-brand-purple/5 transition-colors"
            >
              <RefreshCcw className="w-4 h-4" />
              إعادة المحاولة
            </button>
          </div>
        ) : notifications.length === 0 ? (
          <div className="bg-white p-8 rounded-[32px] border border-gray-100 text-center">
            <div className="w-14 h-14 rounded-3xl bg-gray-100 text-gray-400 flex items-center justify-center mx-auto mb-4">
              <Bell className="w-7 h-7" />
            </div>
            <h3 className="text-gray-900 text-sm font-medium mb-2">
              {filter === 'unread' ? 'لا توجد إشعارات غير مقروءة' : 'لا توجد إشعارات حالياً'}
            </h3>
            <p className="text-gray-400 text-xs leading-relaxed">
              {filter === 'unread'
                ? 'كل الإشعارات تمت قراءتها، وسيظهر الجديد هنا مباشرة.'
                : 'عند وصول أي إشعار جديد سيظهر هنا داخل هذا القسم.'}
            </p>
          </div>
        ) : (
          notifications.map((notification, index) => {
            const Icon = getNotificationIcon(notification);

            return (
              <motion.div
                key={notification.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className={cn(
                  'relative bg-white p-5 rounded-3xl border transition-all overflow-hidden',
                  notification.isRead ? 'border-gray-100' : 'border-brand-purple/20 shadow-sm shadow-brand-purple/5',
                )}
              >
                {!notification.isRead && <div className="absolute right-0 top-0 bottom-0 w-1.5 bg-brand-purple" />}

                <div className="flex gap-4">
                  <div
                    className={cn(
                      'w-12 h-12 rounded-2xl flex items-center justify-center shrink-0',
                      notification.isRead ? 'bg-gray-50 text-gray-400' : 'bg-brand-purple/10 text-brand-purple',
                    )}
                  >
                    <Icon className="w-6 h-6" />
                  </div>

                  <div className="flex-1">
                    <div className="flex justify-between items-start gap-3 mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <h3 className={cn('font-medium text-[15px] truncate', notification.isRead ? 'text-gray-700' : 'text-gray-900')}>
                          {notification.title}
                        </h3>
                        {!notification.isRead ? (
                          <div className="w-2 h-2 bg-brand-purple rounded-full shadow-[0_0_8px_rgba(102,37,131,0.5)] shrink-0" />
                        ) : null}
                      </div>
                      <div className="flex flex-col items-end text-[11px] text-gray-400 shrink-0">
                        <span>{notification.date}</span>
                        {notification.time ? <span>{notification.time}</span> : null}
                      </div>
                    </div>

                    <p className="text-gray-500 text-[13px] leading-relaxed">{notification.description}</p>
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
}
