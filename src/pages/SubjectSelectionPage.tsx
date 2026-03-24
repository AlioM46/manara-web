import { useEffect, useState } from 'react';
import { AlertCircle, Briefcase, ChevronLeft, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PaymentResultDialog } from '../components/feedback/PaymentResultDialog';
import { useAuth } from '../features/auth/AuthContext';
import {
  getPackageDetails,
  hasStartedPackagePurchase,
  isPackageFullyPaid,
  type PackageDetails,
  type PackageTeacher,
} from '../features/packages/packages-api';
import { payPackage } from '../features/wallet/wallet-api';
import { ApiError } from '../lib/api';
import { Header } from '../components/layout/Header';

type PaymentResultState = {
  status: 'success' | 'error';
  title: string;
  message: string;
} | null;

function parsePriceAmount(value: string) {
  const amount = Number(value.replace(/[^\d.]/g, ''));
  return Number.isFinite(amount) ? amount : 0;
}

function formatCurrency(value: number) {
  return `${value.toFixed(2)} دولار`;
}

function getPaymentPercentageValue(value: string | null | undefined) {
  const percentage = Number(value ?? 0);
  return Number.isFinite(percentage) ? percentage : 0;
}

export function SubjectSelectionPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const [searchParams] = useSearchParams();
  const packageId = searchParams.get('package');
  const [packageDetails, setPackageDetails] = useState<PackageDetails | null>(null);
  const [selectedTeacherFor, setSelectedTeacherFor] = useState<number | string | null>(null);
  const [selectedTeachers, setSelectedTeachers] = useState<Record<string, PackageTeacher>>({});
  const [paymentResult, setPaymentResult] = useState<PaymentResultState>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isCancelled = false;

    async function loadPackageDetails() {
      if (!packageId) {
        setError('لم يتم تحديد الباقة المطلوبة.');
        setPackageDetails(null);
        setIsLoading(false);
        return;
      }

      if (!session?.token) {
        setError('لا يوجد رمز دخول صالح لجلب تفاصيل الباقة.');
        setPackageDetails(null);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError('');

      try {
        const nextPackageDetails = await getPackageDetails(packageId, session.token);
        if (!isCancelled) {
          setPackageDetails(nextPackageDetails);
          setSelectedTeachers(
            Object.fromEntries(
              nextPackageDetails.subjects
                .map((subject) => {
                  const selectedTeacherId = nextPackageDetails.purchaseInfo?.teacherChoices[String(subject.id)];
                  const matchedTeacher = subject.teachers.find((teacher) => String(teacher.id) === String(selectedTeacherId));

                  return matchedTeacher ? [String(subject.id), matchedTeacher] : null;
                })
                .filter((entry): entry is [string, PackageTeacher] => entry !== null),
            ),
          );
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
          setError('تعذر جلب تفاصيل الباقة حالياً.');
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    loadPackageDetails();

    return () => {
      isCancelled = true;
    };
  }, [packageId, reloadKey, session?.token]);

  const selectedSubject = packageDetails?.subjects.find((subject) => String(subject.id) === String(selectedTeacherFor)) ?? null;
  const availableTeachers = selectedSubject?.teachers ?? [];
  const purchasePercentage = getPaymentPercentageValue(packageDetails?.purchaseInfo?.paymentPercentage);
  const totalAmount = packageDetails ? parsePriceAmount(packageDetails.price) : 0;
  const paidAmount = (totalAmount * purchasePercentage) / 100;
  const remainingAmount = Math.max(totalAmount - paidAmount, 0);

  function getSelectedTeacherName(subjectId: number | string, fallbackTeachers: PackageTeacher[]) {
    return selectedTeachers[String(subjectId)]?.name || fallbackTeachers[0]?.name || '';
  }

  function getSubjectTeacherId(subjectId: number | string) {
    const subject = packageDetails?.subjects.find((entry) => String(entry.id) === String(subjectId));
    const selectedTeacher = selectedTeachers[String(subjectId)];

    return selectedTeacher?.id ?? subject?.teachers[0]?.id ?? null;
  }

  async function handlePurchasePackage() {
    if (!packageDetails) {
      setError('لم يتم تحميل تفاصيل الباقة بعد.');
      return;
    }

    if (!session?.token) {
      setError('لا يوجد رمز دخول صالح لإضافة المواد إلى السلة.');
      return;
    }

    if (isPackageFullyPaid(packageDetails.purchaseInfo)) {
      setError('تم سداد هذه الباقة بالكامل بالفعل.');
      return;
    }

    const missingTeacherSubjects = packageDetails.subjects.filter((subject) => subject.teachers.length > 0 && !getSubjectTeacherId(subject.id));
    if (missingTeacherSubjects.length > 0) {
      setError(`تعذر تحديد المعلم لهذه المواد: ${missingTeacherSubjects.map((subject) => subject.name).join('، ')}`);
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const teacherChoices = Object.fromEntries(
        packageDetails.subjects
          .map((subject) => [String(subject.id), getSubjectTeacherId(subject.id)])
          .filter((entry): entry is [string, number | string] => entry[1] !== null),
      );

      await payPackage(packageDetails.id, teacherChoices, session.token);
      setPaymentResult({
        status: 'success',
        title: 'تم شراء الباقة بنجاح',
        message: 'تمت عملية الدفع بنجاح، يمكنك المتابعة الآن والاطلاع على محفظتك.',
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError('انتهت الجلسة أو أن رمز الدخول غير صالح. سجل الدخول مرة أخرى.');
      } else if (err instanceof Error) {
        setPaymentResult({
          status: 'error',
          title: 'فشل الدفع',
          message: err.message,
        });
      } else {
        setPaymentResult({
          status: 'error',
          title: 'فشل الدفع',
          message: 'تعذر إتمام شراء الباقة حالياً.',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  function renderTeacherOption(teacher: PackageTeacher) {
    return (
      <button
        key={teacher.id}
        onClick={() => {
          if (!selectedTeacherFor) {
            return;
          }

          setSelectedTeachers((prev) => ({ ...prev, [String(selectedTeacherFor)]: teacher }));
          setSelectedTeacherFor(null);
        }}
        className="w-full bg-white p-4 rounded-3xl border border-gray-100 flex items-center justify-between group hover:border-brand-purple/20 transition-all"
      >
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl overflow-hidden bg-gray-100">
            {teacher.image ? (
              <img src={teacher.image} alt={teacher.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <div className="w-full h-full bg-gray-100" />
            )}
          </div>
          <div className="text-right">
            <h4 className="font-medium text-gray-900">{teacher.name}</h4>
            {teacher.students !== null ? <p className="text-gray-400 text-xs">{teacher.students} طالب</p> : null}
          </div>
        </div>
      </button>
    );
  }

  return (
    <div className="pb-32 bg-bg-main min-h-full">
      <Header title="اختر معلمين الدورات" />

      <div className="px-6 space-y-4">
        {packageDetails ? (
          <div className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100">
            <h3 className="text-[16px] font-medium text-gray-900 mb-1">{packageDetails.title}</h3>
            <p className="text-brand-purple text-[13px] mb-2">{packageDetails.price}</p>
            {packageDetails.gradeLevelName ? <p className="text-gray-400 text-[12px]">{packageDetails.gradeLevelName}</p> : null}
            {isPackageFullyPaid(packageDetails.purchaseInfo) ? (
              <p className="text-emerald-600 text-[12px] font-medium mt-3">تم سداد هذه الباقة بالكامل</p>
            ) : hasStartedPackagePurchase(packageDetails.purchaseInfo) ? (
              <div className="mt-4 rounded-2xl bg-orange-50 border border-orange-100 p-4 text-right space-y-2">
                <p className="text-orange-600 text-[12px] font-medium">تم البدء بدفع هذه الباقة</p>
                <p className="text-gray-500 text-[12px]">نسبة الدفع: {purchasePercentage.toFixed(2)}%</p>
                <p className="text-gray-500 text-[12px]">المبلغ المدفوع: {formatCurrency(paidAmount)}</p>
                <p className="text-gray-500 text-[12px]">المبلغ المتبقي: {formatCurrency(remainingAmount)}</p>
              </div>
            ) : null}
          </div>
        ) : null}

        {isLoading &&
          Array.from({ length: 3 }).map((_, index) => (
            <div
              key={`subject-skeleton-${index}`}
              className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 space-y-4 animate-pulse"
            >
              <div className="h-4 w-2/3 bg-gray-100 rounded-full" />
              <div className="h-3 w-1/2 bg-gray-100 rounded-full" />
              <div className="h-12 w-full bg-gray-100 rounded-2xl" />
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

        {!isLoading && !error && packageDetails && packageDetails.subjects.length === 0 ? (
          <div className="bg-white p-8 rounded-[32px] border border-gray-50 text-center shadow-sm">
            <p className="text-gray-400 text-sm">لا توجد مواد مرتبطة بهذه الباقة حالياً.</p>
          </div>
        ) : null}

        {packageDetails?.subjects.map((subject) => (
          <div key={subject.id} className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h4 className="font-medium text-gray-900 text-[15px] mb-3">{subject.name}</h4>
              </div>
              <div className="w-12 h-12 shrink-0">
                <img src="/icons/subjects-packages.svg" alt="" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-gray-400">المعلمون</span>
                {subject.teachers.length ? (
                  <span className="text-[12px] text-brand-purple font-medium">{subject.teachers.length} متاح</span>
                ) : null}
              </div>

              {subject.teachers.length ? (
                <div className="flex flex-wrap gap-2">
                  {subject.teachers.map((teacher) => {
                    const isSelected = selectedTeachers[String(subject.id)]?.id === teacher.id;

                    return (
                      <div
                        key={teacher.id}
                        className={
                          isSelected
                            ? 'px-3 py-1.5 rounded-full bg-brand-purple text-white text-[12px] font-medium'
                            : 'px-3 py-1.5 rounded-full bg-gray-50 text-gray-500 text-[12px] font-medium'
                        }
                      >
                        {teacher.name}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[12px] text-gray-400">لا يوجد معلمون متاحون لهذه المادة حالياً.</p>
              )}
            </div>

            <button
              onClick={() => setSelectedTeacherFor(subject.id)}
              disabled={!subject.teachers.length}
              className="w-full py-3 bg-gray-50 rounded-2xl flex items-center justify-between px-4 group hover:bg-gray-100 transition-all"
            >
              <div className="flex items-center gap-3">
                <Briefcase className="w-5 h-5 text-gray-400" />
                <span className="font-medium text-gray-900 text-[14px]">
                  {subject.teachers.length
                    ? getSelectedTeacherName(subject.id, subject.teachers) || 'اختر المعلم'
                    : 'لا يوجد معلمون حالياً'}
                </span>
              </div>
              <ChevronLeft className="w-5 h-5 text-gray-300 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        ))}

        <div className="pt-6">
          <button
            onClick={() => {
              void handlePurchasePackage();
            }}
            disabled={!packageDetails || packageDetails.subjects.length === 0 || isSubmitting || isPackageFullyPaid(packageDetails.purchaseInfo)}
            className="w-full py-5 bg-brand-purple text-white rounded-3xl font-medium text-[16px] shadow-lg shadow-purple-200 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {packageDetails && isPackageFullyPaid(packageDetails.purchaseInfo)
              ? 'تم سداد الباقة'
              : hasStartedPackagePurchase(packageDetails?.purchaseInfo ?? null)
                ? isSubmitting
                  ? 'جارٍ إكمال الدفع...'
                  : 'إكمال دفع الباقة'
                : isSubmitting
                  ? 'جارٍ إتمام الشراء...'
                  : 'شراء الباقة'}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {selectedTeacherFor && (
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
              className="bg-white w-full max-w-sm rounded-[40px] p-8 relative"
            >
              <button
                onClick={() => setSelectedTeacherFor(null)}
                className="absolute top-6 left-6 w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center"
              >
                <X className="w-4 h-4 text-gray-400" />
              </button>

              <h3 className="text-xl font-medium text-gray-900 mb-8 text-center">اختر المعلم</h3>
              
              <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2">
                {availableTeachers.length ? (
                  availableTeachers.map(renderTeacherOption)
                ) : (
                  <div className="text-center text-sm text-gray-400 py-8">لا يوجد معلمون متاحون لهذه المادة حالياً.</div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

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
