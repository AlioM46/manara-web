import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

type PaymentResultDialogProps = {
  isOpen: boolean;
  status: 'success' | 'error';
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onClose: () => void;
};

export function PaymentResultDialog({
  isOpen,
  status,
  title,
  message,
  confirmLabel = 'متابعة',
  cancelLabel = 'إغلاق',
  onConfirm,
  onClose,
}: PaymentResultDialogProps) {
  const isSuccess = status === 'success';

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
            className="bg-white w-full max-w-sm rounded-[40px] p-10 relative flex flex-col items-center text-center"
          >
            <button
              onClick={onClose}
              className="absolute top-6 left-6 w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center"
            >
              <X className="w-4 h-4 text-gray-400" />
            </button>

            <div
              className={
                isSuccess
                  ? 'w-20 h-20 bg-emerald-500 rounded-full flex items-center justify-center mb-8 shadow-xl shadow-emerald-100'
                  : 'w-20 h-20 bg-red-100 text-red-500 rounded-full flex items-center justify-center mb-8 text-3xl font-semibold'
              }
            >
              {isSuccess ? (
                <svg viewBox="0 0 24 24" className="w-10 h-10 text-white" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                '!'
              )}
            </div>

            <h3 className="text-2xl font-medium text-gray-900 mb-4">{title}</h3>
            <p className="text-gray-400 font-medium mb-8 leading-relaxed">{message}</p>

            <div className="w-full space-y-3">
              <button
                onClick={onConfirm}
                className="w-full py-5 bg-brand-purple text-white rounded-2xl font-medium text-lg shadow-lg shadow-purple-200"
              >
                {confirmLabel}
              </button>
              {!isSuccess ? (
                <button
                  onClick={onClose}
                  className="w-full py-4 border border-gray-200 text-gray-500 rounded-2xl font-medium text-[16px] hover:bg-gray-50 transition-colors"
                >
                  {cancelLabel}
                </button>
              ) : null}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
