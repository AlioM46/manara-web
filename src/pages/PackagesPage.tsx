import { useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { PaymentResultDialog } from '../components/feedback/PaymentResultDialog';
import { useAuth } from '../features/auth/AuthContext';
import {
  getPackages,
  hasStartedPackagePurchase,
  isPackageFullyPaid,
  type PackageItem,
  type PackagePurchaseInfo,
} from '../features/packages/packages-api';
import { ApiError } from '../lib/api';
import { Header } from '../components/layout/Header';

type PackagesDialogState = {
  title: string;
  message: string;
} | null;

export function PackagesPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [selectedPackage, setSelectedPackage] = useState<PackageItem | null>(null);
  const [ownedPackage, setOwnedPackage] = useState<PackageItem | null>(null);
  const [purchaseInfo, setPurchaseInfo] = useState<PackagePurchaseInfo | null>(null);
  const [packagesDialog, setPackagesDialog] = useState<PackagesDialogState>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isCancelled = false;

    async function loadPackages() {
      if (!session?.token) {
        setError('لا يوجد رمز دخول صالح لجلب الباقات.');
        setPackages([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError('');

      try {
        const result = await getPackages(session.token);
        if (!isCancelled) {
          setPackages(result.packages);
          setPurchaseInfo(result.purchaseInfo);
          const paidPackage =
            hasStartedPackagePurchase(result.purchaseInfo)
              ? result.packages.find((pkg) => String(pkg.id) === String(result.purchaseInfo?.packageId)) ?? null
              : null;
          setOwnedPackage(paidPackage);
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
          setError('تعذر جلب الباقات حالياً.');
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    loadPackages();

    return () => {
      isCancelled = true;
    };
  }, [reloadKey, session?.token]);

  function handlePackageClick(pkg: PackageItem) {
    if (!hasStartedPackagePurchase(purchaseInfo)) {
      setSelectedPackage(pkg);
      return;
    }

    const isOwnedPackage = String(pkg.id) === String(purchaseInfo?.packageId);

    if (!isOwnedPackage) {
      setPackagesDialog({
        title: 'لديك باقة بالفعل',
        message: 'لا يمكنك اختيار باقة جديدة لأن لديك باقة تم شراؤها أو بدأ دفعها بالفعل.',
      });
      return;
    }

    if (isPackageFullyPaid(purchaseInfo)) {
      setPackagesDialog({
        title: 'تم سداد الباقة بالكامل',
        message: 'لقد أكملت دفع هذه الباقة بنسبة 100%، ولا تحتاج إلى متابعة شراء جديدة.',
      });
      return;
    }

    navigate(`/select-subjects?package=${pkg.id}`);
  }

  return (
    <div className="pb-32 bg-bg-main min-h-full">
      <Header title="الباقات" />

      <div className="px-6 space-y-4">
        {isLoading &&
          Array.from({ length: 3 }).map((_, index) => (
            <div
              key={`package-skeleton-${index}`}
              className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center justify-between animate-pulse"
            >
              <div className="flex-1 space-y-3">
                <div className="h-4 w-2/3 bg-gray-100 rounded-full mr-auto" />
                <div className="h-3 w-full bg-gray-100 rounded-full" />
                <div className="h-3 w-1/2 bg-gray-100 rounded-full" />
              </div>
              <div className="w-16 h-16 mr-4 shrink-0 rounded-2xl bg-gray-100" />
            </div>
          ))}

        {!isLoading && error ? (
          <div className="bg-white p-6 rounded-[32px] border border-red-100 text-center shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-4">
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
        ) : null}

        {!isLoading && !error && packages.length === 0 ? (
          <div className="bg-white p-8 rounded-[32px] border border-gray-50 text-center shadow-sm">
            <p className="text-gray-400 text-sm">لا توجد باقات متاحة حالياً.</p>
          </div>
        ) : null}

        {packages.map((pkg) => (
          <motion.div
            key={pkg.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={() => handlePackageClick(pkg)}
            className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center justify-between cursor-pointer hover:border-brand-purple/20 transition-all"
          >
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-[16px] font-medium text-gray-900">{pkg.title}</h3>
                <span className="font-medium text-[14px] text-brand-purple">{pkg.price}</span>
              </div>
              {pkg.gradeLevelName ? <p className="text-brand-purple/70 text-[12px] mb-2">{pkg.gradeLevelName}</p> : null}
              <p className="text-gray-400 text-[12px] leading-relaxed mb-4 line-clamp-2">{pkg.description}</p>
            </div>
            <div className="w-16 h-16 mr-4 shrink-0 rounded-2xl overflow-hidden bg-gray-100">
              {pkg.photoUrl ? (
                <img src={pkg.photoUrl} alt={pkg.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-full h-full bg-gray-100" />
              )}
            </div>
          </motion.div>
        ))}
      </div>

      <AnimatePresence>
        {selectedPackage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-black/40 flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 50, opacity: 0 }}
              className="bg-white w-full max-w-sm rounded-[40px] p-8 relative flex flex-col items-center text-center"
            >
              <button
                onClick={() => setSelectedPackage(null)}
                className="absolute top-6 left-6 w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center"
              >
                <X className="w-4 h-4 text-gray-400" />
              </button>

              <div className="w-24 h-24 mb-6 rounded-3xl overflow-hidden bg-gray-100">
                {selectedPackage.photoUrl ? (
                  <img
                    src={selectedPackage.photoUrl}
                    alt={selectedPackage.title}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-full h-full bg-gray-100" />
                )}
              </div>
              <h3 className="text-[20px] font-medium text-gray-900 mb-1">{selectedPackage.title}</h3>
              <p className="text-brand-purple font-medium text-[14px] mb-2">{selectedPackage.price}</p>
              {selectedPackage.gradeLevelName ? (
                <p className="text-gray-400 text-[12px] font-medium mb-6">{selectedPackage.gradeLevelName}</p>
              ) : (
                <div className="mb-6" />
              )}

              <p className="text-gray-400 text-[12px] font-medium mb-8 leading-relaxed text-right">
                {selectedPackage.description}
              </p>

              <button
                onClick={() => {
                  setSelectedPackage(null);
                  navigate(`/select-subjects?package=${selectedPackage.id}`);
                }}
                className="w-full py-5 bg-brand-purple text-white rounded-3xl font-medium text-[16px] shadow-lg shadow-purple-200"
              >
                متابعة شراء الباقة
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <PaymentResultDialog
        isOpen={Boolean(packagesDialog)}
        status="error"
        title={packagesDialog?.title ?? ''}
        message={packagesDialog?.message ?? ''}
        confirmLabel="حسناً"
        cancelLabel="إغلاق"
        onConfirm={() => setPackagesDialog(null)}
        onClose={() => setPackagesDialog(null)}
      />
    </div>
  );
}
