import { useEffect, useState } from 'react';
import { Bell, ChevronLeft, ShoppingCart } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { getCart, readStoredCartCount, subscribeToCartUpdates } from '../../features/cart/cart-api';
import {
  getUnreadNotificationsCount,
  readStoredUnreadNotificationsCount,
  subscribeToNotificationUpdates,
} from '../../features/notifications/notification-api';

type HeaderProps = {
  title: string;
  showBack?: boolean;
};

export function Header({ title, showBack = true }: HeaderProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { session } = useAuth();
  const [cartCount, setCartCount] = useState(() => readStoredCartCount());
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(() => readStoredUnreadNotificationsCount());

  useEffect(() => {
    let isCancelled = false;

    async function loadCartCount() {
      if (!session?.token) {
        setCartCount(0);
        return;
      }

      try {
        const summary = await getCart(session.token);
        if (!isCancelled) {
          setCartCount(summary.items.reduce((count, item) => count + item.quantity, 0));
        }
      } catch {
        if (!isCancelled) {
          setCartCount(0);
        }
      }
    }

    void loadCartCount();
    const unsubscribe = subscribeToCartUpdates((count) => {
      if (typeof count === 'number') {
        setCartCount(Math.max(0, count));
      } else {
        setCartCount(readStoredCartCount());
      }

      void loadCartCount();
    });

    return () => {
      isCancelled = true;
      unsubscribe();
    };
  }, [location.pathname, session?.token]);

  useEffect(() => {
    let isCancelled = false;

    async function loadUnreadCount() {
      if (!session?.token) {
        setUnreadNotificationsCount(0);
        return;
      }

      try {
        const count = await getUnreadNotificationsCount(session.token);
        if (!isCancelled) {
          setUnreadNotificationsCount(count);
        }
      } catch {
        if (!isCancelled) {
          setUnreadNotificationsCount(readStoredUnreadNotificationsCount());
        }
      }
    }

    void loadUnreadCount();
    const unsubscribe = subscribeToNotificationUpdates((count) => {
      if (typeof count === 'number') {
        setUnreadNotificationsCount(Math.max(0, count));
      } else {
        setUnreadNotificationsCount(readStoredUnreadNotificationsCount());
      }
    });

    return () => {
      isCancelled = true;
      unsubscribe();
    };
  }, [location.pathname, session?.token]);

  return (
    <div className="flex items-center justify-between px-6 py-6 bg-transparent sticky top-0 z-40 backdrop-blur-sm">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/notifications')}
          className="relative w-10 h-10 flex items-center justify-center bg-white rounded-full shadow-sm hover:bg-gray-50 transition-colors border border-gray-100"
        >
          <Bell className="w-5 h-5 text-gray-600" />
          {unreadNotificationsCount > 0 ? (
            <span className="absolute -top-1 -left-1 min-w-5 h-5 px-1 rounded-full bg-red-500 text-white text-[10px] font-medium flex items-center justify-center border-2 border-white">
              {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
            </span>
          ) : null}
        </button>
        <button
          onClick={() => navigate('/cart')}
          className="relative w-10 h-10 flex items-center justify-center bg-white rounded-full shadow-sm hover:bg-gray-50 transition-colors border border-gray-100"
        >
          <ShoppingCart className="w-5 h-5 text-gray-600" />
          {cartCount > 0 ? (
            <span className="absolute -top-1 -left-1 min-w-5 h-5 px-1 rounded-full bg-brand-purple text-white text-[10px] font-medium flex items-center justify-center border-2 border-white">
              {cartCount > 99 ? '99+' : cartCount}
            </span>
          ) : null}
        </button>
      </div>

      <h1 className="text-[16px] font-medium text-gray-900 absolute left-1/2 -translate-x-1/2">{title}</h1>

      {showBack ? (
        <button
          onClick={() => navigate(-1)}
          className="w-10 h-10 flex items-center justify-center bg-white rounded-full shadow-sm hover:bg-gray-50 transition-colors border border-gray-100"
        >
          <ChevronLeft className="w-6 h-6 text-gray-900" />
        </button>
      ) : (
        <div className="w-10" />
      )}
    </div>
  );
}
