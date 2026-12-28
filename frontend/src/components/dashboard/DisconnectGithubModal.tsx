import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  CenterMorphModal,
  CenterMorphModalClose,
  CenterMorphModalContent,
} from '@/components/motion/center-morph-modal';
import { Unlink, X, AlertCircle, Loader2, GitBranch } from 'lucide-react';
import { EASE_OUT } from '@/lib/ease';

interface DisconnectGithubModalProps {
  isOpen: boolean;
  username: string | null;
  onClose: () => void;
  onConfirm: () => void;
  isProcessing?: boolean;
}

export const DisconnectGithubModal: React.FC<DisconnectGithubModalProps> = ({
  isOpen,
  username,
  onClose,
  onConfirm,
  isProcessing = false
}) => {
  const shouldReduceMotion = useReducedMotion() ?? false;

  return (
    <CenterMorphModal
      open={isOpen}
      onOpenChange={(next) => !next && !isProcessing && onClose()}
    >
      <CenterMorphModalContent
        ariaLabel="Disconnect GitHub"
        showCloseButton={false}
        dismissible={!isProcessing}
        animation="fade"
        className="max-w-md rounded-3xl border border-slate-200/80 shadow-2xl shadow-slate-900/15 overflow-hidden"
      >
        <motion.div
          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 6 }}
          transition={{ duration: 0.22, ease: EASE_OUT }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-gradient-to-b from-slate-50/90 to-white">
            <div className="flex items-center gap-3.5">
              <motion.div
                initial={shouldReduceMotion ? false : { rotate: -8, scale: 0.9 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 420, damping: 24, delay: 0.05 }}
                className="relative w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center shadow-xs"
              >
                <GitBranch className="w-5 h-5 stroke-[2]" />
                <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center ring-2 ring-white">
                  <Unlink className="w-2.5 h-2.5 stroke-[2.5]" />
                </span>
              </motion.div>
              <div>
                <h3 id="disconnect-github-modal-title" className="text-base font-extrabold text-slate-900 tracking-tight">
                  Disconnect GitHub
                </h3>
                <p className="text-xs font-semibold text-slate-400">
                  Repository Authorization
                </p>
              </div>
            </div>
            <CenterMorphModalClose>
              <button
                type="button"
                disabled={isProcessing}
                aria-label="Close modal"
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
              >
                <X className="w-4 h-4 stroke-[2.5]" />
              </button>
            </CenterMorphModalClose>
          </div>

          {/* Content */}
          <div className="p-6 space-y-4 bg-white">
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: 0.06, ease: EASE_OUT }}
              className="flex items-start gap-3 p-4 rounded-2xl bg-amber-50/50 border border-amber-200/60"
            >
              <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <p className="text-xs font-medium text-slate-600 leading-relaxed">
                Are you sure you want to disconnect GitHub account{' '}
                <span className="font-bold text-slate-900">@{username || 'user'}</span>? Your NEXORA account will remain intact, but repository authorization will be revoked.
              </p>
            </motion.div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 px-6 py-4 bg-slate-50/80 border-t border-slate-100">
            <CenterMorphModalClose>
              <button
                type="button"
                disabled={isProcessing}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 rounded-full transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
            </CenterMorphModalClose>
            <motion.button
              type="button"
              onClick={onConfirm}
              disabled={isProcessing}
              whileHover={shouldReduceMotion || isProcessing ? undefined : { scale: 1.02 }}
              whileTap={shouldReduceMotion || isProcessing ? undefined : { scale: 0.97 }}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-extrabold text-white bg-red-600 hover:bg-red-700 rounded-full shadow-md shadow-red-500/20 transition-colors cursor-pointer disabled:opacity-60"
            >
              {isProcessing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin stroke-[2.5]" />
              ) : (
                <Unlink className="w-3.5 h-3.5 stroke-[2.5]" />
              )}
              <span>{isProcessing ? 'Disconnecting...' : 'Disconnect GitHub'}</span>
            </motion.button>
          </div>
        </motion.div>
      </CenterMorphModalContent>
    </CenterMorphModal>
  );
};
