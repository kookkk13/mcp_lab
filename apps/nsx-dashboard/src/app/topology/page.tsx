"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n";
import type {
  EdgeCluster,
  ListResponse,
  LogicalPort,
  LogicalRouter,
  LogicalSwitch,
  TransportNode,
  TransportZone,
} from "@/lib/types";
import DashboardLayout from "@/components/DashboardLayout";
import StatCard from "@/components/StatCard";
import DetailPanel from "@/components/DetailPanel";
import StatusBadge from "@/components/StatusBadge";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";

type DiagramKind = "zone" | "switch" | "router" | "edge" | "node";
type TopologyItem = TransportZone | LogicalSwitch | LogicalRouter | EdgeCluster | TransportNode;

type DiagramNode = {
  id: string;
  sourceId: string;
  kind: DiagramKind;
  label: string;
  subtitle?: string;
  x: number;
  y: number;
  item: TopologyItem;
};

type DiagramLink = {
  id: string;
  from: string;
  to: string;
};

const COLUMN_X: Record<DiagramKind, number> = {
  zone: 70,
  switch: 290,
  router: 510,
  edge: 730,
  node: 950,
};

const LIMITS: Record<DiagramKind, number> = {
  zone: 4,
  switch: 7,
  router: 6,
  edge: 4,
  node: 6,
};

const NODE_WIDTH = 168;
const NODE_HEIGHT = 56;
const TOP_PADDING = 64;
const ROW_GAP = 82;

const NODE_STYLE: Record<DiagramKind, { fill: string; stroke: string; text: string }> = {
  zone: { fill: "#ecfeff", stroke: "#0e7490", text: "#155e75" },
  switch: { fill: "#eff6ff", stroke: "#2563eb", text: "#1e3a8a" },
  router: { fill: "#f8fafc", stroke: "#334155", text: "#0f172a" },
  edge: { fill: "#fff7ed", stroke: "#ea580c", text: "#9a3412" },
  node: { fill: "#f0fdf4", stroke: "#16a34a", text: "#166534" },
};

function truncateLabel(value: string, max = 18): string {
  if (value.length <= max) return value;
  return `${value.slice(0, Math.max(0, max - 3))}...`;
}

function createNodes<T extends TopologyItem>(
  kind: DiagramKind,
  items: T[],
  subtitleFactory?: (item: T) => string | undefined,
): DiagramNode[] {
  return items.map((item, idx) => ({
    id: `${kind}-${item.id}`,
    sourceId: item.id,
    kind,
    label: item.display_name || item.id,
    subtitle: subtitleFactory?.(item),
    x: COLUMN_X[kind],
    y: TOP_PADDING + idx * ROW_GAP,
    item,
  }));
}

export default function TopologyPage() {
  const { t, locale } = useI18n();
  const [zones, setZones] = useState<TransportZone[]>([]);
  const [switches, setSwitches] = useState<LogicalSwitch[]>([]);
  const [routers, setRouters] = useState<LogicalRouter[]>([]);
  const [edges, setEdges] = useState<EdgeCluster[]>([]);
  const [transportNodes, setTransportNodes] = useState<TransportNode[]>([]);
  const [ports, setPorts] = useState<LogicalPort[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");
  const [selectedRef, setSelectedRef] = useState<{ kind: DiagramKind; sourceId: string } | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const fetchList = async <T,>(path: string, optional = false): Promise<T[]> => {
        try {
          const res = await fetch(path, { cache: "no-store" });
          if (!res.ok) {
            if (optional) return [];
            throw new Error(t("msg.fetchFail"));
          }
          const data = (await res.json()) as ListResponse<T>;
          return Array.isArray(data.items) ? data.items : [];
        } catch (e) {
          if (optional) return [];
          throw e;
        }
      };

      const [zoneItems, switchItems, routerItems, edgeItems, nodeItems, portItems] = await Promise.all([
        fetchList<TransportZone>("/nsx/api/transport-zones"),
        fetchList<LogicalSwitch>("/nsx/api/logical-switches"),
        fetchList<LogicalRouter>("/nsx/api/logical-routers"),
        fetchList<EdgeCluster>("/nsx/api/edge-clusters"),
        fetchList<TransportNode>("/nsx/api/transport-nodes"),
        fetchList<LogicalPort>("/nsx/api/logical-ports", true),
      ]);

      setZones(zoneItems);
      setSwitches(switchItems);
      setRouters(routerItems);
      setEdges(edgeItems);
      setTransportNodes(nodeItems);
      setPorts(portItems);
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

  const diagram = useMemo(() => {
    const zoneItems = zones.slice(0, LIMITS.zone);
    const switchItems = switches.slice(0, LIMITS.switch);
    const routerItems = routers.slice(0, LIMITS.router);
    const edgeItems = edges.slice(0, LIMITS.edge);
    const nodeItems = transportNodes.slice(0, LIMITS.node);

    const zoneNodes = createNodes("zone", zoneItems, (item) => item.transport_type || undefined);
    const switchNodes = createNodes("switch", switchItems, (item) => item.admin_state || undefined);
    const routerNodes = createNodes("router", routerItems, (item) => item.router_type || undefined);
    const edgeNodes = createNodes("edge", edgeItems, (item) => `${item.member_count} ${t("edge.members")}`);
    const nodeNodes = createNodes("node", nodeItems, (item) => item.resource_type || undefined);

    const allNodes = [...zoneNodes, ...switchNodes, ...routerNodes, ...edgeNodes, ...nodeNodes];

    const zoneById = new Map(zoneNodes.map((node) => [node.sourceId, node]));
    const switchById = new Map(switchNodes.map((node) => [node.sourceId, node]));
    const routerById = new Map(routerNodes.map((node) => [node.sourceId, node]));
    const edgeById = new Map(edgeNodes.map((node) => [node.sourceId, node]));

    const links: DiagramLink[] = [];
    const seen = new Set<string>();

    function addLink(from?: DiagramNode, to?: DiagramNode) {
      if (!from || !to || from.id === to.id) return;
      const key = `${from.id}->${to.id}`;
      if (seen.has(key)) return;
      seen.add(key);
      links.push({ id: `link-${links.length}`, from: from.id, to: to.id });
    }

    switchItems.forEach((item) => {
      const swNode = switchById.get(item.id);
      if (!swNode) return;
      const zoneNode = item.transport_zone_id
        ? zoneById.get(item.transport_zone_id)
        : zoneNodes[0];
      addLink(zoneNode, swNode);
    });

    ports.forEach((port) => {
      const swNode = switchById.get(port.logical_switch_id ?? "");
      if (!swNode) return;

      let routerNode = port.attachment_id ? routerById.get(port.attachment_id) : undefined;
      if (!routerNode && (port.attachment_type ?? "").toUpperCase().includes("ROUTER")) {
        routerNode = routerNodes[0];
      }
      addLink(swNode, routerNode);
    });

    const hasSwitchRouterLink = links.some((link) => link.from.startsWith("switch-") && link.to.startsWith("router-"));
    if (!hasSwitchRouterLink && switchNodes.length > 0 && routerNodes.length > 0) {
      for (let idx = 0; idx < Math.min(switchNodes.length, routerNodes.length, 4); idx += 1) {
        addLink(switchNodes[idx], routerNodes[idx % routerNodes.length]);
      }
    }

    if (routerNodes.length > 0 && edgeNodes.length > 0) {
      routerNodes.forEach((routerNode, idx) => {
        addLink(routerNode, edgeNodes[idx % edgeNodes.length]);
      });
    }

    if (edgeNodes.length > 0 && nodeNodes.length > 0) {
      edgeItems.forEach((edge, idx) => {
        const edgeNode = edgeById.get(edge.id);
        if (!edgeNode) return;
        const fanOut = Math.max(1, Math.min(edge.member_count || 1, 2));
        for (let offset = 0; offset < fanOut; offset += 1) {
          addLink(edgeNode, nodeNodes[(idx + offset) % nodeNodes.length]);
        }
      });
    }

    const maxRows = Math.max(
      zoneNodes.length,
      switchNodes.length,
      routerNodes.length,
      edgeNodes.length,
      nodeNodes.length,
      1,
    );
    const height = Math.max(360, TOP_PADDING + maxRows * ROW_GAP + 24);

    return { nodes: allNodes, links, height };
  }, [edges, ports, routers, switches, t, transportNodes, zones]);

  const selectedNode = useMemo(() => {
    if (!selectedRef) return null;
    return (
      diagram.nodes.find(
        (node) => node.kind === selectedRef.kind && node.sourceId === selectedRef.sourceId,
      ) ?? null
    );
  }, [diagram.nodes, selectedRef]);

  function renderDetailContent(node: DiagramNode) {
    switch (node.kind) {
      case "zone": {
        const item = node.item as TransportZone;
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-[var(--card-strong)] px-3 py-2">
                <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("common.id")}</p>
                <p className="mt-0.5 break-all text-sm font-medium text-[var(--text)]">{item.id}</p>
              </div>
              <div className="rounded-lg bg-[var(--card-strong)] px-3 py-2">
                <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("transport.type")}</p>
                <p className="mt-0.5 text-sm font-medium text-[var(--text)]">{item.transport_type || "-"}</p>
              </div>
            </div>
            {!!item.host_switch_name && (
              <div>
                <p className="text-[11px] font-medium text-[var(--text-muted)]">Host Switch</p>
                <p className="mt-1 text-sm text-[var(--text)]">{item.host_switch_name}</p>
              </div>
            )}
            {!!item.description && (
              <div>
                <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("common.description")}</p>
                <p className="mt-1 text-sm text-[var(--text)]">{item.description}</p>
              </div>
            )}
          </div>
        );
      }
      case "switch": {
        const item = node.item as LogicalSwitch;
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-[var(--card-strong)] px-3 py-2">
                <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("common.id")}</p>
                <p className="mt-0.5 break-all text-sm font-medium text-[var(--text)]">{item.id}</p>
              </div>
              <div className="rounded-lg bg-[var(--card-strong)] px-3 py-2">
                <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("switches.vlan")}</p>
                <p className="mt-0.5 text-sm font-medium text-[var(--text)]">{item.vlan || "-"}</p>
              </div>
            </div>
            <div>
              <p className="mb-1 text-[11px] font-medium text-[var(--text-muted)]">{t("switches.adminState")}</p>
              <StatusBadge status={item.admin_state || "UNKNOWN"} />
            </div>
            <div>
              <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("switches.transportZone")}</p>
              <p className="mt-1 break-all text-sm text-[var(--text)]">{item.transport_zone_id || "-"}</p>
            </div>
            {!!item.description && (
              <div>
                <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("common.description")}</p>
                <p className="mt-1 text-sm text-[var(--text)]">{item.description}</p>
              </div>
            )}
          </div>
        );
      }
      case "router": {
        const item = node.item as LogicalRouter;
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-[var(--card-strong)] px-3 py-2">
                <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("common.id")}</p>
                <p className="mt-0.5 break-all text-sm font-medium text-[var(--text)]">{item.id}</p>
              </div>
              <div className="rounded-lg bg-[var(--card-strong)] px-3 py-2">
                <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("routers.type")}</p>
                <p className="mt-0.5 text-sm font-medium text-[var(--text)]">{item.router_type || "-"}</p>
              </div>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("routers.haMode")}</p>
              <p className="mt-1 text-sm text-[var(--text)]">{item.high_availability_mode || "-"}</p>
            </div>
            {!!item.description && (
              <div>
                <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("common.description")}</p>
                <p className="mt-1 text-sm text-[var(--text)]">{item.description}</p>
              </div>
            )}
          </div>
        );
      }
      case "edge": {
        const item = node.item as EdgeCluster;
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-[var(--card-strong)] px-3 py-2">
                <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("common.id")}</p>
                <p className="mt-0.5 break-all text-sm font-medium text-[var(--text)]">{item.id}</p>
              </div>
              <div className="rounded-lg bg-[var(--card-strong)] px-3 py-2">
                <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("edge.members")}</p>
                <p className="mt-0.5 text-sm font-medium text-[var(--text)]">{item.member_count}</p>
              </div>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("edge.deploymentType")}</p>
              <p className="mt-1 text-sm text-[var(--text)]">{item.deployment_type || "-"}</p>
            </div>
            {!!item.description && (
              <div>
                <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("common.description")}</p>
                <p className="mt-1 text-sm text-[var(--text)]">{item.description}</p>
              </div>
            )}
          </div>
        );
      }
      default: {
        const item = node.item as TransportNode;
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-[var(--card-strong)] px-3 py-2">
                <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("common.id")}</p>
                <p className="mt-0.5 break-all text-sm font-medium text-[var(--text)]">{item.id}</p>
              </div>
              <div className="rounded-lg bg-[var(--card-strong)] px-3 py-2">
                <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("transport.type")}</p>
                <p className="mt-0.5 text-sm font-medium text-[var(--text)]">{item.resource_type || "-"}</p>
              </div>
            </div>
            {!!item.description && (
              <div>
                <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("common.description")}</p>
                <p className="mt-1 text-sm text-[var(--text)]">{item.description}</p>
              </div>
            )}
          </div>
        );
      }
    }
  }

  return (
    <DashboardLayout
      title={t("topology.title")}
      onRefresh={fetchData}
      lastUpdated={lastUpdated}
    >
      <ErrorBanner message={error} />
      {loading && <LoadingSpinner />}
      {!loading && (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <StatCard label={t("topology.zones")} value={zones.length} color="var(--brand)" />
            <StatCard label={t("topology.switches")} value={switches.length} color="var(--brand-alt)" />
            <StatCard label={t("topology.routers")} value={routers.length} />
            <StatCard label={t("topology.edges")} value={edges.length} color="var(--warning)" />
            <StatCard label={t("topology.nodes")} value={transportNodes.length} />
            <StatCard label={t("topology.links")} value={diagram.links.length} color="var(--success)" />
          </section>

          <div className="card-elevated overflow-hidden rounded-xl">
            <div className="border-b border-[var(--line)] px-5 py-3">
              <p className="text-xs text-[var(--text-muted)]">{t("topology.hint")}</p>
            </div>
            <div className="overflow-x-auto bg-[var(--card-strong)]">
              <svg width={1130} height={diagram.height} className="min-w-[1130px]">
                <defs>
                  <marker
                    id="topology-arrow"
                    markerWidth="8"
                    markerHeight="8"
                    refX="7"
                    refY="4"
                    orient="auto"
                  >
                    <path d="M0,0 L8,4 L0,8 Z" fill="#94a3b8" />
                  </marker>
                </defs>

                {[("zone" as const), ("switch" as const), ("router" as const), ("edge" as const), ("node" as const)].map((kind) => (
                  <text
                    key={`column-${kind}`}
                    x={COLUMN_X[kind] + NODE_WIDTH / 2}
                    y={28}
                    textAnchor="middle"
                    className="fill-slate-500 text-[11px] font-semibold"
                  >
                    {kind === "zone"
                      ? t("topology.zones")
                      : kind === "switch"
                        ? t("topology.switches")
                        : kind === "router"
                          ? t("topology.routers")
                          : kind === "edge"
                            ? t("topology.edges")
                            : t("topology.nodes")}
                  </text>
                ))}

                {diagram.links.map((link) => {
                  const from = diagram.nodes.find((node) => node.id === link.from);
                  const to = diagram.nodes.find((node) => node.id === link.to);
                  if (!from || !to) return null;
                  const x1 = from.x + NODE_WIDTH;
                  const y1 = from.y + NODE_HEIGHT / 2;
                  const x2 = to.x;
                  const y2 = to.y + NODE_HEIGHT / 2;
                  const curve = Math.max(30, (x2 - x1) / 2);
                  return (
                    <path
                      key={link.id}
                      d={`M ${x1} ${y1} C ${x1 + curve} ${y1}, ${x2 - curve} ${y2}, ${x2} ${y2}`}
                      fill="none"
                      stroke="#94a3b8"
                      strokeWidth={1.2}
                      markerEnd="url(#topology-arrow)"
                      opacity={0.75}
                    />
                  );
                })}

                {diagram.nodes.map((node) => {
                  const style = NODE_STYLE[node.kind];
                  const isSelected =
                    selectedNode?.kind === node.kind && selectedNode?.sourceId === node.sourceId;
                  return (
                    <g
                      key={node.id}
                      transform={`translate(${node.x}, ${node.y})`}
                      onClick={() => setSelectedRef({ kind: node.kind, sourceId: node.sourceId })}
                      className="cursor-pointer"
                    >
                      <rect
                        width={NODE_WIDTH}
                        height={NODE_HEIGHT}
                        rx={10}
                        fill={isSelected ? "#ccfbf1" : style.fill}
                        stroke={isSelected ? "#00838f" : style.stroke}
                        strokeWidth={isSelected ? 2 : 1.3}
                      />
                      <text
                        x={12}
                        y={24}
                        className="text-[12px] font-semibold"
                        fill={style.text}
                      >
                        {truncateLabel(node.label, 20)}
                      </text>
                      {node.subtitle && (
                        <text x={12} y={42} className="text-[10px]" fill="#64748b">
                          {truncateLabel(node.subtitle, 24)}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {!selectedNode && (
            <p className="text-xs text-[var(--text-muted)]">{t("topology.selectNode")}</p>
          )}
        </>
      )}

      <DetailPanel
        open={!!selectedNode}
        onClose={() => setSelectedRef(null)}
        title={selectedNode?.label ?? t("common.detail")}
      >
        {selectedNode && renderDetailContent(selectedNode)}
      </DetailPanel>
    </DashboardLayout>
  );
}
