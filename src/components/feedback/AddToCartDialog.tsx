import { Check } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

type AddToCartDialogProps = {
  isOpen: boolean;
  itemLabel: string;
  mode?: 'added' | 'exists';
  onCancel: () => void;
  onGoToCart: () => void;
};

export function AddToCartDialog({ isOpen, itemLabel, mode = 'added', onCancel, onGoToCart }: AddToCartDialogProps) {
  const isExisting = mode === 'exists';

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] bg-black/40 flex items-center justify-center p-6"
        >
          <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 50, opacity: 0 }}
            className="bg-white w-full max-w-sm rounded-[40px] p-8 relative flex flex-col items-center text-center"
          >
            <div
              className={
                isExisting
                  ? 'w-20 h-20 rounded-full bg-amber-100 text-amber-500 flex items-center justify-center mb-6 text-3xl font-semibold'
                  : 'w-20 h-20 rounded-full bg-emerald-500 text-white flex items-center justify-center mb-6 shadow-xl shadow-emerald-100'
              }
            >
              {isExisting ? '!' : <Check className="w-10 h-10" strokeWidth={2.5} />}
            </div>

            <h3 className="text-2xl font-medium text-gray-900 mb-3">
              {isExisting ? 'الدورة موجودة بالفعل' : 'تمت الإضافة إلى السلة'}
            </h3>
            <p className="text-gray-400 font-medium mb-8 leading-relaxed">
              {isExisting
                ? `${itemLabel} موجودة بالفعل في سلة الشراء. يمكنك الانتقال إلى السلة لمراجعتها.`
                : `تمت إضافة ${itemLabel} إلى سلة الشراء. يمكنك المتابعة أو الانتقال إلى السلة الآن.`}
            </p>

            <div className="w-full space-y-3">
              <button
                onClick={onGoToCart}
                className="w-full py-4 bg-brand-purple text-white rounded-2xl font-medium text-[16px] shadow-lg shadow-purple-200"
              >
                الذهاب إلى السلة
              </button>
              <button
                onClick={onCancel}
                className="w-full py-4 border border-gray-200 text-gray-500 rounded-2xl font-medium text-[16px] hover:bg-gray-50 transition-colors"
              >
                إلغاء
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
