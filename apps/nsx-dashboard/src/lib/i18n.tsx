"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

export type Locale = "ko" | "en";

const translations = {
  ko: {
    // Sidebar
    "sidebar.title": "NSX Console",
    "sidebar.nsx": "NSX Manager",

    // Header
    "header.updated": "업데이트",
    "header.refresh": "새로고침",
    "header.langSwitch": "언어",

    // Overview
    "overview.title": "NSX Overview",
    "overview.transportZones": "Transport Zones",
    "overview.transportNodes": "Transport Nodes",
    "overview.edgeClusters": "Edge Clusters",
    "overview.logicalSwitches": "Logical Switches",
    "overview.logicalRouters": "Logical Routers",
    "overview.logicalPorts": "Logical Ports",
    "overview.firewallSections": "Firewall Sections",
    "overview.nsGroups": "NS Groups",
    "overview.ipSets": "IP Sets",
    "overview.ipPools": "IP Pools",
    "overview.dhcpServers": "DHCP Servers",
    "overview.ipsecSessions": "IPSec Sessions",
    "overview.firewallStatus": "Firewall 상태",

    // Transport
    "transport.title": "Transport Infrastructure",
    "transport.zones": "Transport Zones",
    "transport.nodes": "Transport Nodes",
    "transport.interfaces": "인터페이스",
    "transport.status": "상태",
    "transport.type": "유형",

    // Edge
    "edge.title": "Edge Clusters",
    "edge.members": "멤버",
    "edge.memberStatus": "멤버 상태",
    "edge.deploymentType": "배포 유형",

    // Switches
    "switches.title": "Logical Switches",
    "switches.adminState": "관리 상태",
    "switches.vlan": "VLAN",
    "switches.transportZone": "Transport Zone",

    // Routers
    "routers.title": "Logical Routers",
    "routers.type": "라우터 유형",
    "routers.haMode": "HA 모드",
    "routers.routingTable": "라우팅 테이블",
    "routers.network": "네트워크",
    "routers.nextHop": "Next Hop",
    "routers.routeType": "경로 유형",

    // Firewall
    "firewall.title": "Firewall Management",
    "firewall.sections": "섹션",
    "firewall.rules": "규칙",
    "firewall.globalStatus": "전체 방화벽 상태",
    "firewall.createSection": "섹션 생성",
    "firewall.createRule": "규칙 생성",
    "firewall.editRule": "규칙 수정",
    "firewall.deleteRule": "규칙 삭제",
    "firewall.sectionName": "섹션 이름",
    "firewall.sectionType": "섹션 유형",
    "firewall.stateful": "Stateful",
    "firewall.ruleName": "규칙 이름",
    "firewall.action": "액션",
    "firewall.direction": "방향",
    "firewall.ipProtocol": "IP 프로토콜",
    "firewall.sources": "출발지",
    "firewall.destinations": "목적지",
    "firewall.logged": "로깅",
    "firewall.ruleCount": "규칙 수",

    // Security
    "security.title": "Security Groups & IP Sets",
    "security.nsGroups": "NS Groups",
    "security.ipSets": "IP Sets",
    "security.members": "멤버",
    "security.addresses": "IP 주소",
    "security.memberList": "멤버 목록",

    // Network Services
    "services.title": "Network Services",
    "services.dhcp": "DHCP Servers",
    "services.vpn": "IPSec VPN Sessions",
    "services.ipPools": "IP Pools",
    "services.serverIp": "서버 IP",
    "services.peerAddress": "Peer 주소",
    "services.enabled": "활성화",
    "services.subnets": "서브넷",
    "services.logicalPort": "연결 Logical Port",

    // Topology
    "topology.title": "Network Topology",
    "topology.loading": "토폴로지를 불러오는 중...",
    "topology.zones": "Transport Zones",
    "topology.switches": "Logical Switches",
    "topology.routers": "Logical Routers",
    "topology.edges": "Edge Clusters",
    "topology.nodes": "Transport Nodes",
    "topology.links": "Links",
    "topology.hint": "가독성을 위해 카테고리별 일부 노드만 표시됩니다.",
    "topology.selectNode": "다이어그램 노드를 선택하면 상세 정보를 확인할 수 있습니다.",

    // Common
    "common.name": "이름",
    "common.id": "ID",
    "common.description": "설명",
    "common.status": "상태",
    "common.actions": "작업",
    "common.loading": "로딩 중...",
    "common.empty": "데이터가 없습니다.",
    "common.error": "오류가 발생했습니다.",
    "common.search": "검색...",
    "common.create": "생성",
    "common.edit": "수정",
    "common.delete": "삭제",
    "common.cancel": "취소",
    "common.confirm": "확인",
    "common.save": "저장",
    "common.close": "닫기",
    "common.yes": "예",
    "common.no": "아니오",
    "common.detail": "상세 정보",
    "common.selectItem": "목록에서 항목을 선택하세요.",
    "common.total": "전체",
    "common.back": "뒤로",

    // Messages
    "msg.fetchFail": "데이터 조회 실패",
    "msg.createSuccess": "생성되었습니다.",
    "msg.createFail": "생성 실패",
    "msg.updateSuccess": "수정되었습니다.",
    "msg.updateFail": "수정 실패",
    "msg.deleteSuccess": "삭제되었습니다.",
    "msg.deleteFail": "삭제 실패",
    "msg.deleteConfirm": "정말로 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.",
    "msg.unknown": "알 수 없는 오류",
  },
  en: {
    // Sidebar
    "sidebar.title": "NSX Console",
    "sidebar.nsx": "NSX Manager",

    // Header
    "header.updated": "Updated",
    "header.refresh": "Refresh",
    "header.langSwitch": "Language",

    // Overview
    "overview.title": "NSX Overview",
    "overview.transportZones": "Transport Zones",
    "overview.transportNodes": "Transport Nodes",
    "overview.edgeClusters": "Edge Clusters",
    "overview.logicalSwitches": "Logical Switches",
    "overview.logicalRouters": "Logical Routers",
    "overview.logicalPorts": "Logical Ports",
    "overview.firewallSections": "Firewall Sections",
    "overview.nsGroups": "NS Groups",
    "overview.ipSets": "IP Sets",
    "overview.ipPools": "IP Pools",
    "overview.dhcpServers": "DHCP Servers",
    "overview.ipsecSessions": "IPSec Sessions",
    "overview.firewallStatus": "Firewall Status",

    // Transport
    "transport.title": "Transport Infrastructure",
    "transport.zones": "Transport Zones",
    "transport.nodes": "Transport Nodes",
    "transport.interfaces": "Interfaces",
    "transport.status": "Status",
    "transport.type": "Type",

    // Edge
    "edge.title": "Edge Clusters",
    "edge.members": "Members",
    "edge.memberStatus": "Member Status",
    "edge.deploymentType": "Deployment Type",

    // Switches
    "switches.title": "Logical Switches",
    "switches.adminState": "Admin State",
    "switches.vlan": "VLAN",
    "switches.transportZone": "Transport Zone",

    // Routers
    "routers.title": "Logical Routers",
    "routers.type": "Router Type",
    "routers.haMode": "HA Mode",
    "routers.routingTable": "Routing Table",
    "routers.network": "Network",
    "routers.nextHop": "Next Hop",
    "routers.routeType": "Route Type",

    // Firewall
    "firewall.title": "Firewall Management",
    "firewall.sections": "Sections",
    "firewall.rules": "Rules",
    "firewall.globalStatus": "Global Firewall Status",
    "firewall.createSection": "Create Section",
    "firewall.createRule": "Create Rule",
    "firewall.editRule": "Edit Rule",
    "firewall.deleteRule": "Delete Rule",
    "firewall.sectionName": "Section Name",
    "firewall.sectionType": "Section Type",
    "firewall.stateful": "Stateful",
    "firewall.ruleName": "Rule Name",
    "firewall.action": "Action",
    "firewall.direction": "Direction",
    "firewall.ipProtocol": "IP Protocol",
    "firewall.sources": "Sources",
    "firewall.destinations": "Destinations",
    "firewall.logged": "Logged",
    "firewall.ruleCount": "Rule Count",

    // Security
    "security.title": "Security Groups & IP Sets",
    "security.nsGroups": "NS Groups",
    "security.ipSets": "IP Sets",
    "security.members": "Members",
    "security.addresses": "IP Addresses",
    "security.memberList": "Member List",

    // Network Services
    "services.title": "Network Services",
    "services.dhcp": "DHCP Servers",
    "services.vpn": "IPSec VPN Sessions",
    "services.ipPools": "IP Pools",
    "services.serverIp": "Server IP",
    "services.peerAddress": "Peer Address",
    "services.enabled": "Enabled",
    "services.subnets": "Subnets",
    "services.logicalPort": "Attached Logical Port",

    // Topology
    "topology.title": "Network Topology",
    "topology.loading": "Loading topology...",
    "topology.zones": "Transport Zones",
    "topology.switches": "Logical Switches",
    "topology.routers": "Logical Routers",
    "topology.edges": "Edge Clusters",
    "topology.nodes": "Transport Nodes",
    "topology.links": "Links",
    "topology.hint": "Only a subset of nodes per category is rendered for readability.",
    "topology.selectNode": "Select a diagram node to view detailed information.",

    // Common
    "common.name": "Name",
    "common.id": "ID",
    "common.description": "Description",
    "common.status": "Status",
    "common.actions": "Actions",
    "common.loading": "Loading...",
    "common.empty": "No data available.",
    "common.error": "An error occurred.",
    "common.search": "Search...",
    "common.create": "Create",
    "common.edit": "Edit",
    "common.delete": "Delete",
    "common.cancel": "Cancel",
    "common.confirm": "Confirm",
    "common.save": "Save",
    "common.close": "Close",
    "common.yes": "Yes",
    "common.no": "No",
    "common.detail": "Details",
    "common.selectItem": "Select an item from the list.",
    "common.total": "Total",
    "common.back": "Back",

    // Messages
    "msg.fetchFail": "Failed to fetch data",
    "msg.createSuccess": "Created successfully.",
    "msg.createFail": "Failed to create",
    "msg.updateSuccess": "Updated successfully.",
    "msg.updateFail": "Failed to update",
    "msg.deleteSuccess": "Deleted successfully.",
    "msg.deleteFail": "Failed to delete",
    "msg.deleteConfirm": "Are you sure you want to delete this? This action cannot be undone.",
    "msg.unknown": "Unknown error",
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
