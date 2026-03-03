"use client";

import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import type { OverviewData } from "@/lib/types";
import DashboardLayout from "@/components/DashboardLayout";
import StatCard from "@/components/StatCard";
import StatusBadge from "@/components/StatusBadge";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";

export default function OverviewPage() {
  const { t, locale } = useI18n();
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/nsx/api/overview", { cache: "no-store" });
      if (!res.ok) throw new Error(t("msg.fetchFail"));
      const json = (await res.json()) as OverviewData;
      setData(json);
      setLastUpdated(new Date().toLocaleString(locale === "ko" ? "ko-KR" : "en-US"));
    } catch (e) {
      setError(e instanceof Error ? e.message : t("msg.unknown"));
    } finally {
      setLoading(false);
    }
  }, [t, locale]);

  useEffect(() => { fetchData(); }, []);

  return (
    <DashboardLayout
      title={t("overview.title")}
      onRefresh={fetchData}
      lastUpdated={lastUpdated}
    >
      <ErrorBanner message={error} />
      {loading && <LoadingSpinner />}
      {!loading && data && (
        <>
          {/* Firewall Status */}
          <div className="card rounded-xl px-5 py-4 flex items-center justify-between">
            <span className="text-sm font-medium text-[var(--text)]">{t("overview.firewallStatus")}</span>
            <StatusBadge status={data.firewall_status} />
          </div>

          {/* Infrastructure */}
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <StatCard label={t("overview.transportZones")} value={data.transport_zones} color="var(--brand)" />
            <StatCard label={t("overview.transportNodes")} value={data.transport_nodes} color="var(--brand)" />
            <StatCard label={t("overview.edgeClusters")} value={data.edge_clusters} color="var(--brand-alt)" />
            <StatCard label={t("overview.logicalSwitches")} value={data.logical_switches} />
            <StatCard label={t("overview.logicalRouters")} value={data.logical_routers} />
            <StatCard label={t("overview.logicalPorts")} value={data.logical_ports} />
            <StatCard label={t("overview.firewallSections")} value={data.firewall_sections} color="var(--warning)" />
            <StatCard label={t("overview.nsGroups")} value={data.ns_groups} />
            <StatCard label={t("overview.ipSets")} value={data.ip_sets} />
            <StatCard label={t("overview.ipPools")} value={data.ip_pools} />
            <StatCard label={t("overview.dhcpServers")} value={data.dhcp_servers} />
            <StatCard label={t("overview.ipsecSessions")} value={data.ipsec_sessions} />
          </section>
        </>
      )}
    </DashboardLayout>
  );
}
