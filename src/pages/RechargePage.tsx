import { useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronLeft, Image, TicketPercent, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import { topUpWallet } from '../features/wallet/wallet-api';
import { Header } from '../components/layout/Header';
import { ApiError } from '../lib/api';

type RechargeStep = 'methods' | 'coupon' | 'sham' | 'success';
type ShamStep = 'amount' | 'qr' | 'upload' | 'review';

const SHAM_CASH_LOGO_PATH = '/sham-cash-logo.svg';
const SHAM_CASH_BARCODE_PATH = '/sham-cash-bracode.jpeg';
const SHAM_CASH_PAYMENT_ADDRESS = 'bbf935aba6978242c0ed8527e3396fc9';

function parseAmount(value: string) {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 ? amount : null;
}

export function RechargePage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const [step, setStep] = useState<RechargeStep>('methods');
  const [shamStep, setShamStep] = useState<ShamStep>('amount');
  const [couponCode, setCouponCode] = useState('');
  const [shamAmount, setShamAmount] = useState('');
  const [receiptImage, setReceiptImage] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPaymentAddressCopied, setIsPaymentAddressCopied] = useState(false);

  function resetFeedback() {
    setError('');
  }

  function openCouponStep() {
    resetFeedback();
    setStep('coupon');
  }

  function openShamStep() {
    resetFeedback();
    setStep('sham');
    setShamStep('amount');
  }

  async function handleCopyPaymentAddress() {
    try {
      await navigator.clipboard.writeText(SHAM_CASH_PAYMENT_ADDRESS);
      setIsPaymentAddressCopied(true);
      window.setTimeout(() => {
        setIsPaymentAddressCopied(false);
      }, 2000);
    } catch {
      setError('تعذر نسخ عنوان الدفع تلقائياً.');
    }
  }

  async function handleCouponSubmit() {
    if (!session?.token) {
      setError('لا يوجد رمز دخول صالح لإرسال طلب الشحن.');
      return;
    }

    if (!couponCode.trim()) {
      setError('يرجى إدخال كود الكوبون.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      await topUpWallet(session.token, {
        paymentMethod: 'coupon',
        couponCode: couponCode.trim(),
      });

      setCouponCode('');
      setStep('success');
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError('انتهت الجلسة أو أن رمز الدخول غير صالح. سجل الدخول مرة أخرى.');
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('تعذر إرسال طلب الكوبون حالياً.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleShamSubmit() {
    if (!session?.token) {
      setError('لا يوجد رمز دخول صالح لإرسال طلب الشحن.');
      return;
    }

    const amount = parseAmount(shamAmount);
    if (amount === null) {
      setError('يرجى إدخال مبلغ صحيح لشحن شام كاش.');
      return;
    }

    if (!receiptImage) {
      setError('يرجى إرفاق صورة الإيصال أولاً.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      await topUpWallet(session.token, {
        paymentMethod: 'shamcash',
        amount,
        receiptImage,
      });

      setReceiptImage(null);
      setShamAmount('');
      setShamStep('review');
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError('انتهت الجلسة أو أن رمز الدخول غير صالح. سجل الدخول مرة أخرى.');
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('تعذر إرسال طلب شام كاش حالياً.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="pb-32 bg-bg-main min-h-full">
      <Header title="شحن الرصيد" />

      <div className="px-6">
        {step === 'methods' && (
          <div className="space-y-4">
            <p className="text-brand-purple font-medium mb-6 text-right">يمكنك الان شحن رصيدك</p>
            <button
              onClick={openCouponStep}
              className="w-full bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center justify-between group hover:border-brand-purple/20 transition-all"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-brand-purple/10 rounded-2xl flex items-center justify-center">
                  <TicketPercent className="w-6 h-6 text-brand-purple" />
                </div>
                <span className="font-medium text-gray-900">شحن عن طريق كوبون</span>
              </div>
              <ChevronLeft className="w-5 h-5 text-gray-300 group-hover:text-brand-purple/40" />
            </button>

            <button
              onClick={openShamStep}
              className="w-full bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center justify-between group hover:border-brand-purple/20 transition-all"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl overflow-hidden shrink-0">
                  <img src={SHAM_CASH_LOGO_PATH} alt="Sham Cash" className="w-full h-full object-fill" />
                </div>
                <span className="font-medium text-gray-900">دفع عن طريق شام كاش</span>
              </div>
              <ChevronLeft className="w-5 h-5 text-gray-300 group-hover:text-brand-purple/40" />
            </button>
          </div>
        )}

        {step === 'coupon' && (
          <div className="space-y-8">
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-4">
              <TicketPercent className="w-8 h-8 text-brand-purple" />
              <span className="font-medium text-gray-900">شحن عن طريق كوبون</span>
            </div>

            <div className="space-y-5">
              <p className="text-brand-purple font-medium text-center">ادخل كود الكوبون لإضافة الرصيد إلى محفظتك</p>

              <div className="space-y-2">
                <label className="block text-gray-900 font-medium text-right mr-2">كود الكوبون</label>
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="ادخل كود الكوبون"
                  className="w-full bg-white p-5 rounded-3xl border border-gray-100 outline-none focus:border-brand-purple text-right font-medium"
                />
              </div>

              {error ? (
                <div className="flex items-start gap-2 rounded-2xl bg-red-50 text-red-500 p-4 text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{error}</p>
                </div>
              ) : null}

              <button
                onClick={handleCouponSubmit}
                disabled={isSubmitting}
                className="w-full py-5 bg-brand-purple text-white rounded-3xl font-medium text-lg shadow-lg shadow-purple-200 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'جاري الإرسال...' : 'شحن'}
              </button>
            </div>
          </div>
        )}

        {step === 'sham' && (
          <div className="space-y-8">
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl overflow-hidden shrink-0">
                <img src={SHAM_CASH_LOGO_PATH} alt="Sham Cash" className="w-full h-full object-fill" />
              </div>
              <span className="font-medium text-gray-900">دفع عن طريق شام كاش</span>
            </div>

            {shamStep === 'amount' && (
              <div className="space-y-8">
                <div className="space-y-2">
                  <label className="block text-gray-900 font-medium text-right mr-2">المبلغ</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={shamAmount}
                    onChange={(e) => setShamAmount(e.target.value)}
                    placeholder="المبلغ"
                    className="w-full bg-white p-5 rounded-3xl border border-gray-100 outline-none focus:border-brand-purple text-right font-medium"
                  />
                </div>

                {error ? (
                  <div className="flex items-start gap-2 rounded-2xl bg-red-50 text-red-500 p-4 text-sm">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">{error}</p>
                  </div>
                ) : null}

                <button
                  onClick={() => {
                    if (parseAmount(shamAmount) === null) {
                      setError('يرجى إدخال مبلغ صحيح لشحن شام كاش.');
                      return;
                    }

                    setError('');
                    setShamStep('qr');
                  }}
                  className="w-full py-5 bg-brand-purple text-white rounded-3xl font-medium text-lg shadow-lg shadow-purple-200"
                >
                  التالي
                </button>
              </div>
            )}

            {shamStep === 'qr' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="fixed inset-0 z-[60] bg-black/40 flex items-center justify-center p-6"
              >
                <div className="bg-white w-full max-w-sm rounded-[40px] p-8 relative flex flex-col items-center text-center">
                  <button
                    onClick={() => setShamStep('amount')}
                    className="absolute top-6 left-6 w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center"
                  >
                    <X className="w-4 h-4 text-gray-400" />
                  </button>

                  <div className="w-16 h-16 rounded-2xl overflow-hidden mb-6">
                    <img src={SHAM_CASH_LOGO_PATH} alt="Sham Cash" className="w-full h-full object-fill" />
                  </div>

                  <h3 className="text-xl font-medium text-gray-900 mb-1">انت الان على وشك الدفع</h3>
                  <h3 className="text-xl font-medium text-gray-900 mb-1">عن طريق شام كاش</h3>
                  <p className="text-brand-purple font-medium text-2xl mb-6">{shamAmount || '1500'} دولار</p>

                  <div className="w-40 h-40 rounded-3xl overflow-hidden border border-gray-100 mb-4">
                    <img src={SHAM_CASH_BARCODE_PATH} alt="Sham Cash Barcode" className="w-full h-full object-fill" />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      void handleCopyPaymentAddress();
                    }}
                    className="mb-4 text-center"
                  >
                    <p className="text-gray-900 font-medium text-xl tracking-widest break-all">{SHAM_CASH_PAYMENT_ADDRESS}</p>
                    <p className="text-brand-purple text-xs font-medium mt-2">
                      {isPaymentAddressCopied ? 'تم نسخ العنوان' : 'اضغط لنسخ عنوان الدفع'}
                    </p>
                  </button>

                  <p className="text-gray-400 text-sm font-medium mb-8 leading-relaxed">
                    يمكنك الدفع من خلال هذا الكود و ثم ارسال الايصال الينا
                  </p>

                  <button
                    onClick={() => {
                      setError('');
                      setShamStep('upload');
                    }}
                    className="w-full py-4 bg-brand-purple text-white rounded-2xl font-medium text-lg shadow-lg shadow-purple-200"
                  >
                    متابعة
                  </button>
                </div>
              </motion.div>
            )}

            {shamStep === 'upload' && (
              <div className="space-y-8">
                <p className="text-brand-purple font-medium text-right">ارفق ايصال التحويل الان</p>

                <div className="space-y-2">
                  <label className="block text-gray-900 font-medium text-right mr-2">ارفق الايصال</label>
                  <label className="w-full aspect-video bg-white rounded-3xl border-2 border-dashed border-brand-purple/20 flex flex-col items-center justify-center gap-4 cursor-pointer hover:bg-brand-purple/5 transition-colors">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        setReceiptImage(file);
                        setError('');
                      }}
                    />
                    <div className="w-12 h-12 bg-brand-purple/10 rounded-2xl flex items-center justify-center">
                      <Image className="w-6 h-6 text-brand-purple" />
                    </div>
                    <div className="text-center px-4">
                      <p className="text-sm font-medium text-gray-900">
                        {receiptImage ? receiptImage.name : 'اضغط لاختيار صورة الإيصال'}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">PNG, JPG, JPEG</p>
                    </div>
                  </label>
                </div>

                {error ? (
                  <div className="flex items-start gap-2 rounded-2xl bg-red-50 text-red-500 p-4 text-sm">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">{error}</p>
                  </div>
                ) : null}

                <button
                  onClick={handleShamSubmit}
                  disabled={isSubmitting}
                  className="w-full py-5 bg-brand-purple text-white rounded-3xl font-medium text-lg shadow-lg shadow-purple-200 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? 'جاري الإرسال...' : 'ارسال'}
                </button>
              </div>
            )}

            {shamStep === 'review' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="fixed inset-0 z-[60] bg-black/40 flex items-center justify-center p-6"
              >
                <div className="bg-white w-full max-w-sm rounded-[40px] p-10 relative flex flex-col items-center text-center">
                  <button
                    onClick={() => {
                      resetFeedback();
                      setStep('methods');
                      setShamStep('amount');
                    }}
                    className="absolute top-6 left-6 w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center"
                  >
                    <X className="w-4 h-4 text-gray-400" />
                  </button>

                  <div className="w-20 h-20 bg-emerald-500 rounded-full flex items-center justify-center mb-8 shadow-xl shadow-emerald-100">
                    <CheckCircle2 className="w-10 h-10 text-white" />
                  </div>

                  <h3 className="text-2xl font-medium text-gray-900 mb-4">طلبك قيد المراجعة</h3>
                  <p className="text-gray-400 font-medium mb-12 leading-relaxed">سيتم إضافة الرصيد اليك في حال مراجعته</p>

                  <button
                    onClick={() => navigate('/wallet')}
                    className="w-full py-5 bg-brand-purple text-white rounded-2xl font-medium text-lg shadow-lg shadow-purple-200"
                  >
                    متابعة
                  </button>
                </div>
              </motion.div>
            )}
          </div>
        )}

        {step === 'success' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-[60] bg-black/40 flex items-center justify-center p-6"
          >
            <div className="bg-white w-full max-w-sm rounded-[40px] p-10 relative flex flex-col items-center text-center">
              <button
                onClick={() => {
                  resetFeedback();
                  setStep('methods');
                }}
                className="absolute top-6 left-6 w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center"
              >
                <X className="w-4 h-4 text-gray-400" />
              </button>

              <div className="w-20 h-20 bg-emerald-500 rounded-full flex items-center justify-center mb-8 shadow-xl shadow-emerald-100">
                <CheckCircle2 className="w-10 h-10 text-white" />
              </div>

              <h3 className="text-2xl font-medium text-gray-900 mb-4">تم الشحن بنجاح</h3>
              <p className="text-gray-400 font-medium mb-12 leading-relaxed">
                تمت إضافة الرصيد الي محفظتك بنجاح، يمكنك المتابعة الان
              </p>

              <button
                onClick={() => navigate('/wallet')}
                className="w-full py-5 bg-brand-purple text-white rounded-2xl font-medium text-lg shadow-lg shadow-purple-200"
              >
                متابعة
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
