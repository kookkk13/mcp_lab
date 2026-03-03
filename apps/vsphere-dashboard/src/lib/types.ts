export type VmItem = {
  name: string;
  id: string;
  power_state: string;
  cpu_count: number | null;
  memory_mib: number | null;
  memory_gib: number | null;
  owner_id: number | null;
  created_at?: string | null;
  created_at_display?: string;
};

export type VmListResponse = {
  source: string;
  total: number;
  power_summary: Record<string, number>;
  items: VmItem[];
};

export type VmDetail = {
  name?: string;
  id?: string;
  power_state?: string;
  cpu_count?: string;
  memory?: string;
  guest_os?: string;
  hardware_version?: string;
  networks: string[];
};

export type VmDetailResponse = {
  source: string;
  item: VmDetail;
};

export type User = {
  id: number;
  name: string;
  status: string | null;
};

export type CreateVmRequest = {
  name: string;
  guest_os: string;
  cpu_count: number;
  memory_gb: number;
  disk_size_gb: number;
  owner_id: number;
};
