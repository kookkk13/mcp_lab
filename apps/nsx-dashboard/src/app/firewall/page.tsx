"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import type { FirewallSection, FirewallRule, ListResponse } from "@/lib/types";
import DashboardLayout from "@/components/DashboardLayout";
import StatusBadge from "@/components/StatusBadge";
import ConfirmModal from "@/components/ConfirmModal";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorBanner from "@/components/ErrorBanner";

const fieldCls =
  "w-full rounded-md border border-[var(--line)] bg-white px-3 py-2 text-sm outline-none transition focus:border-[var(--brand)] focus:ring-1 focus:ring-[var(--brand)]/20";

/* ── Create Section Modal ────────────────────────────────────────── */
function CreateSectionModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [sectionType, setSectionType] = useState("LAYER3");
  const [stateful, setStateful] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    if (open) { setName(""); setSectionType("LAYER3"); setStateful(true); setResult(null); }
  }, [open]);

  async function handleSubmit() {
    if (!name.trim()) return;
    setSubmitting(true);
    setResult(null);
    try {
      const res = await fetch("/nsx/api/firewall/sections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ display_name: name, section_type: sectionType, stateful }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? t("msg.createFail"));
      setResult({ ok: true, msg: t("msg.createSuccess") });
      onCreated();
      setTimeout(onClose, 1000);
    } catch (e) {
      setResult({ ok: false, msg: e instanceof Error ? e.message : t("msg.createFail") });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 12 }}
            className="mx-4 w-full max-w-md rounded-xl border border-[var(--line)] bg-white shadow-xl" onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-3.5">
              <h2 className="text-sm font-semibold">{t("firewall.createSection")}</h2>
              <button type="button" onClick={onClose} className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--card-strong)]">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="space-y-3.5 px-5 py-4">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">{t("firewall.sectionName")}</label>
                <input value={name} onChange={(e) => setName(e.target.value)} className={fieldCls} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">{t("firewall.sectionType")}</label>
                  <select value={sectionType} onChange={(e) => setSectionType(e.target.value)} className={fieldCls}>
                    <option value="LAYER3">LAYER3</option>
                    <option value="LAYER2">LAYER2</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">{t("firewall.stateful")}</label>
                  <select value={stateful ? "true" : "false"} onChange={(e) => setStateful(e.target.value === "true")} className={fieldCls}>
                    <option value="true">{t("common.yes")}</option>
                    <option value="false">{t("common.no")}</option>
                  </select>
                </div>
              </div>
              {result && (
                <div className={`rounded-lg border px-3 py-2 text-sm ${result.ok ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-700"}`}>
                  {result.msg}
                </div>
              )}
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-[var(--line)] px-5 py-3">
              <button type="button" onClick={onClose} className="h-8 rounded-md border border-[var(--line)] bg-white px-3.5 text-xs font-medium transition hover:bg-[var(--card-strong)]">{t("common.cancel")}</button>
              <button type="button" onClick={handleSubmit} disabled={submitting || !name.trim()} className="h-8 rounded-md bg-[var(--brand)] px-3.5 text-xs font-medium text-white transition hover:brightness-110 disabled:opacity-40">
                {submitting ? t("common.loading") : t("common.create")}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ── Create/Edit Rule Modal ──────────────────────────────────────── */
function RuleModal({
  open,
  onClose,
  onDone,
  sectionId,
  editRule,
}: {
  open: boolean;
  onClose: () => void;
  onDone: () => void;
  sectionId: string;
  editRule?: FirewallRule | null;
}) {
  const { t } = useI18n();
  const isEdit = !!editRule;
  const [name, setName] = useState("");
  const [action, setAction] = useState("ALLOW");
  const [direction, setDirection] = useState("IN_OUT");
  const [ipProtocol, setIpProtocol] = useState("IPV4_IPV6");
  const [logged, setLogged] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    if (open && editRule) {
      setName(editRule.display_name);
      setAction(editRule.action);
      setDirection(editRule.direction);
      setIpProtocol(editRule.ip_protocol ?? "IPV4_IPV6");
      setLogged(editRule.logged);
    } else if (open) {
      setName(""); setAction("ALLOW"); setDirection("IN_OUT"); setIpProtocol("IPV4_IPV6"); setLogged(false);
    }
    setResult(null);
  }, [open, editRule]);

  async function handleSubmit() {
    if (!name.trim()) return;
    setSubmitting(true);
    setResult(null);
    try {
      const url = isEdit
        ? `/nsx/api/firewall/sections/${sectionId}/rules/${editRule!.id}`
        : `/nsx/api/firewall/sections/${sectionId}/rules`;
      const method = isEdit ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ display_name: name, action, direction, ip_protocol: ipProtocol, logged }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? (isEdit ? t("msg.updateFail") : t("msg.createFail")));
      setResult({ ok: true, msg: isEdit ? t("msg.updateSuccess") : t("msg.createSuccess") });
      onDone();
      setTimeout(onClose, 1000);
    } catch (e) {
      setResult({ ok: false, msg: e instanceof Error ? e.message : t("msg.unknown") });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 12 }}
            className="mx-4 w-full max-w-md rounded-xl border border-[var(--line)] bg-white shadow-xl" onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-3.5">
              <h2 className="text-sm font-semibold">{isEdit ? t("firewall.editRule") : t("firewall.createRule")}</h2>
              <button type="button" onClick={onClose} className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--card-strong)]">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="space-y-3.5 px-5 py-4">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">{t("firewall.ruleName")}</label>
                <input value={name} onChange={(e) => setName(e.target.value)} className={fieldCls} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">{t("firewall.action")}</label>
                  <select value={action} onChange={(e) => setAction(e.target.value)} className={fieldCls}>
                    <option value="ALLOW">ALLOW</option>
                    <option value="DROP">DROP</option>
                    <option value="REJECT">REJECT</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">{t("firewall.direction")}</label>
                  <select value={direction} onChange={(e) => setDirection(e.target.value)} className={fieldCls}>
                    <option value="IN_OUT">IN_OUT</option>
                    <option value="IN">IN</option>
                    <option value="OUT">OUT</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">{t("firewall.ipProtocol")}</label>
                  <select value={ipProtocol} onChange={(e) => setIpProtocol(e.target.value)} className={fieldCls}>
                    <option value="IPV4_IPV6">IPV4_IPV6</option>
                    <option value="IPV4">IPV4</option>
                    <option value="IPV6">IPV6</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="flex items-center gap-2 text-[11px] font-medium text-[var(--text-muted)]">
                  <input type="checkbox" checked={logged} onChange={(e) => setLogged(e.target.checked)} className="rounded" />
                  {t("firewall.logged")}
                </label>
              </div>
              {result && (
                <div className={`rounded-lg border px-3 py-2 text-sm ${result.ok ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-700"}`}>
                  {result.msg}
                </div>
              )}
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-[var(--line)] px-5 py-3">
              <button type="button" onClick={onClose} className="h-8 rounded-md border border-[var(--line)] bg-white px-3.5 text-xs font-medium transition hover:bg-[var(--card-strong)]">{t("common.cancel")}</button>
              <button type="button" onClick={handleSubmit} disabled={submitting || !name.trim()} className="h-8 rounded-md bg-[var(--brand)] px-3.5 text-xs font-medium text-white transition hover:brightness-110 disabled:opacity-40">
                {submitting ? t("common.loading") : (isEdit ? t("common.save") : t("common.create"))}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ── Main Firewall Page ──────────────────────────────────────────── */
export default function FirewallPage() {
  const { t, locale } = useI18n();
  const [sections, setSections] = useState<FirewallSection[]>([]);
  const [selectedSection, setSelectedSection] = useState<FirewallSection | null>(null);
  const [rules, setRules] = useState<FirewallRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [rulesLoading, setRulesLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");
  const [fwStatus, setFwStatus] = useState("");

  // Modals
  const [showCreateSection, setShowCreateSection] = useState(false);
  const [showRuleModal, setShowRuleModal] = useState(false);
  const [editingRule, setEditingRule] = useState<FirewallRule | null>(null);
  const [deleteRule, setDeleteRule] = useState<FirewallRule | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchSections = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [secRes, statusRes] = await Promise.all([
        fetch("/nsx/api/firewall/sections", { cache: "no-store" }),
        fetch("/nsx/api/firewall/status", { cache: "no-store" }),
      ]);
      if (secRes.ok) {
        const data = (await secRes.json()) as ListResponse<FirewallSection>;
        setSections(data.items);
      }
      if (statusRes.ok) {
        const data = await statusRes.json();
        setFwStatus(data.item?.global_status ?? data.item?.firewall_status ?? "UNKNOWN");
      }
      setLastUpdated(new Date().toLocaleString(locale === "ko" ? "ko-KR" : "en-US"));
    } catch (e) {
      setError(e instanceof Error ? e.message : t("msg.unknown"));
    } finally {
      setLoading(false);
    }
  }, [t, locale]);

  useEffect(() => { fetchSections(); }, []);

  async function fetchRules(sectionId: string) {
    setRulesLoading(true);
    try {
      const res = await fetch(`/nsx/api/firewall/sections/${encodeURIComponent(sectionId)}/rules`, { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as ListResponse<FirewallRule>;
        setRules(data.items);
      }
    } catch {
      // optional
    } finally {
      setRulesLoading(false);
    }
  }

  function selectSection(section: FirewallSection) {
    setSelectedSection(section);
    setRules([]);
    fetchRules(section.id);
  }

  async function handleDeleteRule() {
    if (!deleteRule || !selectedSection) return;
    setDeleteLoading(true);
    try {
      const res = await fetch(
        `/nsx/api/firewall/sections/${selectedSection.id}/rules/${deleteRule.id}`,
        { method: "DELETE" },
      );
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? t("msg.deleteFail"));
      } else {
        fetchRules(selectedSection.id);
        fetchSections();
      }
    } catch {
      setError(t("msg.deleteFail"));
    } finally {
      setDeleteLoading(false);
      setDeleteRule(null);
    }
  }

  return (
    <DashboardLayout
      title={t("firewall.title")}
      onRefresh={fetchSections}
      lastUpdated={lastUpdated}
      actions={
        <button
          type="button"
          onClick={() => setShowCreateSection(true)}
          className="flex h-8 items-center gap-1.5 rounded-md bg-[var(--brand)] px-3 text-xs font-medium text-white transition hover:brightness-110"
        >
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          {t("firewall.createSection")}
        </button>
      }
    >
      <ErrorBanner message={error} />

      {/* Global Status */}
      <div className="card rounded-xl px-5 py-4 flex items-center justify-between">
        <span className="text-sm font-medium">{t("firewall.globalStatus")}</span>
        <StatusBadge status={fwStatus} />
      </div>

      {loading && <LoadingSpinner />}

      {!loading && (
        <div className="grid gap-5 xl:grid-cols-[1fr_1.5fr]">
          {/* Sections list */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card-elevated rounded-xl">
            <div className="border-b border-[var(--line)] px-5 py-3">
              <h2 className="text-sm font-semibold">{t("firewall.sections")} ({sections.length})</h2>
            </div>
            <div className="max-h-[calc(100vh-350px)] overflow-y-auto">
              {sections.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => selectSection(s)}
                  className={`flex w-full items-center justify-between border-b border-[var(--line)] px-5 py-3 text-left transition last:border-b-0 ${selectedSection?.id === s.id ? "bg-[var(--brand-soft)]" : "hover:bg-[var(--card-strong)]"
                    }`}
                >
                  <div>
                    <p className="text-sm font-medium text-[var(--text)]">{s.display_name}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {s.section_type} &middot; {s.rule_count} {t("firewall.rules")}
                    </p>
                  </div>
                  <span className={`text-[11px] font-medium ${s.stateful ? "text-emerald-600" : "text-[var(--text-muted)]"}`}>
                    {s.stateful ? "Stateful" : "Stateless"}
                  </span>
                </button>
              ))}
            </div>
          </motion.div>

          {/* Rules list */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card-elevated rounded-xl">
            <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-3">
              <h2 className="text-sm font-semibold">
                {selectedSection ? `${selectedSection.display_name} - ${t("firewall.rules")}` : t("firewall.rules")}
              </h2>
              {selectedSection && (
                <button
                  type="button"
                  onClick={() => { setEditingRule(null); setShowRuleModal(true); }}
                  className="flex h-7 items-center gap-1 rounded-md bg-[var(--brand)] px-2.5 text-[11px] font-medium text-white transition hover:brightness-110"
                >
                  <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                  {t("firewall.createRule")}
                </button>
              )}
            </div>
            <div className="max-h-[calc(100vh-350px)] overflow-y-auto">
              {!selectedSection && (
                <p className="px-5 py-4 text-sm text-[var(--text-muted)]">{t("common.selectItem")}</p>
              )}
              {selectedSection && rulesLoading && <LoadingSpinner />}
              {selectedSection && !rulesLoading && rules.length === 0 && (
                <p className="px-5 py-4 text-sm text-[var(--text-muted)]">{t("common.empty")}</p>
              )}
              {selectedSection && !rulesLoading && rules.map((rule) => (
                <div
                  key={rule.id}
                  className="flex items-center justify-between border-b border-[var(--line)] px-5 py-3 last:border-b-0"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-[var(--text)] truncate">{rule.display_name}</p>
                      {rule.disabled && (
                        <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-500">DISABLED</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <StatusBadge status={rule.action} />
                      <span className="text-[11px] text-[var(--text-muted)]">{rule.direction}</span>
                      {rule.logged && <span className="text-[11px] text-[var(--text-muted)]">LOG</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 ml-2">
                    <button
                      type="button"
                      onClick={() => { setEditingRule(rule); setShowRuleModal(true); }}
                      className="rounded-md p-1.5 text-[var(--text-muted)] transition hover:bg-[var(--card-strong)] hover:text-[var(--text)]"
                      title={t("common.edit")}
                    >
                      <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteRule(rule)}
                      className="rounded-md p-1.5 text-red-400 transition hover:bg-red-50 hover:text-red-600"
                      title={t("common.delete")}
                    >
                      <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      )}

      {/* Modals */}
      <CreateSectionModal
        open={showCreateSection}
        onClose={() => setShowCreateSection(false)}
        onCreated={fetchSections}
      />

      {selectedSection && (
        <RuleModal
          open={showRuleModal}
          onClose={() => { setShowRuleModal(false); setEditingRule(null); }}
          onDone={() => { fetchRules(selectedSection.id); fetchSections(); }}
          sectionId={selectedSection.id}
          editRule={editingRule}
        />
      )}

      <ConfirmModal
        open={!!deleteRule}
        title={t("firewall.deleteRule")}
        message={t("msg.deleteConfirm")}
        onConfirm={handleDeleteRule}
        onCancel={() => setDeleteRule(null)}
        loading={deleteLoading}
        danger
      />
    </DashboardLayout>
  );
}
