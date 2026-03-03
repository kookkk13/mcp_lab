"use client";

import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import type { TransportZone, TransportNode, ListResponse } from "@/lib/types";
import DashboardLayout from "@/components/DashboardLayout";
import DataTable, { type Column } from "@/components/DataTable";
import DetailPanel from "@/components/DetailPanel";
import StatusBadge from "@/components/StatusBadge";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";

export default function TransportPage() {
  const { t, locale } = useI18n();
  const [zones, setZones] = useState<TransportZone[]>([]);
  const [nodes, setNodes] = useState<TransportNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");
  const [selectedNode, setSelectedNode] = useState<TransportNode | null>(null);
  const [nodeStatus, setNodeStatus] = useState<Record<string, unknown> | null>(null);
  const [nodeInterfaces, setNodeInterfaces] = useState<Record<string, unknown>[] | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [zRes, nRes] = await Promise.all([
        fetch("/nsx/api/transport-zones", { cache: "no-store" }),
        fetch("/nsx/api/transport-nodes", { cache: "no-store" }),
      ]);
      if (!zRes.ok || !nRes.ok) throw new Error(t("msg.fetchFail"));
      const zData = (await zRes.json()) as ListResponse<TransportZone>;
      const nData = (await nRes.json()) as ListResponse<TransportNode>;
      setZones(zData.items);
      setNodes(nData.items);
      setLastUpdated(new Date().toLocaleString(locale === "ko" ? "ko-KR" : "en-US"));
    } catch (e) {
      setError(e instanceof Error ? e.message : t("msg.unknown"));
    } finally {
      setLoading(false);
    }
  }, [t, locale]);

  useEffect(() => { fetchData(); }, []);

  async function selectNode(node: TransportNode) {
    setSelectedNode(node);
    setDetailLoading(true);
    try {
      const [sRes, iRes] = await Promise.all([
        fetch(`/nsx/api/transport-nodes/${encodeURIComponent(node.id)}/status`, { cache: "no-store" }),
        fetch(`/nsx/api/transport-nodes/${encodeURIComponent(node.id)}/interfaces`, { cache: "no-store" }),
      ]);
      if (sRes.ok) setNodeStatus((await sRes.json()).item);
      if (iRes.ok) setNodeInterfaces((await iRes.json()).items);
    } catch {
      // detail fetch optional
    } finally {
      setDetailLoading(false);
    }
  }

  const zoneColumns: Column<TransportZone>[] = [
    { key: "display_name", label: t("common.name"), sortable: true },
    { key: "transport_type", label: t("transport.type"), sortable: true },
    { key: "host_switch_name", label: "Host Switch" },
  ];

  const nodeColumns: Column<TransportNode>[] = [
    { key: "display_name", label: t("common.name"), sortable: true },
    { key: "resource_type", label: t("transport.type") },
  ];

  return (
    <DashboardLayout title={t("transport.title")} onRefresh={fetchData} lastUpdated={lastUpdated}>
      <ErrorBanner message={error} />
      {loading && <LoadingSpinner />}
      {!loading && (
        <>
          <h2 className="text-sm font-semibold text-[var(--text)]">{t("transport.zones")}</h2>
          <DataTable
            columns={zoneColumns}
            data={zones}
            searchFields={["display_name", "transport_type"]}
          />

          <h2 className="text-sm font-semibold text-[var(--text)] mt-6">{t("transport.nodes")}</h2>
          <DataTable
            columns={nodeColumns}
            data={nodes}
            selectedId={selectedNode?.id}
            onSelect={selectNode}
            searchFields={["display_name"]}
          />
        </>
      )}

      <DetailPanel
        open={!!selectedNode}
        onClose={() => { setSelectedNode(null); setNodeStatus(null); setNodeInterfaces(null); }}
        title={selectedNode?.display_name ?? t("common.detail")}
      >
        {detailLoading && <LoadingSpinner />}
        {!detailLoading && selectedNode && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-[var(--card-strong)] px-3 py-2">
                <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("common.id")}</p>
                <p className="mt-0.5 text-sm font-medium text-[var(--text)] break-all">{selectedNode.id}</p>
              </div>
              <div className="rounded-lg bg-[var(--card-strong)] px-3 py-2">
                <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("transport.type")}</p>
                <p className="mt-0.5 text-sm font-medium text-[var(--text)]">{selectedNode.resource_type ?? "-"}</p>
              </div>
            </div>

            {nodeStatus && (
              <div>
                <p className="text-[11px] font-medium text-[var(--text-muted)] mb-2">{t("transport.status")}</p>
                <StatusBadge status={String((nodeStatus as Record<string, unknown>).status ?? "UNKNOWN")} />
              </div>
            )}

            {nodeInterfaces && nodeInterfaces.length > 0 && (
              <div>
                <p className="text-[11px] font-medium text-[var(--text-muted)] mb-2">{t("transport.interfaces")}</p>
                <div className="space-y-2">
                  {nodeInterfaces.map((iface, i) => {
                    const interfaceId = iface.interface_id ?? iface.display_name ?? `Interface ${i}`;
                    const adminStatus = iface.admin_status;
                    const linkStatus = iface.link_status;
                    return (
                      <div key={i} className="rounded-lg border border-[var(--line)] p-3 text-xs">
                        <p className="font-medium">{String(interfaceId)}</p>
                        {adminStatus ? (
                          <p className="text-[var(--text-muted)]">Admin: {String(adminStatus)}</p>
                        ) : null}
                        {linkStatus ? (
                          <p className="text-[var(--text-muted)]">Link: {String(linkStatus)}</p>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </DetailPanel>
    </DashboardLayout>
  );
}
