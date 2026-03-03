"use client";

import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import type { EdgeCluster, ListResponse } from "@/lib/types";
import DashboardLayout from "@/components/DashboardLayout";
import DataTable, { type Column } from "@/components/DataTable";
import DetailPanel from "@/components/DetailPanel";
import StatusBadge from "@/components/StatusBadge";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";

export default function EdgeClustersPage() {
  const { t, locale } = useI18n();
  const [clusters, setClusters] = useState<EdgeCluster[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");
  const [selected, setSelected] = useState<EdgeCluster | null>(null);
  const [detail, setDetail] = useState<Record<string, unknown> | null>(null);
  const [status, setStatus] = useState<Record<string, unknown> | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/nsx/api/edge-clusters", { cache: "no-store" });
      if (!res.ok) throw new Error(t("msg.fetchFail"));
      const data = (await res.json()) as ListResponse<EdgeCluster>;
      setClusters(data.items);
      setLastUpdated(new Date().toLocaleString(locale === "ko" ? "ko-KR" : "en-US"));
    } catch (e) {
      setError(e instanceof Error ? e.message : t("msg.unknown"));
    } finally {
      setLoading(false);
    }
  }, [t, locale]);

  useEffect(() => { fetchData(); }, []);

  async function selectCluster(cluster: EdgeCluster) {
    setSelected(cluster);
    setDetailLoading(true);
    try {
      const [dRes, sRes] = await Promise.all([
        fetch(`/nsx/api/edge-clusters/${encodeURIComponent(cluster.id)}`, { cache: "no-store" }),
        fetch(`/nsx/api/edge-clusters/${encodeURIComponent(cluster.id)}/status`, { cache: "no-store" }),
      ]);
      if (dRes.ok) setDetail((await dRes.json()).item);
      if (sRes.ok) setStatus((await sRes.json()).item);
    } catch {
      // optional
    } finally {
      setDetailLoading(false);
    }
  }

  const columns: Column<EdgeCluster>[] = [
    { key: "display_name", label: t("common.name"), sortable: true },
    { key: "member_count", label: t("edge.members"), sortable: true },
    { key: "deployment_type", label: t("edge.deploymentType") },
  ];

  return (
    <DashboardLayout title={t("edge.title")} onRefresh={fetchData} lastUpdated={lastUpdated}>
      <ErrorBanner message={error} />
      {loading && <LoadingSpinner />}
      {!loading && (
        <DataTable
          columns={columns}
          data={clusters}
          selectedId={selected?.id}
          onSelect={selectCluster}
          searchFields={["display_name"]}
        />
      )}

      <DetailPanel
        open={!!selected}
        onClose={() => { setSelected(null); setDetail(null); setStatus(null); }}
        title={selected?.display_name ?? t("common.detail")}
      >
        {detailLoading && <LoadingSpinner />}
        {!detailLoading && selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-[var(--card-strong)] px-3 py-2">
                <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("common.id")}</p>
                <p className="mt-0.5 text-sm font-medium text-[var(--text)] break-all">{selected.id}</p>
              </div>
              <div className="rounded-lg bg-[var(--card-strong)] px-3 py-2">
                <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("edge.members")}</p>
                <p className="mt-0.5 text-sm font-medium text-[var(--text)]">{selected.member_count}</p>
              </div>
              <div className="rounded-lg bg-[var(--card-strong)] px-3 py-2">
                <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("edge.deploymentType")}</p>
                <p className="mt-0.5 text-sm font-medium text-[var(--text)]">{selected.deployment_type || "-"}</p>
              </div>
            </div>

            {status && (
              <div>
                <p className="text-[11px] font-medium text-[var(--text-muted)] mb-2">{t("common.status")}</p>
                <StatusBadge status={String((status as Record<string, unknown>).status ?? "UNKNOWN")} />
                {Array.isArray((status as Record<string, unknown>).member_status) && (
                  <div className="mt-2 space-y-1">
                    {((status as Record<string, unknown>).member_status as { transport_node_id: string; status: string }[]).map((m, i) => (
                      <div key={i} className="flex items-center justify-between rounded-lg border border-[var(--line)] px-3 py-1.5 text-xs">
                        <span className="font-mono text-[var(--text-muted)]">{m.transport_node_id}</span>
                        <StatusBadge status={m.status} />
                      </div>
                    ))}
                  </div>
                )}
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
