/* ── Transport ─────────────────────────────────── */
export type TransportZone = {
  id: string;
  display_name: string;
  transport_type: string;
  host_switch_name?: string;
  description?: string;
};

export type TransportNode = {
  id: string;
  display_name: string;
  resource_type?: string;
  description?: string;
};

export type TransportNodeStatus = {
  status: string;
  node_id?: string;
  control_connection_status?: string;
};

export type TransportNodeInterface = {
  interface_id: string;
  display_name?: string;
  admin_status?: string;
  link_status?: string;
  ip_addresses?: string[];
};

/* ── Edge Clusters ────────────────────────────── */
export type EdgeCluster = {
  id: string;
  display_name: string;
  member_count: number;
  deployment_type?: string;
  description?: string;
};

export type EdgeClusterStatus = {
  status: string;
  member_status?: { transport_node_id: string; status: string }[];
};

/* ── Logical Switches ─────────────────────────── */
export type LogicalSwitch = {
  id: string;
  display_name: string;
  admin_state: string;
  vlan?: string | number;
  transport_zone_id?: string;
  description?: string;
};

/* ── Logical Routers ──────────────────────────── */
export type LogicalRouter = {
  id: string;
  display_name: string;
  router_type: string;
  high_availability_mode?: string;
  description?: string;
};

export type RoutingTableEntry = {
  network: string;
  next_hop: string;
  route_type?: string;
  admin_distance?: number;
};

/* ── Logical Ports ────────────────────────────── */
export type LogicalPort = {
  id: string;
  display_name?: string;
  admin_state: string;
  attachment_type?: string;
  attachment_id?: string;
  logical_switch_id?: string;
};

/* ── Firewall ─────────────────────────────────── */
export type FirewallStatus = {
  global_status: string;
  sections?: { id: string; status: string }[];
};

export type FirewallSection = {
  id: string;
  display_name: string;
  section_type: string;
  rule_count: number;
  stateful: boolean;
  description?: string;
};

export type FirewallRule = {
  id: string;
  display_name: string;
  action: string;
  direction: string;
  ip_protocol?: string;
  disabled: boolean;
  logged: boolean;
  sources?: string[];
  destinations?: string[];
  description?: string;
};

/* ── Security Groups / IP Sets ────────────────── */
export type NSGroup = {
  id: string;
  display_name: string;
  member_count: number;
  description?: string;
};

export type IPSet = {
  id: string;
  display_name: string;
  ip_addresses: string[];
  description?: string;
};

/* ── Network Services ─────────────────────────── */
export type DHCPServer = {
  id: string;
  display_name: string;
  server_ip?: string;
  attached_logical_port_id?: string;
  description?: string;
};

export type IPSecSession = {
  id: string;
  display_name: string;
  peer_address?: string;
  enabled: boolean;
  description?: string;
};

export type IPPool = {
  id: string;
  display_name: string;
  subnets?: string[];
  description?: string;
};

/* ── Overview ─────────────────────────────────── */
export type OverviewData = {
  transport_zones: number;
  transport_nodes: number;
  edge_clusters: number;
  logical_switches: number;
  logical_routers: number;
  logical_ports: number;
  firewall_sections: number;
  ns_groups: number;
  ip_sets: number;
  ip_pools: number;
  dhcp_servers: number;
  ipsec_sessions: number;
  firewall_status: string;
};

/* ── API Response Wrappers ────────────────────── */
export type ListResponse<T> = {
  total: number;
  items: T[];
};

export type DetailResponse<T> = {
  item: T;
};
