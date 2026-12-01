"use client";

import { useMemo } from "react";
import { accountName } from "@/lib/accounts";
import { manwon, month, monthLabel, won } from "@/lib/format";
import { byGroup, entriesOf, latestBalances, monthlyProfitLoss, profitLoss } from "@/lib/journal";
import type { PageProps } from "./props";
import { Button, Empty, PageTitle, Panel, Stat } from "./ui";

export default function Dashboard({ client, data, period, go }: PageProps) {
  const txs = data.transactions;
  const monthTxs = useMemo(() => txs.filter((t) => month(t.date) === period), [txs, period]);
  const entries = useMemo(() => entriesOf(monthTxs), [monthTxs]);
  const pl = profitLoss(entries);
  const trend = useMemo(() => monthlyProfitLoss(txs.filter((t) => month(t.date) <= period)).slice(-6), [txs, period]);
  const balances = latestBalances(txs.filter((t) => month(t.date) <= period));
  const review = monthTxs.filter((t) => t.status === "review").length;
  const pending = monthTxs.filter((t) => t.status === "auto").length;

  return (
    <div className="space-y-5">
      <PageTitle title="대시보드" sub={`${client.name} · ${monthLabel(period)}`} />

      {txs.length === 0 ? (
        <Panel>
          <Empty>
            아직 자료가 없습니다.
            <br />
            <span className="mt-3 inline-block"><Button variant="primary" onClick={() => go("collect")}>자료 수집으로 이동</Button></span>
          </Empty>
        </Panel>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label="수익" value={won(pl.revenue)} tone="text-blue-700" />
            <Stat label="비용" value={won(pl.expense)} tone="text-rose-600" />
            <Stat label="손익" value={won(pl.profit)} tone={pl.profit >= 0 ? "text-brand-800" : "text-rose-600"} />
            <Stat label="통장 잔액 합계" value={balances.length ? won(balances.reduce((s, b) => s + b.balance, 0)) : "-"} hint={`계좌 ${balances.length}개 기준`} />
          </div>

          {(review > 0 || pending > 0) && (
            <button onClick={() => go("bookkeeping")} className="w-full rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-left text-sm text-amber-900 hover:bg-amber-100">
              이번 달 <b>확인 필요 {review}건</b>, <b>승인 대기 {pending}건</b>이 있습니다. 자동기장에서 검토하세요 →
            </button>
          )}
          <p className="text-xs text-gray-500">수익·비용은 분류된 거래(승인 + 자동 분류) 기준이며, 확인 필요 거래는 빠져 있습니다.</p>

          <Panel title="최근 6개월 수익·비용">
            <TrendChart data={trend} highlight={period} />
          </Panel>

          <div className="grid gap-4 md:grid-cols-2">
            <Breakdown title="비용" rows={byGroup(entries, "비용")} color="bg-rose-400" />
            <Breakdown title="수익" rows={byGroup(entries, "수익")} color="bg-blue-500" />
          </div>
        </>
      )}
    </div>
  );
}

function Breakdown({ title, rows, color }: { title: string; rows: { code: string; amount: number }[]; color: string }) {
  const max = Math.max(1, ...rows.map((r) => r.amount));
  return (
    <Panel title={title} right={<span className="num text-sm text-gray-500">{won(rows.reduce((s, r) => s + r.amount, 0))}</span>}>
      {rows.length === 0 && <p className="text-sm text-gray-400">해당 거래가 없습니다.</p>}
      <ul className="space-y-2.5">
        {rows.map((r) => (
          <li key={r.code} className="text-sm">
            <div className="mb-1 flex justify-between">
              <span>{accountName(r.code)} <span className="text-xs text-gray-400">{r.code}</span></span>
              <span className="num text-gray-600">{won(r.amount)}</span>
            </div>
            <div className="h-1.5 rounded-full bg-gray-100">
              <div className={`h-1.5 rounded-full ${color}`} style={{ width: `${(Math.max(0, r.amount) / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function TrendChart({ data, highlight }: { data: { month: string; revenue: number; expense: number }[]; highlight: string }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.revenue, d.expense]));
  return (
    <div>
      <div className="flex h-48 items-end gap-3 md:gap-6">
        {data.map((d) => (
          <div key={d.month} className={`flex flex-1 flex-col items-center gap-1 ${d.month === highlight ? "" : "opacity-55"}`}>
            <div className="flex h-40 w-full items-end justify-center gap-1">
              <Bar value={d.revenue} max={max} color="bg-blue-500" />
              <Bar value={d.expense} max={max} color="bg-rose-400" />
            </div>
            <div className={`text-xs ${d.month === highlight ? "font-semibold" : "text-gray-500"}`}>{Number(d.month.slice(5))}월</div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-4 text-xs text-gray-600">
        <span className="flex items-center gap-1"><i className="inline-block h-2.5 w-2.5 rounded-sm bg-blue-500" />수익</span>
        <span className="flex items-center gap-1"><i className="inline-block h-2.5 w-2.5 rounded-sm bg-rose-400" />비용</span>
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
