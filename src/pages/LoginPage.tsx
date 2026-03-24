import { useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { motion } from 'motion/react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import { ApiError } from '../lib/api';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('omar@gmail.com');
  const [password, setPassword] = useState('12341234');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    const nextPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/courses';
    navigate(nextPath, { replace: true });
  }, [isAuthenticated, location.state, navigate]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      await login({ email, password });
      navigate('/courses', { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 0) {
        setError(err.message);
      } else if (err instanceof ApiError && err.status >= 500) {
        setError('السيرفر يعيد خطأ داخلياً حالياً. تحقق من إعدادات الـ API ثم أعد المحاولة.');
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('تعذر تسجيل الدخول حالياً.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-full bg-brand-purple flex flex-col overflow-y-auto relative selection:bg-brand-purple/20" dir="rtl">
      <div className="absolute inset-0 z-0 overflow-hidden">
        <img
          src="/Login-page-overlay-background.svg"
          alt="Background"
          className="w-full h-full object-cover scale-105"
          referrerPolicy="no-referrer"
        />
      </div>

      <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-8 pt-20 pb-12">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: -20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 1, ease: 'easeOut' }}
          className="relative flex items-center justify-center w-32 h-32"
        >
          <img
            src="/Logo-Login-Page.svg"
            alt="Manara Logo"
            className="w-full h-full object-contain relative z-10"
            referrerPolicy="no-referrer"
          />
        </motion.div>
      </div>

      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', damping: 30, stiffness: 100 }}
        className="relative z-10 bg-white rounded-t-[48px] p-8 pb-12 shadow-[0_-10px_40px_rgba(0,0,0,0.1)] mt-auto"
      >
        <div className="w-12 h-1.5 bg-gray-100 rounded-full mx-auto mb-8" />

        <h3 className="text-[18px] font-medium text-gray-900 mb-10 text-center tracking-tight">سجل دخولك الآن!</h3>

        <p className="text-center text-[12px] text-gray-400 mb-8">النسخة الحالية متصلة بعقد الـ API الجديد على `https://app.mnaraforedu.com`.</p>

        <form className="space-y-8" onSubmit={handleSubmit}>
          <div className="relative group">
            <label className="absolute -top-3 right-6 bg-white px-2 text-[12px] font-medium text-brand-purple z-10 transition-colors group-focus-within:text-brand-purple">
              بريد إلكتروني
            </label>
            <div className="flex items-center gap-4 px-6 py-5 rounded-[24px] border-2 border-gray-50 bg-gray-50/30 focus-within:bg-white focus-within:border-brand-purple/20 focus-within:shadow-[0_0_20px_rgba(102,37,131,0.05)] transition-all duration-300">
              <Mail className="w-5 h-5 text-gray-400 group-focus-within:text-brand-purple transition-colors" />
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="hello.carrotlabs@gmail.com"
                className="flex-1 outline-none text-gray-900 font-medium bg-transparent text-right placeholder:text-gray-300 text-[14px]"
                autoComplete="email"
                required
              />
            </div>
          </div>

          <div className="relative group">
            <label className="absolute -top-3 right-6 bg-white px-2 text-[12px] font-medium text-gray-400 z-10 transition-colors group-focus-within:text-brand-purple">
              كلمة المرور
            </label>
            <div className="flex items-center gap-4 px-6 py-5 rounded-[24px] border-2 border-gray-50 bg-gray-50/30 focus-within:bg-white focus-within:border-brand-purple/20 focus-within:shadow-[0_0_20px_rgba(102,37,131,0.05)] transition-all duration-300">
              <Lock className="w-5 h-5 text-gray-400 group-focus-within:text-brand-purple transition-colors" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                className="flex-1 outline-none text-gray-900 font-medium bg-transparent text-right placeholder:text-gray-300 text-[14px]"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-gray-300 hover:text-brand-purple transition-colors"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {error ? <p className="text-sm text-red-500 text-center leading-relaxed">{error}</p> : null}

          <div className="pt-4">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-5 bg-brand-purple text-white rounded-[24px] font-medium text-[16px] shadow-[0_10px_30px_rgba(102,37,131,0.25)] hover:shadow-[0_15px_40px_rgba(102,37,131,0.35)] hover:-translate-y-1 transition-all duration-300 active:scale-95 disabled:opacity-70 disabled:hover:translate-y-0"
            >
              {isSubmitting ? 'جاري تسجيل الدخول...' : 'سجل الدخول'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
