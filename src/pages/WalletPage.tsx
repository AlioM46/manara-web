import { useEffect, useState } from 'react';
import { AlertCircle, BookOpen, Briefcase, Package, ShoppingCart, TicketPercent, Wallet as WalletIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import { getWallet, type WalletPurchase } from '../features/wallet/wallet-api';
import { Header } from '../components/layout/Header';
import { ApiError } from '../lib/api';
import { cn } from '../lib/cn';

function getTransactionIcon(type: WalletPurchase['type']) {
  switch (type) {
    case 'sham':
      return {
        containerClassName: 'bg-emerald-50 text-emerald-600',
        icon: <WalletIcon className="w-6 h-6" />,
      };
    case 'card':
      return {
        containerClassName: 'bg-brand-purple/10 text-brand-purple',
        icon: <ShoppingCart className="w-6 h-6" />,
      };
    case 'coupon':
      return {
        containerClassName: 'bg-orange-50 text-orange-500',
        icon: <TicketPercent className="w-6 h-6" />,
      };
    case 'course':
      return {
        containerClassName: 'bg-sky-50 text-sky-500',
        icon: <BookOpen className="w-6 h-6" />,
      };
    case 'package':
      return {
        containerClassName: 'bg-sky-50 text-sky-500',
        icon: <Package className="w-6 h-6" />,
      };
    default:
      return {
        containerClassName: 'bg-gray-50 text-gray-400',
        icon: <Briefcase className="w-6 h-6" />,
      };
  }
}

export function WalletPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const [balance, setBalance] = useState('0.00 دولار');
  const [transactions, setTransactions] = useState<WalletPurchase[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isCancelled = false;

    async function loadWallet() {
      if (!session?.token) {
        setError('لا يوجد رمز دخول صالح لجلب بيانات المحفظة.');
        setBalance('0.00 دولار');
        setTransactions([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError('');

      try {
        const wallet = await getWallet(session.token);

        if (!isCancelled) {
          setBalance(wallet.balance);
          setTransactions(wallet.recentPurchases);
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
          setError('تعذر جلب بيانات المحفظة حالياً.');
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    loadWallet();

    return () => {
      isCancelled = true;
    };
  }, [reloadKey, session?.token]);

  return (
    <div className="pb-32 bg-bg-main min-h-full">
      <Header title="المحفظة" />

      <div className="px-6 text-center py-10">
        <p className="text-gray-400 font-medium text-[14px] mb-2">رصيدك الحالي</p>
        {isLoading ? (
          <div className="h-10 w-40 mx-auto bg-white rounded-2xl animate-pulse mb-8" />
        ) : (
          <h2 className="text-[32px] font-medium text-gray-900 mb-8">{balance}</h2>
        )}

        <button
          onClick={() => navigate('/recharge')}
          className="flex flex-col items-center gap-2 mx-auto active:scale-95 transition-transform"
        >
          <div className="w-14 h-14 bg-orange-500 rounded-2xl flex items-center justify-center shadow-lg shadow-orange-200">
            <WalletIcon className="w-8 h-8 text-white" />
          </div>
          <span className="text-gray-400 font-medium text-[13px]">إضافة اموال</span>
        </button>
      </div>

      <div className="mx-6 bg-white rounded-[40px] p-8 min-h-[400px] shadow-[0_8px_40px_rgba(0,0,0,0.02)] mb-32">
        <h3 className="text-[16px] font-medium text-gray-900 mb-6">العمليات الاخيرة</h3>
        {isLoading ? (
          <div className="space-y-6">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={`wallet-skeleton-${index}`} className="flex items-center justify-between animate-pulse">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-gray-100" />
                  <div className="space-y-2">
                    <div className="h-3 w-32 rounded-full bg-gray-100" />
                    <div className="h-2.5 w-20 rounded-full bg-gray-100" />
                  </div>
                </div>
                <div className="h-3 w-16 rounded-full bg-gray-100" />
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
              className="px-5 py-2.5 rounded-2xl border border-brand-purple text-brand-purple text-sm font-medium hover:bg-brand-purple/5 transition-colors"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : transactions.length === 0 ? (
          <div className="rounded-[28px] border border-gray-100 p-8 text-center">
            <p className="text-gray-400 text-sm">لا توجد عمليات شراء حديثة حالياً.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {transactions.map((tx) => {
              const transactionIcon = getTransactionIcon(tx.type);

              return (
                <motion.div
                  key={tx.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center justify-between"
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={cn(
                        'w-12 h-12 rounded-2xl flex items-center justify-center overflow-hidden',
                        transactionIcon.containerClassName,
                      )}
                    >
                      {transactionIcon.icon}
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-900 text-[14px]">{tx.title}</h4>
                      <p className="text-gray-400 text-[11px]">{tx.date}</p>
                      {tx.details ? <p className="text-brand-purple/70 text-[11px] mt-1">{tx.details}</p> : null}
                    </div>
                  </div>
                  <span className="text-gray-400 font-medium text-[14px]">{tx.amount}</span>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
