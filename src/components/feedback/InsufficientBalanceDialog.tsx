import { AnimatePresence, motion } from 'motion/react';

type InsufficientBalanceDialogProps = {
  isOpen: boolean;
  balance: string;
  requiredAmount: string;
  onCancel: () => void;
  onGoToWallet: () => void;
};

export function InsufficientBalanceDialog({
  isOpen,
  balance,
  requiredAmount,
  onCancel,
  onGoToWallet,
}: InsufficientBalanceDialogProps) {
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
            <div className="w-20 h-20 rounded-full bg-orange-100 text-orange-500 flex items-center justify-center mb-6 text-2xl font-semibold">
              !
            </div>

            <h3 className="text-2xl font-medium text-gray-900 mb-3">الرصيد غير كاف</h3>
            <p className="text-gray-400 font-medium mb-2 leading-relaxed">رصيدك الحالي {balance}</p>
            <p className="text-gray-400 font-medium mb-8 leading-relaxed">سعر هذه الباقة {requiredAmount}</p>

            <div className="w-full space-y-3">
              <button
                onClick={onGoToWallet}
                className="w-full py-4 bg-brand-purple text-white rounded-2xl font-medium text-[16px] shadow-lg shadow-purple-200"
              >
                الذهاب إلى المحفظة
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
