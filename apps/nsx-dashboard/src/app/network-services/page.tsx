"use client";

import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import type { DHCPServer, IPPool, IPSecSession, ListResponse } from "@/lib/types";
import DashboardLayout from "@/components/DashboardLayout";
import DataTable, { type Column } from "@/components/DataTable";
import DetailPanel from "@/components/DetailPanel";
import StatusBadge from "@/components/StatusBadge";
import StatCard from "@/components/StatCard";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";

type Selection =
  | { kind: "dhcp"; item: DHCPServer }
  | { kind: "vpn"; item: IPSecSession }
  | { kind: "pool"; item: IPPool }
  | null;

export default function NetworkServicesPage() {
  const { t, locale } = useI18n();
  const [dhcpServers, setDhcpServers] = useState<DHCPServer[]>([]);
  const [ipsecSessions, setIpsecSessions] = useState<IPSecSession[]>([]);
  const [ipPools, setIpPools] = useState<IPPool[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");
  const [selected, setSelected] = useState<Selection>(null);
  const [detail, setDetail] = useState<Record<string, unknown> | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [dhcpRes, vpnRes, poolRes] = await Promise.all([
        fetch("/nsx/api/dhcp-servers", { cache: "no-store" }),
        fetch("/nsx/api/ipsec-sessions", { cache: "no-store" }),
        fetch("/nsx/api/ip-pools", { cache: "no-store" }),
      ]);
      if (!dhcpRes.ok || !vpnRes.ok || !poolRes.ok) throw new Error(t("msg.fetchFail"));

      const dhcpData = (await dhcpRes.json()) as ListResponse<DHCPServer>;
      const vpnData = (await vpnRes.json()) as ListResponse<IPSecSession>;
      const poolData = (await poolRes.json()) as ListResponse<IPPool>;
      setDhcpServers(dhcpData.items);
      setIpsecSessions(vpnData.items);
      setIpPools(poolData.items);
      setLastUpdated(new Date().toLocaleString(locale === "ko" ? "ko-KR" : "en-US"));
    } catch (e) {
      setError(e instanceof Error ? e.message : t("msg.unknown"));
    } finally {
      setLoading(false);
    }
  }, [locale, t]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  async function selectDhcp(server: DHCPServer) {
    setSelected({ kind: "dhcp", item: server });
    setDetail(null);
    setDetailLoading(true);
    try {
      const res = await fetch(`/nsx/api/dhcp-servers/${encodeURIComponent(server.id)}`, { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { item: Record<string, unknown> };
        setDetail(data.item);
      }
    } catch {
      // detail loading is optional
    } finally {
      setDetailLoading(false);
    }
  }

  async function selectVpn(session: IPSecSession) {
    setSelected({ kind: "vpn", item: session });
    setDetail(null);
    setDetailLoading(true);
    try {
      const res = await fetch(`/nsx/api/ipsec-sessions/${encodeURIComponent(session.id)}`, { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { item: Record<string, unknown> };
        setDetail(data.item);
      }
    } catch {
      // detail loading is optional
    } finally {
      setDetailLoading(false);
    }
  }

  function selectPool(pool: IPPool) {
    setSelected({ kind: "pool", item: pool });
    setDetail(pool as unknown as Record<string, unknown>);
    setDetailLoading(false);
  }

  const dhcpColumns: Column<DHCPServer>[] = [
    { key: "display_name", label: t("common.name"), sortable: true },
    { key: "server_ip", label: t("services.serverIp") },
    { key: "attached_logical_port_id", label: t("services.logicalPort") },
  ];

  const vpnColumns: Column<IPSecSession>[] = [
    { key: "display_name", label: t("common.name"), sortable: true },
    { key: "peer_address", label: t("services.peerAddress") },
    {
      key: "enabled",
      label: t("services.enabled"),
      render: (item) => <StatusBadge status={item.enabled ? "ENABLED" : "DISABLED"} />,
    },
  ];

  const poolColumns: Column<IPPool>[] = [
    { key: "display_name", label: t("common.name"), sortable: true },
    {
      key: "subnets",
      label: t("services.subnets"),
      render: (item) => {
        if (!item.subnets || item.subnets.length === 0) return "-";
        const preview = item.subnets.slice(0, 2).join(", ");
        return (
          <span className="font-mono text-xs">
            {preview}
            {item.subnets.length > 2 ? ` +${item.subnets.length - 2}` : ""}
          </span>
        );
      },
    },
    { key: "description", label: t("common.description") },
  ];

  const detailItem =
    detail ??
    (selected ? (selected.item as unknown as Record<string, unknown>) : null);

  const poolSubnetsRaw = detailItem ? detailItem["subnets"] : undefined;
  const poolSubnets = Array.isArray(poolSubnetsRaw)
    ? poolSubnetsRaw.map((subnet) => String(subnet))
    : selected?.kind === "pool"
      ? selected.item.subnets ?? []
      : [];

  return (
    <DashboardLayout
      title={t("services.title")}
      onRefresh={fetchData}
      lastUpdated={lastUpdated}
    >
      <ErrorBanner message={error} />
      {loading && <LoadingSpinner />}
      {!loading && (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard label={t("services.dhcp")} value={dhcpServers.length} color="var(--brand)" />
            <StatCard label={t("services.vpn")} value={ipsecSessions.length} color="var(--warning)" />
            <StatCard label={t("services.ipPools")} value={ipPools.length} color="var(--brand-alt)" />
          </section>

          <h2 className="mt-2 text-sm font-semibold text-[var(--text)]">{t("services.dhcp")}</h2>
          <DataTable
            columns={dhcpColumns}
            data={dhcpServers}
            selectedId={selected?.kind === "dhcp" ? selected.item.id : undefined}
            onSelect={selectDhcp}
            searchFields={["display_name", "server_ip"]}
          />

          <h2 className="mt-6 text-sm font-semibold text-[var(--text)]">{t("services.vpn")}</h2>
          <DataTable
            columns={vpnColumns}
            data={ipsecSessions}
            selectedId={selected?.kind === "vpn" ? selected.item.id : undefined}
            onSelect={selectVpn}
            searchFields={["display_name", "peer_address"]}
          />

          <h2 className="mt-6 text-sm font-semibold text-[var(--text)]">{t("services.ipPools")}</h2>
          <DataTable
            columns={poolColumns}
            data={ipPools}
            selectedId={selected?.kind === "pool" ? selected.item.id : undefined}
            onSelect={selectPool}
            searchFields={["display_name"]}
          />
        </>
      )}

      <DetailPanel
        open={!!selected}
        onClose={() => {
          setSelected(null);
          setDetail(null);
        }}
        title={selected?.item.display_name ?? t("common.detail")}
      >
        {detailLoading && <LoadingSpinner />}
        {!detailLoading && selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-[var(--card-strong)] px-3 py-2">
                <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("common.id")}</p>
                <p className="mt-0.5 break-all text-sm font-medium text-[var(--text)]">{selected.item.id}</p>
              </div>
              <div className="rounded-lg bg-[var(--card-strong)] px-3 py-2">
                <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("transport.type")}</p>
                <p className="mt-0.5 text-sm font-medium text-[var(--text)]">
                  {selected.kind === "dhcp"
                    ? t("services.dhcp")
                    : selected.kind === "vpn"
                      ? t("services.vpn")
                      : t("services.ipPools")}
                </p>
              </div>
            </div>

            {selected.kind === "dhcp" && (
              <>
                <div>
                  <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("services.serverIp")}</p>
                  <p className="mt-1 font-mono text-sm text-[var(--text)]">
                    {String(detailItem?.["server_ip"] ?? selected.item.server_ip ?? "-")}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("services.logicalPort")}</p>
                  <p className="mt-1 break-all font-mono text-sm text-[var(--text)]">
                    {String(detailItem?.["attached_logical_port_id"] ?? selected.item.attached_logical_port_id ?? "-")}
                  </p>
                </div>
              </>
            )}

            {selected.kind === "vpn" && (
              <>
                <div>
                  <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("services.peerAddress")}</p>
                  <p className="mt-1 font-mono text-sm text-[var(--text)]">
                    {String(detailItem?.["peer_address"] ?? selected.item.peer_address ?? "-")}
                  </p>
                </div>
                <div>
                  <p className="mb-1 text-[11px] font-medium text-[var(--text-muted)]">{t("services.enabled")}</p>
                  <StatusBadge
                    status={
                      Boolean(detailItem?.["enabled"] ?? selected.item.enabled)
                        ? "ENABLED"
                        : "DISABLED"
                    }
                  />
                </div>
              </>
            )}

            {selected.kind === "pool" && (
              <div>
                <p className="mb-2 text-[11px] font-medium text-[var(--text-muted)]">{t("services.subnets")}</p>
                {poolSubnets.length === 0 && (
                  <p className="text-sm text-[var(--text-muted)]">{t("common.empty")}</p>
                )}
                {poolSubnets.length > 0 && (
                  <div className="space-y-1.5">
                    {poolSubnets.map((subnet) => (
                      <div
                        key={`${selected.item.id}-${subnet}`}
                        className="rounded-md border border-[var(--line)] bg-white px-3 py-2 font-mono text-xs text-[var(--text)]"
                      >
                        {subnet}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {!!detailItem?.["description"] && (
              <div>
                <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("common.description")}</p>
                <p className="mt-1 text-sm text-[var(--text)]">{String(detailItem["description"])}</p>
              </div>
            )}
          </div>
        )}
      </DetailPanel>
    </DashboardLayout>
  );
}
