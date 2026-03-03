export const STATUS_COLORS: Record<string, { bg: string; dot: string; text: string }> = {
  UP: { bg: "bg-emerald-50 border-emerald-200", dot: "bg-emerald-500", text: "text-emerald-700" },
  SUCCESS: { bg: "bg-emerald-50 border-emerald-200", dot: "bg-emerald-500", text: "text-emerald-700" },
  ACTIVE: { bg: "bg-emerald-50 border-emerald-200", dot: "bg-emerald-500", text: "text-emerald-700" },
  ENABLED: { bg: "bg-emerald-50 border-emerald-200", dot: "bg-emerald-500", text: "text-emerald-700" },
  ALLOW: { bg: "bg-emerald-50 border-emerald-200", dot: "bg-emerald-500", text: "text-emerald-700" },
  DOWN: { bg: "bg-red-50 border-red-200", dot: "bg-red-400", text: "text-red-600" },
  ERROR: { bg: "bg-red-50 border-red-200", dot: "bg-red-400", text: "text-red-600" },
  DROP: { bg: "bg-red-50 border-red-200", dot: "bg-red-400", text: "text-red-600" },
  REJECT: { bg: "bg-red-50 border-red-200", dot: "bg-red-400", text: "text-red-600" },
  DISABLED: { bg: "bg-gray-50 border-gray-200", dot: "bg-gray-400", text: "text-gray-600" },
  DEGRADED: { bg: "bg-amber-50 border-amber-200", dot: "bg-amber-500", text: "text-amber-700" },
  UNKNOWN: { bg: "bg-gray-50 border-gray-200", dot: "bg-gray-400", text: "text-gray-600" },
};

export function getStatusColor(status: string) {
  const upper = status?.toUpperCase() ?? "UNKNOWN";
  return STATUS_COLORS[upper] ?? STATUS_COLORS.UNKNOWN;
}

export type SidebarItem = {
  key: string;
  labelKo: string;
  labelEn: string;
  href: string;
  icon: string;
};

export const SIDEBAR_ITEMS: SidebarItem[] = [
  { key: "overview", labelKo: "Overview", labelEn: "Overview", href: "/nsx", icon: "grid" },
  { key: "transport", labelKo: "Transport", labelEn: "Transport", href: "/nsx/transport", icon: "transport" },
  { key: "edge-clusters", labelKo: "Edge Clusters", labelEn: "Edge Clusters", href: "/nsx/edge-clusters", icon: "edge" },
  { key: "logical-switches", labelKo: "Logical Switches", labelEn: "Logical Switches", href: "/nsx/logical-switches", icon: "switch" },
  { key: "logical-routers", labelKo: "Logical Routers", labelEn: "Logical Routers", href: "/nsx/logical-routers", icon: "router" },
  { key: "firewall", labelKo: "Firewall", labelEn: "Firewall", href: "/nsx/firewall", icon: "firewall" },
  { key: "security-groups", labelKo: "Security Groups", labelEn: "Security Groups", href: "/nsx/security-groups", icon: "shield" },
  { key: "network-services", labelKo: "Network Services", labelEn: "Network Services", href: "/nsx/network-services", icon: "services" },
  { key: "topology", labelKo: "Topology", labelEn: "Topology", href: "/nsx/topology", icon: "topology" },
];
