"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useState } from "react";

import type {
  CreateVmRequest,
  User,
  VmDetail,
  VmDetailResponse,
  VmItem,
  VmListResponse,
} from "@/lib/types";
import { useI18n, type Locale } from "@/lib/i18n";

const sidebarMenuKeys = [
  { key: "sidebar.vmExplorer" as const, icon: "grid", active: true },
  { key: "sidebar.compute" as const, icon: "cpu", active: false },
  { key: "sidebar.storage" as const, icon: "db", active: false },
  { key: "sidebar.network" as const, icon: "net", active: false },
];

const VMS_PER_PAGE = 10;

function LanguageSwitcher() {
  const { locale, setLocale } = useI18n();
  const options: { value: Locale; label: string }[] = [
    { value: "ko", label: "한국어" },
    { value: "en", label: "English" },
  ];
  return (
    <div className="grid w-full grid-cols-2 gap-0.5 rounded-lg border border-gray-700 bg-gray-800/50 p-0.5">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => setLocale(opt.value)}
          className={`text-center rounded-md px-3 py-1 text-[11px] font-medium transition ${locale === opt.value
            ? "bg-[var(--brand)] text-white shadow-sm"
            : "text-[var(--sidebar-muted)] hover:text-white"
            }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

const guestOsOptions = [
  { value: "WINDOWS_9_64", label: "Windows 10/11 (64-bit)" },
  { value: "WINDOWS_SERVER_2022", label: "Windows Server 2022" },
  { value: "WINDOWS_SERVER_2019", label: "Windows Server 2019" },
  { value: "RHEL_8_64", label: "RHEL 8 (64-bit)" },
  { value: "RHEL_9_64", label: "RHEL 9 (64-bit)" },
  { value: "UBUNTU_64", label: "Ubuntu (64-bit)" },
  { value: "OTHER_LINUX_64", label: "Other Linux (64-bit)" },
];

const fadeUp = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3 },
};

function powerBadge(state: string) {
  const s = state.toLowerCase();
  if (s.includes("on")) {
    return {
      bg: "bg-emerald-50 border-emerald-200",
      dot: "bg-emerald-500",
      text: "text-emerald-700",
    };
  }
  if (s.includes("off")) {
    return {
      bg: "bg-red-50 border-red-200",
      dot: "bg-red-400",
      text: "text-red-600",
    };
  }
  return {
    bg: "bg-amber-50 border-amber-200",
    dot: "bg-amber-500",
    text: "text-amber-700",
  };
}

function isVmListResponse(data: unknown): data is VmListResponse {
  return (
    typeof data === "object" &&
    data !== null &&
    "items" in data &&
    Array.isArray((data as VmListResponse).items)
  );
}

function isVmDetailResponse(data: unknown): data is VmDetailResponse {
  return (
    typeof data === "object" &&
    data !== null &&
    "item" in data &&
    typeof (data as VmDetailResponse).item === "object"
  );
}

function SidebarIcon({ type }: { type: string }) {
  const cls = "h-4 w-4";
  switch (type) {
    case "grid":
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
        </svg>
      );
    case "cpu":
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 3v2m6-2v2M9 19v2m6-2v2M3 9h2m-2 6h2m14-6h2m-2 6h2M7 7h10v10H7V7z" />
        </svg>
      );
    case "db":
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
        </svg>
      );
    case "net":
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5a17.92 17.92 0 01-8.716-2.247m0 0A8.966 8.966 0 013 12c0-1.04.177-2.04.502-2.97" />
        </svg>
      );

    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/*  Create VM Modal                                                    */
/* ------------------------------------------------------------------ */
const defaultForm: CreateVmRequest = {
  name: "",
  guest_os: "WINDOWS_9_64",
  cpu_count: 2,
  memory_gb: 4,
  disk_size_gb: 40,
  owner_id: 0,
};

function CreateVmModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const { t } = useI18n();
  const [form, setForm] = useState<CreateVmRequest>({ ...defaultForm });
  const [users, setUsers] = useState<User[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    setForm({ ...defaultForm });
    setResult(null);
    fetch("/api/users")
      .then((r) => r.json())
      .then((d: { users: User[] }) => setUsers(d.users ?? []))
      .catch(() => setUsers([]));
  }, [open]);

  const set = useCallback(
    <K extends keyof CreateVmRequest>(key: K, value: CreateVmRequest[K]) =>
      setForm((prev) => ({ ...prev, [key]: value })),
    [],
  );

  async function handleSubmit() {
    if (!form.name.trim() || !form.owner_id) return;
    setSubmitting(true);
    setResult(null);
    try {
      const res = await fetch("/api/vms/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { success?: boolean; error?: string; vcenter_message?: string };
      if (!res.ok) throw new Error(data.error ?? t("msg.createFail"));
      setResult({ ok: true, msg: t("msg.createSuccess") });
      onCreated();
      setTimeout(() => onClose(), 1200);
    } catch (e) {
      setResult({ ok: false, msg: e instanceof Error ? e.message : t("msg.createFail") });
    } finally {
      setSubmitting(false);
    }
  }

  const fieldCls =
    "w-full rounded-md border border-[var(--line)] bg-white px-3 py-2 text-sm outline-none transition focus:border-[var(--brand)] focus:ring-1 focus:ring-[var(--brand)]/20";

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.2 }}
            className="mx-4 w-full max-w-md rounded-xl border border-[var(--line)] bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-3.5">
              <h2 className="text-sm font-semibold text-[var(--text)]">{t("create.title")}</h2>
              <button
                type="button"
                onClick={onClose}
                className="rounded-md p-1 text-[var(--text-muted)] transition hover:bg-[var(--card-strong)]"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Body */}
            <div className="space-y-3.5 px-5 py-4">
              {/* Owner */}
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">{t("create.owner")}</label>
                <select
                  value={form.owner_id}
                  onChange={(e) => set("owner_id", Number(e.target.value))}
                  className={fieldCls}
                >
                  <option value={0}>{t("create.selectOwner")}</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* VM Name */}
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">{t("create.vmName")}</label>
                <input
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  placeholder={t("create.vmNamePlaceholder")}
                  className={fieldCls}
                />
              </div>

              {/* Guest OS */}
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">{t("create.guestOs")}</label>
                <select
                  value={form.guest_os}
                  onChange={(e) => set("guest_os", e.target.value)}
                  className={fieldCls}
                >
                  {guestOsOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* CPU / Memory / Disk */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">{t("create.cpu")}</label>
                  <select
                    value={form.cpu_count}
                    onChange={(e) => set("cpu_count", Number(e.target.value))}
                    className={fieldCls}
                  >
                    {[1, 2, 4, 8, 16].map((v) => (
                      <option key={v} value={v}>{v} vCPU</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">{t("create.memory")}</label>
                  <select
                    value={form.memory_gb}
                    onChange={(e) => set("memory_gb", Number(e.target.value))}
                    className={fieldCls}
                  >
                    {[2, 4, 8, 16, 32].map((v) => (
                      <option key={v} value={v}>{v} GB</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">{t("create.disk")}</label>
                  <select
                    value={form.disk_size_gb}
                    onChange={(e) => set("disk_size_gb", Number(e.target.value))}
                    className={fieldCls}
                  >
                    {[40, 60, 80, 100, 200].map((v) => (
                      <option key={v} value={v}>{v} GB</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Result Message */}
              {result && (
                <div
                  className={`rounded-lg border px-3 py-2 text-sm ${result.ok
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-red-200 bg-red-50 text-red-700"
                    }`}
                >
                  {result.msg}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 border-t border-[var(--line)] px-5 py-3">
              <button
                type="button"
                onClick={onClose}
                className="h-8 rounded-md border border-[var(--line)] bg-white px-3.5 text-xs font-medium text-[var(--text)] transition hover:bg-[var(--card-strong)]"
              >
                {t("create.cancel")}
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting || !form.name.trim() || !form.owner_id}
                className="h-8 rounded-md bg-[var(--brand)] px-3.5 text-xs font-medium text-white transition hover:brightness-110 disabled:opacity-40"
              >
                {submitting ? t("create.creating") : t("create.submit")}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ */
/*  Main Page                                                          */
/* ------------------------------------------------------------------ */
export default function Home() {
  const { t, locale } = useI18n();
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");
  const [vms, setVms] = useState<VmItem[]>([]);
  const [selectedVmId, setSelectedVmId] = useState("");
  const [selectedVm, setSelectedVm] = useState<VmDetail | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [powerLoading, setPowerLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [editingResources, setEditingResources] = useState(false);
  const [editCpu, setEditCpu] = useState(0);
  const [editMemory, setEditMemory] = useState(0);
  const [resourceLoading, setResourceLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  async function handlePower(vmId: string, action: "on" | "off") {
    setPowerLoading(true);
    try {
      const res = await fetch(`/api/vms/${encodeURIComponent(vmId)}/power`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? t("msg.powerFail"));
      } else {
        await fetchVms();
        fetchVmDetail(vmId);
      }
    } catch {
      setError(t("msg.powerFail"));
    } finally {
      setPowerLoading(false);
    }
  }

  async function handleDelete(vmId: string) {
    if (!confirm(t("msg.deleteConfirm"))) return;
    setDeleteLoading(true);
    try {
      const res = await fetch(`/api/vms/${encodeURIComponent(vmId)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? t("msg.deleteFail"));
      } else {
        setSelectedVmId("");
        setSelectedVm(null);
        await fetchVms();
      }
    } catch {
      setError(t("msg.deleteFail"));
    } finally {
      setDeleteLoading(false);
    }
  }

  function startEditResources() {
    const cpu = Number(selectedVm?.cpu_count ?? selectedVmFallback?.cpu_count ?? 2);
    const mem = selectedVmFallback?.memory_gib ?? 4;
    setEditCpu(cpu);
    setEditMemory(Math.round(mem));
    setEditingResources(true);
  }

  async function handleModifyResources(vmId: string) {
    setResourceLoading(true);
    try {
      const res = await fetch(`/api/vms/${encodeURIComponent(vmId)}/resources`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cpu_count: editCpu, memory_gb: editMemory }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? t("msg.resourceFail"));
      } else {
        setEditingResources(false);
        await fetchVms();
        fetchVmDetail(vmId);
      }
    } catch {
      setError(t("msg.resourceFail"));
    } finally {
      setResourceLoading(false);
    }
  }

  async function fetchVms() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/vms", { cache: "no-store" });
      const data = (await res.json()) as unknown;
      if (!res.ok) {
        throw new Error(
          typeof data === "object" &&
            data !== null &&
            "error" in data &&
            typeof (data as { error: string }).error === "string"
            ? (data as { error: string }).error
            : t("msg.listFail"),
        );
      }
      if (!isVmListResponse(data)) {
        throw new Error(t("msg.listFormat"));
      }
      setVms(data.items);
      setLastUpdated(new Date().toLocaleString(locale === "ko" ? "ko-KR" : "en-US"));
      if (!data.items.some((item) => item.id === selectedVmId)) {
        setSelectedVmId("");
        setSelectedVm(null);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t("msg.unknown"));
      setVms([]);
      setSelectedVm(null);
    } finally {
      setLoading(false);
    }
  }

  async function fetchVmDetail(vmId: string) {
    setDetailLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/vms/${encodeURIComponent(vmId)}`, {
        cache: "no-store",
      });
      const data = (await res.json()) as unknown;
      if (!res.ok) {
        throw new Error(
          typeof data === "object" &&
            data !== null &&
            "error" in data &&
            typeof (data as { error: string }).error === "string"
            ? (data as { error: string }).error
            : t("msg.detailFail"),
        );
      }
      if (!isVmDetailResponse(data)) {
        throw new Error(t("msg.detailFormat"));
      }
      setSelectedVm(data.item);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("msg.unknown"));
      setSelectedVm(null);
    } finally {
      setDetailLoading(false);
    }
  }

  useEffect(() => {
    fetchVms();
  }, []);

  const filteredVms = useMemo(() => {
    const text = search.trim().toLowerCase();
    if (!text) {
      return vms;
    }
    return vms.filter(
      (vm) =>
        vm.name.toLowerCase().includes(text) ||
        vm.id.toLowerCase().includes(text) ||
        vm.power_state.toLowerCase().includes(text),
    );
  }, [vms, search]);

  const totalPages = Math.max(1, Math.ceil(filteredVms.length / VMS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const pageStartIndex = (safeCurrentPage - 1) * VMS_PER_PAGE;
  const paginatedVms = useMemo(
    () => filteredVms.slice(pageStartIndex, pageStartIndex + VMS_PER_PAGE),
    [filteredVms, pageStartIndex],
  );
  const visibleRangeStart = filteredVms.length === 0 ? 0 : pageStartIndex + 1;
  const visibleRangeEnd = Math.min(pageStartIndex + VMS_PER_PAGE, filteredVms.length);
  const pageNumbers = useMemo(() => {
    const windowSize = 5;
    const halfWindow = Math.floor(windowSize / 2);
    let start = Math.max(1, safeCurrentPage - halfWindow);
    const end = Math.min(totalPages, start + windowSize - 1);
    start = Math.max(1, end - windowSize + 1);
    return Array.from({ length: end - start + 1 }, (_, idx) => start + idx);
  }, [safeCurrentPage, totalPages]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  useEffect(() => {
    setCurrentPage((prev) => Math.min(prev, totalPages));
  }, [totalPages]);

  const poweredOn = useMemo(
    () => vms.filter((vm) => vm.power_state.toLowerCase().includes("on")).length,
    [vms],
  );

  const poweredOff = vms.length - poweredOn;

  const selectedVmFallback = vms.find((vm) => vm.id === selectedVmId);

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="sticky top-0 z-30 hidden h-screen w-56 shrink-0 flex-col border-r border-gray-800 bg-[var(--sidebar-bg)] md:flex">
        <div className="flex items-center gap-2.5 border-b border-gray-800 px-5 py-4">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-[var(--brand)] text-xs font-bold text-white">
            VS
          </div>
          <span className="text-sm font-semibold text-white tracking-wide">{t("sidebar.title")}</span>
        </div>
        <nav className="flex-1 px-3 pt-4 space-y-0.5">
          {sidebarMenuKeys.map((menu) => {
            const className = `flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition ${menu.active
              ? "bg-[var(--sidebar-active)] text-white"
              : "text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover)] hover:text-[var(--sidebar-text)]"
              }`;

            return (
              <button
                key={menu.key}
                type="button"
                className={className}
              >
                <SidebarIcon type={menu.icon} />
                {t(menu.key)}
              </button>
            );
          })}
        </nav>
        <div className="border-t border-gray-800 px-4 py-3 space-y-2">
          <a
            href="/nsx"
            className="flex w-full items-center gap-2.5 rounded-lg border border-gray-700 px-3 py-2 text-[12px] font-medium text-[var(--sidebar-muted)] transition hover:border-[var(--brand)] hover:text-white"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12.75 6.75L18.75 12m0 0l-6 5.25M18.75 12H5.25" />
            </svg>
            NSX Console
          </a>
          <LanguageSwitcher />
          <p className="text-[11px] text-[var(--sidebar-muted)]">{t("sidebar.vcenter")}</p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[var(--line)] bg-white/80 px-6 py-3 backdrop-blur-sm">
          <div>
            <h1 className="text-lg font-semibold text-[var(--text)]">{t("header.title")}</h1>
            {!!lastUpdated && (
              <p className="text-[11px] text-[var(--text-muted)]">
                {t("header.updated")} {lastUpdated}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">

            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="flex h-8 items-center gap-1.5 rounded-md bg-[var(--brand)] px-3 text-xs font-medium text-white transition hover:brightness-110"
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              {t("header.createVm")}
            </button>
            <button
              type="button"
              onClick={() => fetchVms()}
              className="flex h-8 items-center gap-1.5 rounded-md border border-[var(--line)] bg-white px-3 text-xs font-medium text-[var(--text)] transition hover:bg-[var(--card-strong)]"
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              {t("header.refresh")}
            </button>
          </div>
        </header>

        <div className="p-5 space-y-5">
          {/* Error */}
          {!!error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
              <svg className="h-4 w-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              {error}
            </div>
          )}

          {/* Stat Cards */}
          <section className="grid gap-4 sm:grid-cols-3">
            <motion.div {...fadeUp} className="card rounded-xl px-5 py-4">
              <p className="text-xs font-medium text-[var(--text-muted)]">{t("stats.totalVms")}</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[var(--text)]">{vms.length}</p>
            </motion.div>
            <motion.div {...fadeUp} className="card rounded-xl px-5 py-4">
              <p className="text-xs font-medium text-[var(--text-muted)]">{t("stats.powerOn")}</p>
              <div className="mt-1 flex items-baseline gap-2">
                <p className="font-mono text-2xl font-bold text-emerald-600">{poweredOn}</p>
                {vms.length > 0 && (
                  <span className="text-xs text-[var(--text-muted)]">
                    / {poweredOff} {t("stats.off")}
                  </span>
                )}
              </div>
            </motion.div>
            <motion.div {...fadeUp} className="card rounded-xl px-5 py-4">
              <p className="text-xs font-medium text-[var(--text-muted)]">{t("stats.filtered")}</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[var(--text)]">{filteredVms.length}</p>
            </motion.div>
          </section>

          {/* Main Grid */}
          <section className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
            {/* VM List */}
            <motion.div {...fadeUp} className="card-elevated rounded-xl">
              <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-3">
                <h2 className="text-sm font-semibold text-[var(--text)]">{t("vmList.title")}</h2>
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t("vmList.search")}
                  className="h-7 w-48 rounded-md border border-[var(--line)] bg-[var(--card-strong)] px-2.5 text-xs outline-none transition focus:border-[var(--brand)]"
                />
              </div>
              <div className="max-h-[calc(100vh-320px)] overflow-y-auto">
                {loading && (
                  <p className="px-5 py-4 text-sm text-[var(--text-muted)]">
                    {t("vmList.loading")}
                  </p>
                )}
                {!loading && filteredVms.length === 0 && (
                  <p className="px-5 py-4 text-sm text-[var(--text-muted)]">
                    {t("vmList.empty")}
                  </p>
                )}
                {paginatedVms.map((vm, index) => {
                  const badge = powerBadge(vm.power_state);
                  return (
                    <motion.button
                      key={vm.id}
                      type="button"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.2, delay: index * 0.015 }}
                      onClick={() => {
                        setSelectedVmId(vm.id);
                        fetchVmDetail(vm.id);
                      }}
                      className={`flex w-full items-center justify-between border-b border-[var(--line)] px-5 py-3 text-left transition last:border-b-0 ${selectedVmId === vm.id
                        ? "bg-[var(--brand-soft)]"
                        : "hover:bg-[var(--card-strong)]"
                        }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[var(--text)]">
                          {vm.name}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                          {vm.cpu_count ?? "-"} vCPU &middot;{" "}
                          {vm.memory_gib?.toFixed(0) ?? "-"} GB
                        </p>
                      </div>
                      <span
                        className={`ml-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.bg} ${badge.text}`}
                      >
                        <span className={`inline-block h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                        {vm.power_state}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
              {!loading && filteredVms.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] px-5 py-2.5">
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {t("vmList.showing")} {visibleRangeStart}-{visibleRangeEnd} / {filteredVms.length}
                  </p>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                      disabled={safeCurrentPage <= 1}
                      className="h-7 rounded-md border border-[var(--line)] bg-white px-2.5 text-[11px] font-medium text-[var(--text)] transition hover:bg-[var(--card-strong)] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {t("vmList.prev")}
                    </button>
                    {pageNumbers.map((pageNumber) => (
                      <button
                        key={pageNumber}
                        type="button"
                        onClick={() => setCurrentPage(pageNumber)}
                        className={`h-7 min-w-7 rounded-md border px-2 text-[11px] font-medium transition ${pageNumber === safeCurrentPage
                          ? "border-[var(--brand)] bg-[var(--brand)] text-white"
                          : "border-[var(--line)] bg-white text-[var(--text)] hover:bg-[var(--card-strong)]"
                          }`}
                      >
                        {pageNumber}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                      disabled={safeCurrentPage >= totalPages}
                      className="h-7 rounded-md border border-[var(--line)] bg-white px-2.5 text-[11px] font-medium text-[var(--text)] transition hover:bg-[var(--card-strong)] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {t("vmList.next")}
                    </button>
                  </div>
                </div>
              )}
            </motion.div>

            {/* VM Detail */}
            <motion.div {...fadeUp} className="card-elevated rounded-xl">
              <div className="border-b border-[var(--line)] px-5 py-3">
                <h2 className="text-sm font-semibold text-[var(--text)]">{t("detail.title")}</h2>
              </div>
              <div className="p-5">
                {!selectedVmId && (
                  <p className="text-sm text-[var(--text-muted)]">
                    {t("detail.selectVm")}
                  </p>
                )}
                {selectedVmId && detailLoading && (
                  <p className="text-sm text-[var(--text-muted)]">
                    {t("detail.loading")}
                  </p>
                )}
                {selectedVmId && !detailLoading && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-semibold text-[var(--text)]">
                        {selectedVm?.name ?? selectedVmFallback?.name ?? selectedVmId}
                      </h3>
                      {(selectedVm?.power_state ?? selectedVmFallback?.power_state) && (
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${powerBadge(selectedVm?.power_state ?? selectedVmFallback?.power_state ?? "").bg
                            } ${powerBadge(selectedVm?.power_state ?? selectedVmFallback?.power_state ?? "").text}`}
                        >
                          <span className={`inline-block h-1.5 w-1.5 rounded-full ${powerBadge(selectedVm?.power_state ?? selectedVmFallback?.power_state ?? "").dot}`} />
                          {selectedVm?.power_state ?? selectedVmFallback?.power_state}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { label: t("detail.id"), value: selectedVm?.id ?? selectedVmId },
                        { label: t("detail.cpu"), value: selectedVm?.cpu_count ?? selectedVmFallback?.cpu_count ?? "-" },
                        { label: t("detail.memory"), value: selectedVm?.memory ? `${Math.round(parseInt(selectedVm.memory) / 1024)} GB` : "-" },
                        { label: t("detail.guestOs"), value: selectedVm?.guest_os ?? "-" },
                        { label: t("detail.hwVersion"), value: selectedVm?.hardware_version ?? "-" },
                      ].map((field) => (
                        <div key={field.label} className="rounded-lg bg-[var(--card-strong)] px-3 py-2">
                          <p className="text-[11px] font-medium text-[var(--text-muted)]">{field.label}</p>
                          <p className="mt-0.5 truncate text-sm font-medium text-[var(--text)]">
                            {String(field.value)}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div>
                      <p className="mb-2 text-[11px] font-medium text-[var(--text-muted)]">
                        {t("detail.networks")}
                      </p>
                      {(selectedVm?.networks ?? []).length === 0 ? (
                        <p className="text-sm text-[var(--text-muted)]">-</p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {selectedVm?.networks.map((network) => (
                            <span
                              key={network}
                              className="rounded-md border border-[var(--line)] bg-[var(--card-strong)] px-2 py-0.5 text-[11px] font-medium text-[var(--text)]"
                            >
                              {network}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Resource Edit — only for owned VMs */}
                    {selectedVmFallback?.owner_id && editingResources && (
                      <div className="border-t border-[var(--line)] pt-4 space-y-3">
                        <p className="text-[11px] font-medium text-[var(--text-muted)]">{t("resources.editTitle")}</p>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">{t("resources.cpu")}</label>
                            <select
                              value={editCpu}
                              onChange={(e) => setEditCpu(Number(e.target.value))}
                              className="w-full rounded-md border border-[var(--line)] bg-white px-2.5 py-1.5 text-sm outline-none focus:border-[var(--brand)]"
                            >
                              {[1, 2, 4, 8, 16].map((v) => (
                                <option key={v} value={v}>{v} vCPU</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">{t("resources.memory")}</label>
                            <select
                              value={editMemory}
                              onChange={(e) => setEditMemory(Number(e.target.value))}
                              className="w-full rounded-md border border-[var(--line)] bg-white px-2.5 py-1.5 text-sm outline-none focus:border-[var(--brand)]"
                            >
                              {[2, 4, 8, 16, 32, 64].map((v) => (
                                <option key={v} value={v}>{v} GB</option>
                              ))}
                            </select>
                          </div>
                        </div>
                        <div className="flex gap-2 justify-end">
                          <button
                            type="button"
                            onClick={() => setEditingResources(false)}
                            className="h-7 rounded-md border border-[var(--line)] bg-white px-3 text-[11px] font-medium text-[var(--text)] transition hover:bg-[var(--card-strong)]"
                          >
                            {t("resources.cancel")}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleModifyResources(selectedVmId)}
                            disabled={resourceLoading}
                            className="h-7 rounded-md bg-[var(--brand)] px-3 text-[11px] font-medium text-white transition hover:brightness-110 disabled:opacity-40"
                          >
                            {resourceLoading ? t("resources.applying") : t("resources.apply")}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Actions — only for owned VMs */}
                    {selectedVmFallback?.owner_id && (
                      <div className="flex items-center gap-2 border-t border-[var(--line)] pt-4">
                        <p className="text-[11px] font-medium text-[var(--text-muted)] mr-auto">{t("actions.title")}</p>
                        <button
                          type="button"
                          onClick={startEditResources}
                          disabled={editingResources}
                          className="flex h-7 items-center gap-1.5 rounded-md border border-[var(--line)] bg-white px-3 text-[11px] font-medium text-[var(--text)] transition hover:bg-[var(--card-strong)] disabled:opacity-40"
                        >
                          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          {t("actions.edit")}
                        </button>
                        {(selectedVm?.power_state ?? selectedVmFallback?.power_state ?? "").toLowerCase().includes("off") ? (
                          <button
                            type="button"
                            onClick={() => handlePower(selectedVmId, "on")}
                            disabled={powerLoading}
                            className="flex h-7 items-center gap-1.5 rounded-md bg-emerald-600 px-3 text-[11px] font-medium text-white transition hover:bg-emerald-700 disabled:opacity-40"
                          >
                            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5.636 5.636a9 9 0 1012.728 0M12 3v9" />
                            </svg>
                            {powerLoading ? t("actions.processing") : t("actions.powerOn")}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handlePower(selectedVmId, "off")}
                            disabled={powerLoading}
                            className="flex h-7 items-center gap-1.5 rounded-md bg-red-500 px-3 text-[11px] font-medium text-white transition hover:bg-red-600 disabled:opacity-40"
                          >
                            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5.636 5.636a9 9 0 1012.728 0M12 3v9" />
                            </svg>
                            {powerLoading ? t("actions.processing") : t("actions.powerOff")}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(selectedVmId)}
                          disabled={deleteLoading || powerLoading}
                          className="flex h-7 items-center gap-1.5 rounded-md border border-red-300 bg-white px-3 text-[11px] font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-40"
                        >
                          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                          {deleteLoading ? t("actions.deleting") : t("actions.delete")}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </section>
        </div>
      </main>

      {/* Create VM Modal */}
      <CreateVmModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreated={() => fetchVms()}
      />
    </div>
  );
}
