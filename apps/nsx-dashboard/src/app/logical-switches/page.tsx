"use client";

import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import type { LogicalSwitch, ListResponse } from "@/lib/types";
import DashboardLayout from "@/components/DashboardLayout";
import DataTable, { type Column } from "@/components/DataTable";
import DetailPanel from "@/components/DetailPanel";
import StatusBadge from "@/components/StatusBadge";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";

export default function LogicalSwitchesPage() {
  const { t, locale } = useI18n();
  const [switches, setSwitches] = useState<LogicalSwitch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");
  const [selected, setSelected] = useState<LogicalSwitch | null>(null);
  const [detail, setDetail] = useState<Record<string, unknown> | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/nsx/api/logical-switches", { cache: "no-store" });
      if (!res.ok) throw new Error(t("msg.fetchFail"));
      const data = (await res.json()) as ListResponse<LogicalSwitch>;
      setSwitches(data.items);
      setLastUpdated(new Date().toLocaleString(locale === "ko" ? "ko-KR" : "en-US"));
    } catch (e) {
      setError(e instanceof Error ? e.message : t("msg.unknown"));
    } finally {
      setLoading(false);
    }
  }, [t, locale]);

  useEffect(() => { fetchData(); }, []);

  async function selectSwitch(sw: LogicalSwitch) {
    setSelected(sw);
    setDetailLoading(true);
    try {
      const res = await fetch(`/nsx/api/logical-switches/${encodeURIComponent(sw.id)}`, { cache: "no-store" });
      if (res.ok) setDetail((await res.json()).item);
    } catch {
      // optional
    } finally {
      setDetailLoading(false);
    }
  }

  const columns: Column<LogicalSwitch>[] = [
    { key: "display_name", label: t("common.name"), sortable: true },
    {
      key: "admin_state",
      label: t("switches.adminState"),
      render: (item) => <StatusBadge status={item.admin_state} />,
    },
    { key: "vlan", label: t("switches.vlan") },
    { key: "transport_zone_id", label: t("switches.transportZone") },
  ];

  return (
    <DashboardLayout title={t("switches.title")} onRefresh={fetchData} lastUpdated={lastUpdated}>
      <ErrorBanner message={error} />
      {loading && <LoadingSpinner />}
      {!loading && (
        <DataTable
          columns={columns}
          data={switches}
          selectedId={selected?.id}
          onSelect={selectSwitch}
          searchFields={["display_name", "vlan"]}
        />
      )}

      <DetailPanel
        open={!!selected}
        onClose={() => { setSelected(null); setDetail(null); }}
        title={selected?.display_name ?? t("common.detail")}
      >
        {detailLoading && <LoadingSpinner />}
        {!detailLoading && selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: t("common.id"), value: selected.id },
                { label: t("switches.adminState"), value: selected.admin_state },
                { label: t("switches.vlan"), value: selected.vlan || "-" },
                { label: t("switches.transportZone"), value: selected.transport_zone_id || "-" },
              ].map((f) => (
                <div key={f.label} className="rounded-lg bg-[var(--card-strong)] px-3 py-2">
                  <p className="text-[11px] font-medium text-[var(--text-muted)]">{f.label}</p>
                  <p className="mt-0.5 text-sm font-medium text-[var(--text)] break-all">{String(f.value)}</p>
                </div>
              ))}
            </div>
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
