"use client";

import { useMemo, useState } from "react";
import type { Transaction } from "@/lib/types";
import { byAccount, latestBalance, manwon, month, monthlySummary, won } from "@/lib/summary";

export default function Dashboard({ txs, onShowUnclassified }: { txs: Transaction[]; onShowUnclassified: () => void }) {
  const months = useMemo(() => monthlySummary(txs), [txs]);
  const [selected, setSelected] = useState<string>(months.at(-1)?.month ?? "");
  const current = months.find((m) => m.month === selected) ?? months.at(-1);
  const monthTxs = useMemo(() => txs.filter((t) => month(t.date) === current?.month), [txs, current]);
  const expenses = useMemo(() => byAccount(monthTxs, "expense"), [monthTxs]);
  const incomes = useMemo(() => byAccount(monthTxs, "income"), [monthTxs]);
  const balance = latestBalance(txs);
  const unclassified = txs.filter((t) => t.account === "미분류").length;

  if (!current) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold">월별 현황</h2>
        <select
          className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm"
          value={current.month}
          onChange={(e) => setSelected(e.target.value)}
        >
          {[...months].reverse().map((m) => (
            <option key={m.month} value={m.month}>
              {m.month.replace("-", "년 ")}월
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="수입" value={won(current.income)} tone="text-blue-600" />
        <Stat label="지출" value={won(current.expense)} tone="text-rose-600" />
        <Stat label="순이익" value={won(current.profit)} tone={current.profit >= 0 ? "text-emerald-600" : "text-rose-600"} />
        <Stat label="통장 잔액 (최근)" value={balance === null ? "-" : won(balance)} />
      </div>

      {unclassified > 0 && (
        <button
          onClick={onShowUnclassified}
          className="w-full rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-left text-sm text-amber-900 hover:bg-amber-100"
        >
          분류가 필요한 거래가 <b>{unclassified}건</b> 있어요. 눌러서 계정과목을 지정해 주세요 →
        </button>
      )}

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h3 className="mb-4 font-semibold">최근 6개월 수입·지출</h3>
        <TrendChart data={months.slice(-6)} highlight={current.month} />
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <Breakdown title="지출 내역" rows={expenses} color="bg-rose-400" />
        <Breakdown title="수입 내역" rows={incomes} color="bg-blue-400" />
      </div>
    </div>
  );
}

function Stat({ label, value, tone = "" }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="text-xs text-gray-500">{label}</div>
      <div className={`mt-1 text-lg font-bold tabular-nums md:text-xl ${tone}`}>{value}</div>
    </div>
  );
}

function Breakdown({ title, rows, color }: { title: string; rows: { account: string; amount: number }[]; color: string }) {
  const max = Math.max(1, ...rows.map((r) => r.amount));
  const total = rows.reduce((s, r) => s + r.amount, 0);
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="mb-4 flex items-baseline justify-between">
        <h3 className="font-semibold">{title}</h3>
        <span className="text-sm tabular-nums text-gray-500">{won(total)}</span>
      </div>
      {rows.length === 0 && <p className="text-sm text-gray-400">거래가 없습니다.</p>}
      <ul className="space-y-2.5">
        {rows.map((r) => (
          <li key={r.account} className="text-sm">
            <div className="mb-1 flex justify-between">
              <span>{r.account}</span>
              <span className="tabular-nums text-gray-600">{won(r.amount)}</span>
            </div>
            <div className="h-1.5 rounded-full bg-gray-100">
              <div className={`h-1.5 rounded-full ${color}`} style={{ width: `${(r.amount / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function TrendChart({ data, highlight }: { data: { month: string; income: number; expense: number }[]; highlight: string }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
  return (
    <div>
      <div className="flex h-48 items-end gap-3 md:gap-6">
        {data.map((d) => (
          <div key={d.month} className={`flex flex-1 flex-col items-center gap-1 ${d.month === highlight ? "" : "opacity-60"}`}>
            <div className="flex h-40 w-full items-end justify-center gap-1">
              <Bar value={d.income} max={max} color="bg-blue-500" />
              <Bar value={d.expense} max={max} color="bg-rose-400" />
            </div>
            <div className={`text-xs ${d.month === highlight ? "font-semibold" : "text-gray-500"}`}>{Number(d.month.slice(5))}월</div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-4 text-xs text-gray-600">
        <span className="flex items-center gap-1"><i className="inline-block h-2.5 w-2.5 rounded-sm bg-blue-500" />수입</span>
        <span className="flex items-center gap-1"><i className="inline-block h-2.5 w-2.5 rounded-sm bg-rose-400" />지출</span>
      </div>
    </div>
  );
}

function Bar({ value, max, color }: { value: number; max: number; color: string }) {
  return (
    <div className="flex h-full w-1/2 max-w-8 flex-col justify-end" title={won(value)}>
      <div className="mb-0.5 whitespace-nowrap text-center text-[10px] text-gray-500">{manwon(value)}</div>
      <div className={`rounded-t ${color}`} style={{ height: `${(Math.max(0, value) / max) * 85}%` }} />
    </div>
  );
}
