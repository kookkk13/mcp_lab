"use client";

import { useI18n } from "@/lib/i18n";
import Sidebar from "./Sidebar";

export default function DashboardLayout({
  title,
  children,
  actions,
  onRefresh,
  lastUpdated,
}: {
  title: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
  onRefresh?: () => void;
  lastUpdated?: string;
}) {
  const { t } = useI18n();

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[var(--line)] bg-white/80 px-6 py-3 backdrop-blur-sm">
          <div>
            <h1 className="text-lg font-semibold text-[var(--text)]">{title}</h1>
            {!!lastUpdated && (
              <p className="text-[11px] text-[var(--text-muted)]">
                {t("header.updated")} {lastUpdated}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {actions}
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                className="flex h-8 items-center gap-1.5 rounded-md border border-[var(--line)] bg-white px-3 text-xs font-medium text-[var(--text)] transition hover:bg-[var(--card-strong)]"
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                {t("header.refresh")}
              </button>
            )}
          </div>
        </header>
        <div className="p-5 space-y-5">{children}</div>
      </main>
    </div>
  );
}
