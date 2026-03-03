"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useI18n } from "@/lib/i18n";

export default function ConfirmModal({
  open,
  title,
  message,
  onConfirm,
  onCancel,
  loading,
  danger,
}: {
  open: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
  danger?: boolean;
}) {
  const { t } = useI18n();

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
          onClick={onCancel}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.2 }}
            className="mx-4 w-full max-w-sm rounded-xl border border-[var(--line)] bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4">
              <h3 className="text-sm font-semibold text-[var(--text)]">{title}</h3>
              <p className="mt-2 text-sm text-[var(--text-muted)]">{message}</p>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-[var(--line)] px-5 py-3">
              <button
                type="button"
                onClick={onCancel}
                className="h-8 rounded-md border border-[var(--line)] bg-white px-3.5 text-xs font-medium text-[var(--text)] transition hover:bg-[var(--card-strong)]"
              >
                {t("common.cancel")}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={loading}
                className={`h-8 rounded-md px-3.5 text-xs font-medium text-white transition disabled:opacity-40 ${
                  danger
                    ? "bg-red-500 hover:bg-red-600"
                    : "bg-[var(--brand)] hover:brightness-110"
                }`}
              >
                {loading ? t("common.loading") : t("common.confirm")}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
