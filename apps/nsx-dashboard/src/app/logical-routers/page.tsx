"use client";

import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import type { LogicalRouter, ListResponse } from "@/lib/types";
import DashboardLayout from "@/components/DashboardLayout";
import DataTable, { type Column } from "@/components/DataTable";
import DetailPanel from "@/components/DetailPanel";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";

export default function LogicalRoutersPage() {
  const { t, locale } = useI18n();
  const [routers, setRouters] = useState<LogicalRouter[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");
  const [selected, setSelected] = useState<LogicalRouter | null>(null);
  const [routingTable, setRoutingTable] = useState<Record<string, unknown>[] | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/nsx/api/logical-routers", { cache: "no-store" });
      if (!res.ok) throw new Error(t("msg.fetchFail"));
      const data = (await res.json()) as ListResponse<LogicalRouter>;
      setRouters(data.items);
      setLastUpdated(new Date().toLocaleString(locale === "ko" ? "ko-KR" : "en-US"));
    } catch (e) {
      setError(e instanceof Error ? e.message : t("msg.unknown"));
    } finally {
      setLoading(false);
    }
  }, [t, locale]);

  useEffect(() => { fetchData(); }, []);

  async function selectRouter(router: LogicalRouter) {
    setSelected(router);
    setDetailLoading(true);
    setRoutingTable(null);
    try {
      const res = await fetch(`/nsx/api/logical-routers/${encodeURIComponent(router.id)}/routing-table`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setRoutingTable(data.items ?? []);
      }
    } catch {
      // optional
    } finally {
      setDetailLoading(false);
    }
  }

  const columns: Column<LogicalRouter>[] = [
    { key: "display_name", label: t("common.name"), sortable: true },
    { key: "router_type", label: t("routers.type"), sortable: true },
    { key: "high_availability_mode", label: t("routers.haMode") },
  ];

  return (
    <DashboardLayout title={t("routers.title")} onRefresh={fetchData} lastUpdated={lastUpdated}>
      <ErrorBanner message={error} />
      {loading && <LoadingSpinner />}
      {!loading && (
        <DataTable
          columns={columns}
          data={routers}
          selectedId={selected?.id}
          onSelect={selectRouter}
          searchFields={["display_name", "router_type"]}
        />
      )}

      <DetailPanel
        open={!!selected}
        onClose={() => { setSelected(null); setRoutingTable(null); }}
        title={selected?.display_name ?? t("common.detail")}
      >
        {detailLoading && <LoadingSpinner />}
        {!detailLoading && selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: t("common.id"), value: selected.id },
                { label: t("routers.type"), value: selected.router_type },
                { label: t("routers.haMode"), value: selected.high_availability_mode || "-" },
              ].map((f) => (
                <div key={f.label} className="rounded-lg bg-[var(--card-strong)] px-3 py-2">
                  <p className="text-[11px] font-medium text-[var(--text-muted)]">{f.label}</p>
                  <p className="mt-0.5 text-sm font-medium text-[var(--text)] break-all">{f.value}</p>
                </div>
              ))}
            </div>

            {routingTable && routingTable.length > 0 && (
              <div>
                <p className="text-[11px] font-medium text-[var(--text-muted)] mb-2">{t("routers.routingTable")}</p>
                <div className="overflow-x-auto rounded-lg border border-[var(--line)]">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-[var(--card-strong)] border-b border-[var(--line)]">
                        <th className="px-3 py-1.5 font-medium text-[var(--text-muted)]">{t("routers.network")}</th>
                        <th className="px-3 py-1.5 font-medium text-[var(--text-muted)]">{t("routers.nextHop")}</th>
                        <th className="px-3 py-1.5 font-medium text-[var(--text-muted)]">{t("routers.routeType")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {routingTable.map((route, i) => (
                        <tr key={i} className="border-b border-[var(--line)] last:border-b-0">
                          <td className="px-3 py-1.5 font-mono">{String(route.network ?? "-")}</td>
                          <td className="px-3 py-1.5 font-mono">{String(route.next_hop ?? "-")}</td>
                          <td className="px-3 py-1.5">{String(route.route_type ?? "-")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {selected.description && (
              <div>
                <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("common.description")}</p>
                <p className="mt-1 text-sm text-[var(--text)]">{selected.description}</p>
              </div>
            )}
          </div>
        )}
      </DetailPanel>
    </DashboardLayout>
  );
}
