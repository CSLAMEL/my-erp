"use client";

import { useEffect, useRef, useState } from "react";
import Dashboard from "@/components/Dashboard";
import TransactionList from "@/components/TransactionList";
import Upload from "@/components/Upload";
import { classify, normalizeDescription, type LearnedRules } from "@/lib/classify";
import { sampleTransactions } from "@/lib/sample";
import { loadLearned, loadOwnNames, loadTransactions, saveLearned, saveOwnNames, saveTransactions } from "@/lib/storage";
import type { Transaction } from "@/lib/types";

type Tab = "dashboard" | "transactions" | "upload";

export default function Home() {
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [learned, setLearned] = useState<LearnedRules>({});
  const [ownNames, setOwnNames] = useState<string[]>([]);
  const [tab, setTab] = useState<Tab>("dashboard");
  const [onlyUnclassified, setOnlyUnclassified] = useState(false);
  const [ready, setReady] = useState(false);
  const txsRef = useRef<Transaction[]>([]);

  useEffect(() => {
    const stored = loadTransactions();
    txsRef.current = stored;
    setTxs(stored);
    setLearned(loadLearned());
    setOwnNames(loadOwnNames());
    if (stored.length === 0) setTab("upload");
    setReady(true);
  }, []);

  function update(next: Transaction[]) {
    txsRef.current = next;
    setTxs(next);
    saveTransactions(next);
  }

  function importTxs(incoming: Transaction[]): number {
    // 여러 파일을 연달아 올릴 때도 최신 목록 기준으로 중복을 거르기 위해 ref 를 쓴다
    const ids = new Set(txsRef.current.map((t) => t.id));
    const fresh = incoming.filter((t) => !ids.has(t.id));
    update([...txsRef.current, ...fresh]);
    return fresh.length;
  }

  function changeOwnNames(names: string[]) {
    setOwnNames(names);
    saveOwnNames(names);
    // 직접 고친 거래는 그대로 두고, 자동 분류된 거래만 다시 분류한다
    update(
      txsRef.current.map((t) =>
        t.autoClassified ? { ...t, account: classify(t, { learned, ownNames: names }) } : t,
      ),
    );
  }

  function changeAccount(target: Transaction, account: string) {
    const key = normalizeDescription(target.description);
    const nextLearned = { ...learned, [key]: account };
    setLearned(nextLearned);
    saveLearned(nextLearned);
    update(
      txsRef.current.map((t) => {
        if (t.id === target.id) return { ...t, account, autoClassified: false };
        // 같은 내용·같은 방향의 자동 분류 거래에도 적용
        if (t.autoClassified && t.direction === target.direction && normalizeDescription(t.description) === key) {
          return { ...t, account };
        }
        return t;
      }),
    );
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "dashboard", label: "대시보드" },
    { id: "transactions", label: "거래내역" },
    { id: "upload", label: "파일 올리기" },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16">
      <header className="flex flex-wrap items-center justify-between gap-3 py-5">
        <h1 className="text-xl font-bold">마이 ERP</h1>
        <nav className="flex gap-1 rounded-lg bg-gray-200/70 p-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => { setOnlyUnclassified(false); setTab(t.id); }}
              className={`rounded-md px-3 py-1.5 text-sm ${tab === t.id ? "bg-white font-semibold shadow-sm" : "text-gray-600 hover:text-gray-900"}`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      {!ready ? null : txs.length === 0 && tab !== "upload" ? (
        <p className="py-20 text-center text-gray-500">아직 거래가 없습니다. ‘파일 올리기’에서 엑셀 파일을 올려 주세요.</p>
      ) : tab === "dashboard" ? (
        <Dashboard txs={txs} onShowUnclassified={() => { setOnlyUnclassified(true); setTab("transactions"); }} />
      ) : tab === "transactions" ? (
        <TransactionList key={String(onlyUnclassified)} txs={txs} initialOnlyUnclassified={onlyUnclassified} onChangeAccount={changeAccount} />
      ) : (
        <Upload
          ctx={{ learned, ownNames }}
          ownNames={ownNames}
          onChangeOwnNames={changeOwnNames}
          hasData={txs.length > 0}
          onImport={importTxs}
          onLoadSample={() => { update(sampleTransactions()); setTab("dashboard"); }}
          onClear={() => update([])}
        />
      )}
    </div>
  );
}
