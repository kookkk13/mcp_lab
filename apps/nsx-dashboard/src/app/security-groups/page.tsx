"use client";

import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import type { IPSet, ListResponse, NSGroup } from "@/lib/types";
import DashboardLayout from "@/components/DashboardLayout";
import DataTable, { type Column } from "@/components/DataTable";
import DetailPanel from "@/components/DetailPanel";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";

type Selection =
  | { kind: "group"; item: NSGroup }
  | { kind: "ip-set"; item: IPSet }
  | null;

export default function SecurityGroupsPage() {
  const { t, locale } = useI18n();
  const [groups, setGroups] = useState<NSGroup[]>([]);
  const [ipSets, setIpSets] = useState<IPSet[]>([]);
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
      const [groupRes, ipSetRes] = await Promise.all([
        fetch("/nsx/api/ns-groups", { cache: "no-store" }),
        fetch("/nsx/api/ip-sets", { cache: "no-store" }),
      ]);
      if (!groupRes.ok || !ipSetRes.ok) throw new Error(t("msg.fetchFail"));

      const groupData = (await groupRes.json()) as ListResponse<NSGroup>;
      const ipSetData = (await ipSetRes.json()) as ListResponse<IPSet>;
      setGroups(groupData.items);
      setIpSets(ipSetData.items);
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

  async function selectGroup(group: NSGroup) {
    setSelected({ kind: "group", item: group });
    setDetail(null);
    setDetailLoading(true);
    try {
      const res = await fetch(`/nsx/api/ns-groups/${encodeURIComponent(group.id)}`, { cache: "no-store" });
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

  async function selectIpSet(ipSet: IPSet) {
    setSelected({ kind: "ip-set", item: ipSet });
    setDetail(null);
    setDetailLoading(true);
    try {
      const res = await fetch(`/nsx/api/ip-sets/${encodeURIComponent(ipSet.id)}`, { cache: "no-store" });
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

  const groupColumns: Column<NSGroup>[] = [
    { key: "display_name", label: t("common.name"), sortable: true },
    { key: "member_count", label: t("security.members"), sortable: true },
    { key: "description", label: t("common.description") },
  ];

  const ipSetColumns: Column<IPSet>[] = [
    { key: "display_name", label: t("common.name"), sortable: true },
    {
      key: "ip_addresses",
      label: t("security.addresses"),
      render: (item) => {
        if (item.ip_addresses.length === 0) return "-";
        const preview = item.ip_addresses.slice(0, 2).join(", ");
        return (
          <span className="font-mono text-xs">
            {preview}
            {item.ip_addresses.length > 2 ? ` +${item.ip_addresses.length - 2}` : ""}
          </span>
        );
      },
    },
    { key: "description", label: t("common.description") },
  ];

  const groupDetail =
    selected?.kind === "group"
      ? (detail ?? (selected.item as unknown as Record<string, unknown>))
      : null;
  const ipSetDetail =
    selected?.kind === "ip-set"
      ? (detail ?? (selected.item as unknown as Record<string, unknown>))
      : null;

  const groupMembersRaw = groupDetail ? groupDetail["members"] : undefined;
  const groupMembers = Array.isArray(groupMembersRaw)
    ? (groupMembersRaw as Record<string, unknown>[])
    : [];
  const groupMemberCount =
    typeof groupDetail?.["member_count"] === "number"
      ? (groupDetail["member_count"] as number)
      : selected?.kind === "group"
        ? selected.item.member_count
        : groupMembers.length;

  const ipAddressesRaw = ipSetDetail ? ipSetDetail["ip_addresses"] : undefined;
  const ipAddresses = Array.isArray(ipAddressesRaw)
    ? ipAddressesRaw.map((ip) => String(ip))
    : selected?.kind === "ip-set"
      ? selected.item.ip_addresses
      : [];

  return (
    <DashboardLayout
      title={t("security.title")}
      onRefresh={fetchData}
      lastUpdated={lastUpdated}
    >
      <ErrorBanner message={error} />
      {loading && <LoadingSpinner />}
      {!loading && (
        <>
          <h2 className="text-sm font-semibold text-[var(--text)]">{t("security.nsGroups")}</h2>
          <DataTable
            columns={groupColumns}
            data={groups}
            selectedId={selected?.kind === "group" ? selected.item.id : undefined}
            onSelect={selectGroup}
            searchFields={["display_name"]}
          />

          <h2 className="mt-6 text-sm font-semibold text-[var(--text)]">{t("security.ipSets")}</h2>
          <DataTable
            columns={ipSetColumns}
            data={ipSets}
            selectedId={selected?.kind === "ip-set" ? selected.item.id : undefined}
            onSelect={selectIpSet}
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
                  {selected.kind === "group" ? t("security.nsGroups") : t("security.ipSets")}
                </p>
              </div>
            </div>

            {selected.kind === "group" && (
              <>
                <div>
                  <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("security.members")}</p>
                  <p className="mt-1 text-sm font-medium text-[var(--text)]">{groupMemberCount}</p>
                </div>
                {!!groupDetail?.["description"] && (
                  <div>
                    <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("common.description")}</p>
                    <p className="mt-1 text-sm text-[var(--text)]">{String(groupDetail["description"])}</p>
                  </div>
                )}
                {groupMembers.length > 0 && (
                  <div>
                    <p className="mb-2 text-[11px] font-medium text-[var(--text-muted)]">{t("security.memberList")}</p>
                    <div className="space-y-1.5">
                      {groupMembers.map((member, idx) => (
                        <div
                          key={`${selected.item.id}-member-${idx}`}
                          className="rounded-md border border-[var(--line)] bg-white px-3 py-2 text-xs text-[var(--text)]"
                        >
                          {String(
                            member["target_display_name"] ??
                            member["display_name"] ??
                            member["target_id"] ??
                            member["id"] ??
                            `${t("common.name")} ${idx + 1}`,
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {selected.kind === "ip-set" && (
              <>
                {!!ipSetDetail?.["description"] && (
                  <div>
                    <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("common.description")}</p>
                    <p className="mt-1 text-sm text-[var(--text)]">{String(ipSetDetail["description"])}</p>
                  </div>
                )}
                <div>
                  <p className="mb-2 text-[11px] font-medium text-[var(--text-muted)]">{t("security.addresses")}</p>
                  {ipAddresses.length === 0 && (
                    <p className="text-sm text-[var(--text-muted)]">{t("common.empty")}</p>
                  )}
                  {ipAddresses.length > 0 && (
                    <div className="space-y-1.5">
                      {ipAddresses.map((ip) => (
                        <div
                          key={`${selected.item.id}-${ip}`}
                          className="rounded-md border border-[var(--line)] bg-white px-3 py-2 font-mono text-xs text-[var(--text)]"
                        >
                          {ip}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </DetailPanel>
    </DashboardLayout>
  );
}
