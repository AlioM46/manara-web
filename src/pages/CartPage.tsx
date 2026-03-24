import { useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, Briefcase, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { InsufficientBalanceDialog } from '../components/feedback/InsufficientBalanceDialog';
import { PaymentResultDialog } from '../components/feedback/PaymentResultDialog';
import { useAuth } from '../features/auth/AuthContext';
import { checkoutCart, getCart, removeCartItem, type CartItem } from '../features/cart/cart-api';
import { getWallet, payOrder } from '../features/wallet/wallet-api';
import { ApiError } from '../lib/api';
import { Header } from '../components/layout/Header';

type PaymentResultState = {
  status: 'success' | 'error';
  title: string;
  message: string;
} | null;

export function CartPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [subtotal, setSubtotal] = useState('0.00 دولار');
  const [total, setTotal] = useState('0.00 دولار');
  const [walletBalance, setWalletBalance] = useState('0.00 دولار');
  const [showInsufficientBalanceDialog, setShowInsufficientBalanceDialog] = useState(false);
  const [paymentResult, setPaymentResult] = useState<PaymentResultState>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isCancelled = false;

    async function loadCart() {
      if (!session?.token) {
        setError('لا يوجد رمز دخول صالح لجلب السلة.');
        setItems([]);
        setSubtotal('0.00 دولار');
        setTotal('0.00 دولار');
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError('');

      try {
        const summary = await getCart(session.token);
        if (!isCancelled) {
          setItems(summary.items);
          setSubtotal(summary.subtotal);
          setTotal(summary.total);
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
          setError('تعذر جلب السلة حالياً.');
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    loadCart();

    return () => {
      isCancelled = true;
    };
  }, [reloadKey, session?.token]);

  async function handleRemove(itemId: number | string) {
    if (!session?.token) {
      setError('لا يوجد رمز دخول صالح لتعديل السلة.');
      return;
    }

    try {
      await removeCartItem(itemId, session.token);
      setReloadKey((current) => current + 1);
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('تعذر حذف العنصر من السلة.');
      }
    }
  }

  async function handleCheckout() {
    if (!session?.token) {
      setError('لا يوجد رمز دخول صالح لإتمام الطلب.');
      return;
    }

    setIsCheckingOut(true);
    setError('');

    try {
      const wallet = await getWallet(session.token);
      setWalletBalance(wallet.balance);

      const totalAmount = Number(total.replace(/[^\d.]/g, ''));
      if (Number.isFinite(totalAmount) && wallet.balanceAmount < totalAmount) {
        setShowInsufficientBalanceDialog(true);
        return;
      }

      const checkoutSummary = await checkoutCart(session.token);
      if (!checkoutSummary.checkoutId) {
        throw new Error('تعذر تحديد رقم الطلب لإتمام الدفع من المحفظة.');
      }

      await payOrder(checkoutSummary.checkoutId, session.token);
      setPaymentResult({
        status: 'success',
        title: 'تم الدفع بنجاح',
        message: 'تم خصم المبلغ من المحفظة وإكمال عملية شراء الدورات بنجاح.',
      });
    } catch (err) {
      if (err instanceof ApiError && /رصيد|balance/i.test(err.message)) {
        setShowInsufficientBalanceDialog(true);
        return;
      }

      if (err instanceof Error) {
        setPaymentResult({
          status: 'error',
          title: 'فشل الدفع',
          message: err.message,
        });
      } else {
        setPaymentResult({
          status: 'error',
          title: 'فشل الدفع',
          message: 'تعذر إتمام الطلب حالياً.',
        });
      }
    } finally {
      setIsCheckingOut(false);
    }
  }

  return (
    <div className="pb-32 bg-bg-main min-h-full">
      <Header title="سلة الشراء" />

      <div className="px-6 space-y-4 mb-8">
        {isLoading &&
          Array.from({ length: 2 }).map((_, index) => (
            <div
              key={`cart-skeleton-${index}`}
              className="bg-white p-3 rounded-[32px] shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-gray-50 flex items-center gap-4 animate-pulse"
            >
              <div className="w-20 h-20 rounded-2xl bg-gray-100 shrink-0" />
              <div className="flex-1 space-y-3">
                <div className="h-4 w-2/3 bg-gray-100 rounded-full" />
                <div className="h-3 w-1/2 bg-gray-100 rounded-full" />
                <div className="h-3 w-1/3 bg-gray-100 rounded-full" />
              </div>
            </div>
          ))}

        {!isLoading && error ? (
          <div className="bg-white p-6 rounded-[32px] border border-red-100 text-center shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-6 h-6" />
            </div>
            <p className="text-sm text-red-500 leading-relaxed mb-4">{error}</p>
            <button
              onClick={() => setReloadKey((current) => current + 1)}
              className="px-5 py-2.5 rounded-2xl border border-brand-purple text-brand-purple text-sm font-medium hover:bg-brand-purple/5 transition-colors"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : null}

        {!isLoading && !error && items.length === 0 ? (
          <div className="bg-white p-8 rounded-[32px] border border-gray-50 text-center shadow-sm">
            <p className="text-gray-400 text-sm">السلة فارغة حالياً.</p>
          </div>
        ) : null}

        {!isLoading && !error
          ? items.map((item) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white p-3 rounded-[32px] shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-gray-50 flex items-center gap-4 group"
              >
                <div className="w-20 h-20 rounded-2xl overflow-hidden shrink-0 bg-gray-100">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full bg-gray-100" />
                  )}
                </div>

                <div className="flex-1 min-w-0 py-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h4 className="font-medium text-gray-900 truncate mb-1 text-[14px]">{item.title}</h4>
                      <div className="flex items-center gap-1.5 text-gray-400 text-[11px] mb-2">
                        <div className="w-5 h-5 rounded-full bg-gray-100 flex items-center justify-center">
                          <Briefcase className="w-3 h-3" />
                        </div>
                        <span className="truncate">{item.instructor}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemove(item.id)}
                      className="w-9 h-9 rounded-full bg-red-50 text-red-500 flex items-center justify-center hover:bg-red-100 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-brand-purple font-medium text-[13px]">{item.price}</span>
                    <div className="flex items-center gap-3 text-gray-400 text-[10px] font-medium">
                      {item.students !== null ? (
                        <div className="flex items-center gap-1">
                          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          <span>{item.students} طالب</span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))
          : null}
      </div>

      <div className="px-6">
        <div className="bg-white p-8 rounded-[40px] space-y-5 shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-gray-50 mb-8">
          <div className="flex justify-between items-center text-gray-400 font-medium text-[14px]">
            <span>تكلفة المواد</span>
            <span className="text-gray-900">{subtotal}</span>
          </div>
          <div className="pt-5 border-t border-gray-50 flex justify-between items-center">
            <span className="text-gray-900 font-medium text-[16px]">الاجمالي</span>
            <span className="text-brand-purple font-medium text-[22px]">{total}</span>
          </div>
        </div>

        <button
          onClick={handleCheckout}
          disabled={isCheckingOut || !items.length}
          className="w-full py-5 bg-brand-purple text-white rounded-[28px] font-medium text-[16px] shadow-xl shadow-purple-200 hover:opacity-90 transition-all active:scale-95 flex items-center justify-center gap-3 disabled:opacity-60"
        >
          <span>{isCheckingOut ? 'جارٍ الإتمام...' : 'التالي'}</span>
          <ArrowRight className="w-5 h-5 rotate-180" />
        </button>
      </div>

      <InsufficientBalanceDialog
        isOpen={showInsufficientBalanceDialog}
        balance={walletBalance}
        requiredAmount={total}
        onCancel={() => setShowInsufficientBalanceDialog(false)}
        onGoToWallet={() => {
          setShowInsufficientBalanceDialog(false);
          navigate('/wallet');
        }}
      />

      <PaymentResultDialog
        isOpen={Boolean(paymentResult)}
        status={paymentResult?.status ?? 'success'}
        title={paymentResult?.title ?? ''}
        message={paymentResult?.message ?? ''}
        confirmLabel={paymentResult?.status === 'success' ? 'الذهاب إلى المحفظة' : 'حسناً'}
        onConfirm={() => {
          if (paymentResult?.status === 'success') {
            setPaymentResult(null);
            navigate('/wallet');
            return;
          }

          setPaymentResult(null);
        }}
        onClose={() => setPaymentResult(null)}
      />
    </div>
  );
}
