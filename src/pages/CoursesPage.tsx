import { useEffect, useState } from 'react';
import { AlertCircle, Briefcase, Star } from 'lucide-react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { AddToCartDialog } from '../components/feedback/AddToCartDialog';
import { useAuth } from '../features/auth/AuthContext';
import { addCartItem, getCart } from '../features/cart/cart-api';
import { getCourses, type Course } from '../features/courses/courses-api';
import { ApiError } from '../lib/api';
import { Header } from '../components/layout/Header';

type CartDialogState = {
  course: Course;
  mode: 'added' | 'exists';
} | null;

const COURSE_SKELETON_COUNT = 6;

export function CoursesPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [cartDialog, setCartDialog] = useState<CartDialogState>(null);
  const [addingCourseId, setAddingCourseId] = useState<number | string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isCancelled = false;

    async function loadCourses() {
      if (!session?.token) {
        setError('لا يوجد رمز دخول صالح لجلب الدورات.');
        setCourses([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError('');

      try {
        const nextCourses = await getCourses(session.token);
        if (!isCancelled) {
          setCourses(nextCourses);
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
          setError('تعذر جلب الدورات حالياً.');
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    loadCourses();

    return () => {
      isCancelled = true;
    };
  }, [reloadKey, session?.token]);

  async function handleAddToCart(course: Course) {
    if (!session?.token) {
      setError('لا يوجد رمز دخول صالح لإضافة الدورة إلى السلة.');
      return;
    }

    setAddingCourseId(course.id);
    setError('');

    try {
      const cartSummary = await getCart(session.token);
      const alreadyInCart = cartSummary.items.some((item) => String(item.courseId) === String(course.id));

      if (alreadyInCart) {
        setCartDialog({
          course,
          mode: 'exists',
        });
        return;
      }

      await addCartItem({ courseId: course.id }, session.token);
      setCartDialog({
        course,
        mode: 'added',
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError('انتهت الجلسة أو أن رمز الدخول غير صالح. سجل الدخول مرة أخرى.');
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('تعذر إضافة الدورة إلى السلة حالياً.');
      }
    } finally {
      setAddingCourseId(null);
    }
  }

  return (
    <div className="pb-32 bg-bg-main min-h-full" dir="rtl">
      <Header title="كل الدورات" showBack={true} />

      <div className="px-6 space-y-4">
        {isLoading &&
          Array.from({ length: COURSE_SKELETON_COUNT }).map((_, index) => (
            <div
              key={`course-skeleton-${index}`}
              className="bg-white p-5 rounded-[32px] shadow-sm border border-gray-50 flex gap-4 items-stretch animate-pulse"
            >
              <div className="w-[100px] rounded-2xl bg-gray-100 shrink-0 self-stretch" />
              <div className="flex-1 space-y-4 py-1">
                <div className="h-4 w-3/4 bg-gray-100 rounded-full mr-auto" />
                <div className="h-3 w-1/4 bg-gray-100 rounded-full mr-auto" />
                <div className="h-3 w-1/2 bg-gray-100 rounded-full" />
                <div className="h-10 w-full bg-gray-100 rounded-2xl" />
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
              onClick={() => {
                setReloadKey((current) => current + 1);
              }}
              className="px-5 py-2.5 rounded-2xl border border-brand-purple text-brand-purple text-sm font-medium hover:bg-brand-purple/5 transition-colors"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : null}

        {!isLoading && !error && courses.length === 0 ? (
          <div className="bg-white p-8 rounded-[32px] border border-gray-50 text-center shadow-sm">
            <p className="text-gray-400 text-sm">لا توجد دورات متاحة حالياً.</p>
          </div>
        ) : null}

        {courses.map((course) => (
          <motion.div
            key={course.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-5 rounded-[32px] shadow-sm border border-gray-50 flex gap-4 items-stretch"
          >
            <div className="w-[100px] rounded-2xl bg-gray-100 overflow-hidden shrink-0 self-stretch">
              {course.image_url ? (
                <img
                  src={course.image_url}
                  alt={course.title}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-full h-full bg-gray-100" />
              )}
            </div>

            <div className="flex-1">
              <h3 className="font-medium text-gray-900 text-[15px] mb-1 text-right">{course.title}</h3>

              {course.rating !== null ? (
                <div className="flex items-center justify-end gap-1 text-gray-400 text-[12px] mb-4">
                  <span>({course.rating})</span>
                  <Star className="w-3.5 h-3.5 text-yellow-400 fill-current" />
                </div>
              ) : (
                <div className="h-[18px] mb-4" />
              )}

              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-1.5 text-gray-400 text-[11px]">
                  <Briefcase className="w-4 h-4" />
                  <span>{course.instructor}</span>
                </div>
                <div className="text-brand-purple font-medium text-[15px] whitespace-nowrap">
                  <span>{course.price}</span>
                </div>
              </div>

              <button
                onClick={() => {
                  void handleAddToCart(course);
                }}
                disabled={addingCourseId === course.id}
                className="w-full py-2.5 border border-brand-purple text-brand-purple rounded-2xl font-medium text-[14px] hover:bg-brand-purple/5 transition-colors"
              >
                {addingCourseId === course.id ? 'جارٍ الإضافة...' : 'أضف إلى السلة'}
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      <AddToCartDialog
        isOpen={Boolean(cartDialog)}
        itemLabel={cartDialog?.course.title ?? 'الدورة'}
        mode={cartDialog?.mode ?? 'added'}
        onCancel={() => setCartDialog(null)}
        onGoToCart={() => {
          setCartDialog(null);
          navigate('/cart');
        }}
      />
    </div>
  );
}
