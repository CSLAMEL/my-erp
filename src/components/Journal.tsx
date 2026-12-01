"use client";

import { useMemo } from "react";
import { accountName } from "@/lib/accounts";
import { downloadCsv } from "@/lib/download";
import { fmt, month, monthLabel } from "@/lib/format";
import { entriesOf } from "@/lib/journal";
import type { PageProps } from "./props";
import { Button, Empty, PageTitle, Panel, tdCls, thCls } from "./ui";

export default function Journal({ client, data, period, go }: PageProps) {
  const monthTxs = data.transactions.filter((t) => month(t.date) === period);
  const entries = useMemo(() => entriesOf(monthTxs.filter((t) => t.status === "approved")), [monthTxs]);
  const notApproved = monthTxs.filter((t) => t.status !== "approved").length;
  const total = entries.reduce((s, e) => s + e.lines[0].amount, 0);
  const label = (code: string, sub: string) => (code === "103" || code === "253" ? data.sourceLabels[sub] || sub : sub);

  function exportCsv() {
    const rows: (string | number)[][] = [["일자", "번호", "구분", "계정코드", "계정과목", "거래처·보조", "차변", "대변", "적요"]];
    entries.forEach((e, i) =>
      e.lines.forEach((l) =>
        rows.push([e.tx.date, i + 1, l.side, l.code, accountName(l.code), label(l.code, l.sub), l.side === "차변" ? l.amount : 0, l.side === "대변" ? l.amount : 0, e.tx.description]),
      ),
    );
    downloadCsv(`${client.name}_일반전표_${period}.csv`, rows);
  }

  return (
    <div className="space-y-4">
      <PageTitle
        title="일반전표"
        sub={`${client.name} · ${monthLabel(period)} · 승인된 거래 ${entries.length}건`}
        actions={<Button onClick={exportCsv} disabled={!entries.length}>CSV 내보내기</Button>}
      />
      {notApproved > 0 && (
        <button onClick={() => go("bookkeeping")} className="w-full rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-left text-sm text-amber-900">
          아직 승인되지 않은 거래 {notApproved}건은 전표에 포함되지 않았습니다. 자동기장에서 승인하세요 →
        </button>
      )}
      <Panel className="overflow-x-auto p-0">
        {entries.length === 0 ? (
          <Empty>승인된 전표가 없습니다.</Empty>
        ) : (
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr>{["일자", "번호", "구분", "계정과목", "거래처·보조", "차변", "대변", "적요"].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {entries.map((e, i) =>
                e.lines.map((l, j) => (
                  <tr key={`${e.tx.id}-${j}`} className={j === 0 ? "" : "text-gray-700"}>
                    {j === 0 && <td rowSpan={2} className={`${tdCls} num align-top text-gray-600`}>{e.tx.date.slice(5).replace("-", ".")}</td>}
                    {j === 0 && <td rowSpan={2} className={`${tdCls} num align-top text-gray-400`}>{String(i + 1).padStart(5, "0")}</td>}
                    <td className={`${j ? "px-3 py-1.5" : tdCls} text-xs ${l.side === "차변" ? "text-blue-700" : "text-rose-600"}`}>{l.side}</td>
                    <td className={`${j ? "px-3 py-1.5" : tdCls} whitespace-nowrap`}><span className="text-xs text-gray-400">{l.code}</span> {accountName(l.code)}</td>
                    <td className={`${j ? "px-3 py-1.5" : tdCls} text-gray-600`}>{label(l.code, l.sub)}</td>
                    <td className={`${j ? "px-3 py-1.5" : tdCls} num text-right`}>{l.side === "차변" ? fmt(l.amount) : ""}</td>
                    <td className={`${j ? "px-3 py-1.5" : tdCls} num text-right`}>{l.side === "대변" ? fmt(l.amount) : ""}</td>
                    {j === 0 && <td rowSpan={2} className={`${tdCls} align-top text-xs text-gray-400`}>{e.tx.description}</td>}
                  </tr>
                )),
              )}
            </tbody>
            <tfoot>
              <tr className="bg-brand-50 font-semibold">
                <td colSpan={5} className={tdCls}>합계</td>
                <td className={`${tdCls} num text-right`}>{fmt(total)}</td>
                <td className={`${tdCls} num text-right`}>{fmt(total)}</td>
                <td className={tdCls} />
              </tr>
            </tfoot>
          </table>
        )}
      </Panel>
    </div>
  );
}
