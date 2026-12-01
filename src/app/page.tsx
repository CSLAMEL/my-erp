"use client";

import { useEffect, useRef, useState } from "react";
import Bookkeeping from "@/components/Bookkeeping";
import ClientInfo from "@/components/ClientInfo";
import ClientsOverview from "@/components/ClientsOverview";
import Closing from "@/components/Closing";
import Collect from "@/components/Collect";
import Dashboard from "@/components/Dashboard";
import Journal from "@/components/Journal";
import Partners from "@/components/Partners";
import type { PageId, PageProps } from "@/components/props";
import Settings from "@/components/Settings";
import TrialBalance from "@/components/TrialBalance";
import { thisMonth } from "@/lib/format";
import { useErp } from "@/lib/store";
import { emptyClientData } from "@/lib/types";

const CLIENT_MENUS: { id: PageId; label: string; render: (p: PageProps) => React.ReactNode }[] = [
  { id: "dashboard", label: "대시보드", render: (p) => <Dashboard {...p} /> },
  { id: "collect", label: "자료 수집", render: (p) => <Collect {...p} /> },
  { id: "bookkeeping", label: "자동기장", render: (p) => <Bookkeeping {...p} /> },
  { id: "journal", label: "일반전표", render: (p) => <Journal {...p} /> },
  { id: "partners", label: "거래처원장", render: (p) => <Partners {...p} /> },
  { id: "trial", label: "합계잔액시산표", render: (p) => <TrialBalance {...p} /> },
  { id: "closing", label: "월결산 관리", render: (p) => <Closing {...p} /> },
  { id: "client", label: "업체 정보", render: (p) => <ClientInfo {...p} /> },
];

const LAST_KEY = "myerp.last.v2";

export default function Home() {
  const erp = useErp();
  const [page, setPage] = useState<PageId>("clients");
  const [clientId, setClientId] = useState<string>("");
  const [period, setPeriod] = useState(thisMonth());
  const [menuOpen, setMenuOpen] = useState(false);
  const restored = useRef(false);

  // 마지막으로 보던 업체·화면을 기억한다 (편의 기능이라 실패해도 무시)
  useEffect(() => {
    if (!erp.ready) return;
    try {
      const last = JSON.parse(localStorage.getItem(LAST_KEY) ?? "{}");
      if (last.clientId && erp.clients.some((c) => c.id === last.clientId)) {
        setClientId(last.clientId);
        if (last.page) setPage(last.page);
      }
      if (last.period) setPeriod(last.period);
    } catch {}
    restored.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [erp.ready]);
  useEffect(() => {
    if (!restored.current) return;
    try {
      localStorage.setItem(LAST_KEY, JSON.stringify({ clientId, page, period }));
    } catch {}
  }, [clientId, page, period]);

  const client = erp.clients.find((c) => c.id === clientId);
  const go = (p: PageId) => {
    setPage(p);
    setMenuOpen(false);
    window.scrollTo(0, 0);
  };
  const openClient = (id: string) => {
    setClientId(id);
    go("dashboard");
  };
  const effectivePage = !client && page !== "settings" ? "clients" : page;

  if (!erp.ready) return null;

  const props: PageProps | null = client ? { erp, client, data: erp.data[client.id] ?? emptyClientData(), period, go } : null;
  const navBtn = (id: PageId, label: string, disabled = false) => (
    <button
      key={id}
      disabled={disabled}
      onClick={() => go(id)}
      className={`block w-full rounded-lg px-3 py-2 text-left text-sm disabled:opacity-35 ${effectivePage === id ? "bg-brand-700 text-white" : "text-brand-200 hover:bg-brand-800"}`}
    >
      {label}
    </button>
  );

  return (
    <div className="min-h-screen md:pl-56">
      <aside className={`fixed inset-y-0 left-0 z-30 w-56 overflow-y-auto bg-brand-900 px-4 py-6 text-white transition-transform md:translate-x-0 ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="px-2">
          <div className="text-xl font-bold tracking-widest">MY ERP</div>
          <div className="mt-0.5 text-[11px] tracking-wider text-brand-600">세무대리 기장 · PILOT</div>
        </div>
        <nav className="mt-8 space-y-1">
          {navBtn("clients", "수임업체 현황")}
          <div className="px-3 pb-1 pt-5 text-[11px] text-brand-600">{client ? client.name : "업체를 선택하세요"}</div>
          {CLIENT_MENUS.map((m) => navBtn(m.id, m.label, !client))}
          <div className="pt-5" />
          {navBtn("settings", "환경 설정")}
        </nav>
      </aside>
      {menuOpen && <div className="fixed inset-0 z-20 bg-black/30 md:hidden" onClick={() => setMenuOpen(false)} />}

      <header className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b border-[#dce5df] bg-[#f4f6f5]/95 px-4 py-3 backdrop-blur md:px-8">
        <button className="rounded-lg border border-[#d6e0da] bg-white px-2.5 py-1.5 text-sm md:hidden" onClick={() => setMenuOpen(true)} aria-label="메뉴">☰</button>
        <select
          className="min-w-0 max-w-[55vw] rounded-lg border border-[#d6e0da] bg-white px-3 py-1.5 text-sm"
          value={client?.id ?? ""}
          onChange={(e) => (e.target.value ? openClient(e.target.value) : go("clients"))}
        >
          <option value="">업체 선택 ({erp.clients.length})</option>
          {erp.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <input type="month" className="rounded-lg border border-[#d6e0da] bg-white px-3 py-1.5 text-sm" value={period} onChange={(e) => e.target.value && setPeriod(e.target.value)} />
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 md:px-8">
        {effectivePage === "settings" ? (
          <Settings erp={erp} />
        ) : effectivePage === "clients" || !props ? (
          <ClientsOverview erp={erp} period={period} open={openClient} />
        ) : (
          CLIENT_MENUS.find((m) => m.id === effectivePage)?.render(props)
        )}
      </main>
    </div>
  );
}
