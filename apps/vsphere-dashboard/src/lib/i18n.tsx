"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

export type Locale = "ko" | "en";

const translations = {
  ko: {
    // Sidebar
    "sidebar.vmExplorer": "VM 탐색기",
    "sidebar.compute": "컴퓨트",
    "sidebar.storage": "스토리지",
    "sidebar.network": "네트워크",
    "sidebar.nsx": "NSX",
    "sidebar.title": "vSphere Console",
    "sidebar.vcenter": "vCenter",

    // Header
    "header.title": "VM Explorer",
    "header.updated": "업데이트",
    "header.createVm": "VM 생성",
    "header.nsxConsole": "NSX 콘솔",
    "header.refresh": "새로고침",

    // Stats
    "stats.totalVms": "전체 VM",
    "stats.powerOn": "전원 켜짐",
    "stats.off": "꺼짐",
    "stats.filtered": "필터됨",

    // VM List
    "vmList.title": "VM 목록",
    "vmList.search": "검색...",
    "vmList.loading": "로딩 중...",
    "vmList.empty": "표시할 VM이 없습니다.",
    "vmList.showing": "표시",
    "vmList.prev": "이전",
    "vmList.next": "다음",

    // VM Detail
    "detail.title": "상세 정보",
    "detail.selectVm": "목록에서 VM을 선택하세요.",
    "detail.loading": "상세 정보 로딩 중...",
    "detail.id": "ID",
    "detail.cpu": "CPU",
    "detail.memory": "메모리",
    "detail.guestOs": "게스트 OS",
    "detail.hwVersion": "하드웨어 버전",
    "detail.networks": "네트워크",

    // Resource Edit
    "resources.editTitle": "리소스 편집",
    "resources.cpu": "CPU",
    "resources.memory": "메모리",
    "resources.cancel": "취소",
    "resources.apply": "적용",
    "resources.applying": "적용 중...",

    // Actions
    "actions.title": "작업",
    "actions.edit": "편집",
    "actions.powerOn": "전원 켜기",
    "actions.powerOff": "전원 끄기",
    "actions.processing": "처리 중...",
    "actions.delete": "삭제",
    "actions.deleting": "삭제 중...",

    // Create VM Modal
    "create.title": "VM 생성",
    "create.owner": "소유자",
    "create.selectOwner": "-- 소유자 선택 --",
    "create.vmName": "VM 이름",
    "create.vmNamePlaceholder": "예) DEV-WEB-01",
    "create.guestOs": "게스트 OS",
    "create.cpu": "CPU",
    "create.memory": "메모리",
    "create.disk": "디스크",
    "create.cancel": "취소",
    "create.creating": "생성 중...",
    "create.submit": "생성",

    // Messages
    "msg.powerFail": "전원 작업 실패",
    "msg.deleteFail": "VM 삭제 실패",
    "msg.deleteConfirm": "정말로 이 VM을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.",
    "msg.resourceFail": "리소스 변경 실패",
    "msg.listFail": "VM 목록 조회 실패",
    "msg.listFormat": "VM 목록 응답 형식이 올바르지 않습니다.",
    "msg.detailFail": "VM 상세 조회 실패",
    "msg.detailFormat": "VM 상세 응답 형식이 올바르지 않습니다.",
    "msg.unknown": "알 수 없는 오류",
    "msg.createFail": "VM 생성 실패",
    "msg.createSuccess": "VM이 생성되었습니다.",
  },
  en: {
    // Sidebar
    "sidebar.vmExplorer": "VM Explorer",
    "sidebar.compute": "Compute",
    "sidebar.storage": "Storage",
    "sidebar.network": "Network",
    "sidebar.nsx": "NSX",
    "sidebar.title": "vSphere Console",
    "sidebar.vcenter": "vCenter",

    // Header
    "header.title": "VM Explorer",
    "header.updated": "Updated",
    "header.createVm": "Create VM",
    "header.nsxConsole": "NSX Console",
    "header.refresh": "Refresh",

    // Stats
    "stats.totalVms": "Total VMs",
    "stats.powerOn": "Power On",
    "stats.off": "off",
    "stats.filtered": "Filtered",

    // VM List
    "vmList.title": "VM List",
    "vmList.search": "Search...",
    "vmList.loading": "Loading...",
    "vmList.empty": "No VMs to display.",
    "vmList.showing": "Showing",
    "vmList.prev": "Prev",
    "vmList.next": "Next",

    // VM Detail
    "detail.title": "Details",
    "detail.selectVm": "Select a VM from the list.",
    "detail.loading": "Loading details...",
    "detail.id": "ID",
    "detail.cpu": "CPU",
    "detail.memory": "Memory",
    "detail.guestOs": "Guest OS",
    "detail.hwVersion": "HW Version",
    "detail.networks": "Networks",

    // Resource Edit
    "resources.editTitle": "Edit Resources",
    "resources.cpu": "CPU",
    "resources.memory": "Memory",
    "resources.cancel": "Cancel",
    "resources.apply": "Apply",
    "resources.applying": "Applying...",

    // Actions
    "actions.title": "Actions",
    "actions.edit": "Edit",
    "actions.powerOn": "Power On",
    "actions.powerOff": "Power Off",
    "actions.processing": "Processing...",
    "actions.delete": "Delete",
    "actions.deleting": "Deleting...",

    // Create VM Modal
    "create.title": "Create VM",
    "create.owner": "Owner",
    "create.selectOwner": "-- Select owner --",
    "create.vmName": "VM Name",
    "create.vmNamePlaceholder": "e.g. DEV-WEB-01",
    "create.guestOs": "Guest OS",
    "create.cpu": "CPU",
    "create.memory": "Memory",
    "create.disk": "Disk",
    "create.cancel": "Cancel",
    "create.creating": "Creating...",
    "create.submit": "Create",

    // Messages
    "msg.powerFail": "Power operation failed",
    "msg.deleteFail": "Failed to delete VM",
    "msg.deleteConfirm": "Are you sure you want to delete this VM? This action cannot be undone.",
    "msg.resourceFail": "Failed to modify resources",
    "msg.listFail": "Failed to fetch VM list",
    "msg.listFormat": "Invalid VM list response format.",
    "msg.detailFail": "Failed to fetch VM details",
    "msg.detailFormat": "Invalid VM detail response format.",
    "msg.unknown": "Unknown error",
    "msg.createFail": "Failed to create VM",
    "msg.createSuccess": "VM has been created.",
  },
} as const;

export type TranslationKey = keyof (typeof translations)["ko"];

type I18nContextType = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKey) => string;
};

const I18nContext = createContext<I18nContextType | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>("ko");

  const t = useCallback(
    (key: TranslationKey): string => {
      return translations[locale][key] ?? key;
    },
    [locale],
  );

  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
