import { Bell, CheckCircle2, Package, Wallet } from 'lucide-react';
import { motion } from 'motion/react';
import { Header } from '../components/layout/Header';
import { cn } from '../lib/cn';

const notifications = [
  {
    id: 1,
    title: 'تم تفعيل الباقة بنجاح',
    description: 'تم تفعيل باقة التميز بنجاح، يمكنك الآن البدء في حجز حصصك مع أفضل المعلمين.',
    date: 'اليوم',
    time: '10:30 ص',
    icon: CheckCircle2,
    isRead: false,
  },
  {
    id: 2,
    title: 'تذكير بموعد الحصة',
    description: 'لديك حصة رياضيات مع الأستاذ أحمد بعد 30 دقيقة. يرجى الاستعداد.',
    date: 'اليوم',
    time: '09:00 ص',
    icon: Bell,
    isRead: false,
  },
  {
    id: 3,
    title: 'تم شحن المحفظة',
    description: 'تم إضافة 500 ريال إلى محفظتك بنجاح عبر البطاقة الائتمانية.',
    date: 'الأمس',
    time: '04:15 م',
    icon: Wallet,
    isRead: true,
  },
  {
    id: 4,
    title: 'عرض خاص لك!',
    description: 'احصل على خصم 20% على باقات التأسيس عند الاشتراك اليوم.',
    date: '12 مارس',
    time: '11:00 ص',
    icon: Package,
    isRead: true,
  },
];

export function NotificationsPage() {
  return (
    <div className="min-h-full bg-gray-50 pb-24" dir="rtl">
      <Header title="الإشعارات" />

      <div className="px-6 mt-4 space-y-4">
        {notifications.map((notification, index) => {
          const Icon = notification.icon;

          return (
            <motion.div
              key={notification.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={cn(
                'relative bg-white p-5 rounded-3xl border transition-all flex gap-4 overflow-hidden',
                notification.isRead ? 'border-gray-100' : 'border-brand-purple/20 shadow-sm shadow-brand-purple/5',
              )}
            >
              {!notification.isRead && <div className="absolute right-0 top-0 bottom-0 w-1.5 bg-brand-purple" />}

              <div
                className={cn(
                  'w-12 h-12 rounded-2xl flex items-center justify-center shrink-0',
                  notification.isRead ? 'bg-gray-50 text-gray-400' : 'bg-brand-purple/10 text-brand-purple',
                )}
              >
                <Icon className="w-6 h-6" />
              </div>

              <div className="flex-1">
                <div className="flex justify-between items-start mb-1">
                  <div className="flex items-center gap-2">
                    <h3 className={cn('font-medium text-[15px]', notification.isRead ? 'text-gray-700' : 'text-gray-900')}>
                      {notification.title}
                    </h3>
                    {!notification.isRead && (
                      <div className="w-2 h-2 bg-brand-purple rounded-full shadow-[0_0_8px_rgba(102,37,131,0.5)]" />
                    )}
                  </div>
                  <div className="flex flex-col items-end text-[11px] text-gray-400 shrink-0">
                    <span>{notification.date}</span>
                    <span>{notification.time}</span>
                  </div>
                </div>
                <p className="text-gray-500 text-[13px] leading-relaxed">{notification.description}</p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
