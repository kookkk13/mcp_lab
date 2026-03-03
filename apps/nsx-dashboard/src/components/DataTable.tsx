"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useI18n } from "@/lib/i18n";

export type Column<T> = {
  key: string;
  label: string;
  render?: (item: T) => React.ReactNode;
  sortable?: boolean;
};

export default function DataTable<T extends { id: string }>({
  columns,
  data,
  selectedId,
  onSelect,
  searchFields,
}: {
  columns: Column<T>[];
  data: T[];
  selectedId?: string;
  onSelect?: (item: T) => void;
  searchFields?: (keyof T)[];
}) {
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortAsc, setSortAsc] = useState(true);

  const filtered = useMemo(() => {
    const text = search.trim().toLowerCase();
    if (!text || !searchFields) return data;
    return data.filter((item) =>
      searchFields.some((f) => String(item[f] ?? "").toLowerCase().includes(text)),
    );
  }, [data, search, searchFields]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    return [...filtered].sort((a, b) => {
      const av = String((a as Record<string, unknown>)[sortKey] ?? "");
      const bv = String((b as Record<string, unknown>)[sortKey] ?? "");
      return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
    });
  }, [filtered, sortKey, sortAsc]);

  function handleSort(key: string) {
    if (sortKey === key) setSortAsc(!sortAsc);
    else {
      setSortKey(key);
      setSortAsc(true);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="card-elevated rounded-xl"
    >
      <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-3">
        <span className="text-xs text-[var(--text-muted)]">
          {t("common.total")} {sorted.length}
        </span>
        {searchFields && (
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("common.search")}
            className="h-7 w-48 rounded-md border border-[var(--line)] bg-[var(--card-strong)] px-2.5 text-xs outline-none transition focus:border-[var(--brand)]"
          />
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--line)] bg-[var(--card-strong)]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-5 py-2 text-[11px] font-medium text-[var(--text-muted)] uppercase tracking-wider ${
                    col.sortable ? "cursor-pointer select-none hover:text-[var(--text)]" : ""
                  }`}
                  onClick={() => col.sortable && handleSort(col.key)}
                >
                  {col.label}
                  {sortKey === col.key && (sortAsc ? " \u25B2" : " \u25BC")}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-5 py-4 text-center text-sm text-[var(--text-muted)]">
                  {t("common.empty")}
                </td>
              </tr>
            )}
            {sorted.map((item, idx) => (
              <tr
                key={item.id}
                onClick={() => onSelect?.(item)}
                className={`border-b border-[var(--line)] transition last:border-b-0 ${
                  onSelect ? "cursor-pointer" : ""
                } ${
                  selectedId === item.id
                    ? "bg-[var(--brand-soft)]"
                    : idx % 2 === 0
                    ? "bg-white"
                    : "bg-[var(--card-strong)]/50"
                } ${onSelect ? "hover:bg-[var(--card-strong)]" : ""}`}
              >
                {columns.map((col) => (
                  <td key={col.key} className="px-5 py-2.5 text-sm text-[var(--text)]">
                    {col.render
                      ? col.render(item)
                      : String((item as Record<string, unknown>)[col.key] ?? "-")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
}
