"use client";

import { useMemo, useState } from "react";
import { month, monthLabel, won } from "@/lib/format";
import type { Transaction } from "@/lib/types";
import AccountSelect from "./AccountSelect";
import type { PageProps } from "./props";
import { Badge, Button, Empty, inputCls, PageTitle, Panel, tdCls, thCls } from "./ui";

type Filter = "review" | "auto" | "approved" | "all";
const PAGE = 200;

export default function Bookkeeping({ erp, client, data, period }: PageProps) {
  const [filter, setFilter] = useState<Filter>("review");
  const [allMonths, setAllMonths] = useState(false);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const closed = !!data.closing[period]?.closed;

  const scoped = useMemo(
    () => data.transactions.filter((t) => allMonths || month(t.date) === period),
    [data.transactions, allMonths, period],
  );
  const counts = {
    review: scoped.filter((t) => t.status === "review").length,
    auto: scoped.filter((t) => t.status === "auto").length,
    approved: scoped.filter((t) => t.status === "approved").length,
    all: scoped.length,
  };
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scoped
      .filter((t) => filter === "all" || t.status === filter)
      .filter((t) => !q || t.description.toLowerCase().includes(q) || t.counterparty.toLowerCase().includes(q))
      .sort((a, b) => `${b.date} ${b.time ?? ""}`.localeCompare(`${a.date} ${a.time ?? ""}`));
  }, [scoped, filter, query]);

  const tabs: { id: Filter; label: string }[] = [
    { id: "review", label: "확인 필요" },
    { id: "auto", label: "승인 대기" },
    { id: "approved", label: "승인 완료" },
    { id: "all", label: "전체" },
  ];
  const approvable = rows.filter((t) => t.status === "auto" && !data.closing[month(t.date)]?.closed);

  return (
    <div className="space-y-4">
      <PageTitle
        title="자동기장"
        sub={`${client.name} · ${allMonths ? "전체 기간" : monthLabel(period)}${closed && !allMonths ? " · 마감된 달은 수정할 수 없습니다" : ""}`}
        actions={
          <Button variant="primary" disabled={approvable.length === 0} onClick={() => erp.setApproved(client.id, approvable.map((t) => t.id), true)}>
            보이는 승인 대기 {approvable.length}건 일괄 승인
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-lg bg-brand-100 p-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => { setFilter(t.id); setLimit(PAGE); }}
              className={`rounded-md px-3 py-1 text-sm ${filter === t.id ? "bg-white font-semibold shadow-sm" : "text-brand-700"}`}
            >
              {t.label} <span className="num text-xs">{counts[t.id]}</span>
            </button>
          ))}
        </div>
        <input className={`${inputCls} min-w-0 flex-1`} placeholder="거래처·내용 검색" value={query} onChange={(e) => setQuery(e.target.value)} />
        <label className="flex items-center gap-1.5 text-sm">
          <input type="checkbox" checked={allMonths} onChange={(e) => setAllMonths(e.target.checked)} /> 전체 기간
        </label>
      </div>

      <p className="text-xs text-gray-500">
        계정을 직접 고르면 그 거래는 승인되고, 같은 거래처의 다른 미승인 거래에도 같은 계정이 적용됩니다. 다음에 올리는 자료에도 기억합니다.
      </p>

      <Panel className="overflow-x-auto p-0">
        {rows.length === 0 ? (
          <Empty>{filter === "review" ? "확인이 필요한 거래가 없습니다." : "해당하는 거래가 없습니다."}</Empty>
        ) : (
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr>{["일자", "거래처 / 내용", "출처", "입금", "출금", "계정과목", "상태"].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.slice(0, limit).map((t) => (
                <Row key={t.id} t={t} label={data.sourceLabels[t.sourceName]} locked={!!data.closing[month(t.date)]?.closed}
                  onAccount={(code) => erp.setAccount(client.id, t.id, code)}
                  onApprove={(v) => erp.setApproved(client.id, [t.id], v)} />
              ))}
            </tbody>
          </table>
        )}
        {rows.length > limit && (
          <div className="border-t border-[#e7eee9] p-3 text-center">
            <Button onClick={() => setLimit(limit + PAGE)}>{rows.length - limit}건 더 보기</Button>
          </div>
        )}
      </Panel>
    </div>
  );
}

function Row({ t, label, locked, onAccount, onApprove }: { t: Transaction; label?: string; locked: boolean; onAccount: (c: string) => void; onApprove: (v: boolean) => void }) {
  const neg = t.amount < 0;
  const amt = neg ? `취소 ${won(-t.amount)}` : won(t.amount);
  return (
    <tr className="hover:bg-brand-50/60">
      <td className={`${tdCls} num whitespace-nowrap text-gray-600`}>{t.date.slice(2).replaceAll("-", ".")}</td>
      <td className={tdCls}>
        <div className="font-medium">{t.counterparty}</div>
        {t.description !== t.counterparty && <div className="text-xs text-gray-400">{t.description}</div>}
      </td>
      <td className={`${tdCls} whitespace-nowrap text-xs text-gray-500`}>{t.source === "bank" ? "통장" : "카드"} · {label || t.sourceName}</td>
      <td className={`${tdCls} num whitespace-nowrap text-right text-blue-700`}>{t.direction === "in" ? amt : ""}</td>
      <td className={`${tdCls} num whitespace-nowrap text-right`}>{t.direction === "out" ? amt : ""}</td>
      <td className={tdCls}><AccountSelect value={t.account} onChange={onAccount} disabled={locked} /></td>
      <td className={`${tdCls} whitespace-nowrap`}>
        {locked ? (
          <Badge tone="green">마감</Badge>
        ) : t.status === "approved" ? (
          <button onClick={() => onApprove(false)} title="승인 취소"><Badge tone="green">승인 ✓</Badge></button>
        ) : t.status === "auto" ? (
          <Button onClick={() => onApprove(true)}>승인</Button>
        ) : (
          <Badge tone="amber">확인 필요</Badge>
        )}
      </td>
    </tr>
  );
}
