"use client";

import { Fragment, useMemo, useState } from "react";
import { accountName } from "@/lib/accounts";
import { normalizeName } from "@/lib/classify";
import { fmt, month, monthLabel } from "@/lib/format";
import type { Transaction } from "@/lib/types";
import type { PageProps } from "./props";
import { Empty, inputCls, PageTitle, Panel, tdCls, thCls } from "./ui";

export default function Partners({ client, data, period }: PageProps) {
  const [ytd, setYtd] = useState(false);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const year = period.slice(0, 4);

  const groups = useMemo(() => {
    type Group = { name: string; txs: Transaction[]; inSum: number; outSum: number; codes: Map<string, number> };
    const map = new Map<string, Group>();
    for (const t of data.transactions) {
      if (t.status !== "approved") continue;
      const m = month(t.date);
      if (ytd ? !(m.startsWith(year) && m <= period) : m !== period) continue;
      const key = normalizeName(t.counterparty);
      const g: Group = map.get(key) ?? { name: t.counterparty, txs: [], inSum: 0, outSum: 0, codes: new Map() };
      g.txs.push(t);
      if (t.direction === "in") g.inSum += t.amount;
      else g.outSum += t.amount;
      g.codes.set(t.account, (g.codes.get(t.account) ?? 0) + 1);
      map.set(key, g);
    }
    const q = query.trim().toLowerCase();
    return [...map.entries()]
      .filter(([, g]) => !q || g.name.toLowerCase().includes(q))
      .sort((a, b) => b[1].inSum + b[1].outSum - (a[1].inSum + a[1].outSum));
  }, [data.transactions, ytd, period, year, query]);

  return (
    <div className="space-y-4">
      <PageTitle title="거래처원장" sub={`${client.name} · ${ytd ? `${year}년 1월 ~ ${monthLabel(period)}` : monthLabel(period)} · 승인된 거래 기준`} />
      <div className="flex flex-wrap items-center gap-3">
        <input className={`${inputCls} min-w-0 flex-1`} placeholder="거래처 검색" value={query} onChange={(e) => setQuery(e.target.value)} />
        <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={ytd} onChange={(e) => setYtd(e.target.checked)} /> 연초부터 누계</label>
      </div>
      <Panel className="overflow-x-auto p-0">
        {groups.length === 0 ? (
          <Empty>승인된 거래가 없습니다.</Empty>
        ) : (
          <table className="w-full min-w-[680px] text-sm">
            <thead>
              <tr>{["거래처", "건수", "받은 돈", "준 돈", "주요 계정"].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {groups.map(([key, g]) => {
                const main = [...g.codes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
                return (
                  <Fragment key={key}>
                    <tr className="cursor-pointer hover:bg-brand-50/60" onClick={() => setOpen(open === key ? null : key)}>
                      <td className={`${tdCls} font-medium`}>{open === key ? "▾" : "▸"} {g.name}</td>
                      <td className={`${tdCls} num`}>{g.txs.length}</td>
                      <td className={`${tdCls} num text-right text-blue-700`}>{g.inSum ? fmt(g.inSum) : ""}</td>
                      <td className={`${tdCls} num text-right`}>{g.outSum ? fmt(g.outSum) : ""}</td>
                      <td className={`${tdCls} text-xs text-gray-600`}>{accountName(main)}{g.codes.size > 1 ? ` 외 ${g.codes.size - 1}` : ""}</td>
                    </tr>
                    {open === key &&
                      g.txs
                        .sort((a, b) => a.date.localeCompare(b.date))
                        .map((t) => (
                          <tr key={t.id} className="bg-brand-50/50 text-xs text-gray-600">
                            <td className="px-3 py-1.5 pl-8">{t.date} · {t.description}</td>
                            <td />
                            <td className="num px-3 py-1.5 text-right">{t.direction === "in" ? fmt(t.amount) : ""}</td>
                            <td className="num px-3 py-1.5 text-right">{t.direction === "out" ? fmt(t.amount) : ""}</td>
                            <td className="px-3 py-1.5">{accountName(t.account)}</td>
                          </tr>
                        ))}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}
