"use client";

import { useMemo } from "react";
import { accountName } from "@/lib/accounts";
import { downloadCsv } from "@/lib/download";
import { fmt, month, monthLabel } from "@/lib/format";
import { entriesOf, trialBalance } from "@/lib/journal";
import type { PageProps } from "./props";
import { Button, Empty, PageTitle, Panel, tdCls, thCls } from "./ui";

export default function TrialBalance({ client, data, period }: PageProps) {
  const year = period.slice(0, 4);
  const rows = useMemo(
    () => trialBalance(entriesOf(data.transactions.filter((t) => t.status === "approved" && month(t.date).startsWith(year) && month(t.date) <= period))),
    [data.transactions, year, period],
  );
  const sum = (k: "debit" | "credit" | "debitBalance" | "creditBalance") => rows.reduce((s, r) => s + r[k], 0);
  const balanced = sum("debit") === sum("credit");

  return (
    <div className="space-y-4">
      <PageTitle
        title="합계잔액시산표"
        sub={`${client.name} · ${year}년 1월 ~ ${monthLabel(period)} 누계 · 승인된 전표 기준`}
        actions={
          <Button
            disabled={!rows.length}
            onClick={() =>
              downloadCsv(`${client.name}_합계잔액시산표_${period}.csv`, [
                ["차변잔액", "차변합계", "계정코드", "계정과목", "대변합계", "대변잔액"],
                ...rows.map((r) => [r.debitBalance, r.debit, r.code, accountName(r.code), r.credit, r.creditBalance]),
              ])
            }
          >
            CSV 내보내기
          </Button>
        }
      />
      <p className="text-xs text-gray-500">
        기초잔액(전기 이월)은 아직 반영하지 않았습니다. 통장 잔액은 자료 수집 화면과 월결산의 잔액 확인에서 보세요.
      </p>
      <Panel className="overflow-x-auto p-0">
        {rows.length === 0 ? (
          <Empty>승인된 전표가 없습니다.</Empty>
        ) : (
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr>
                <th className={`${thCls} text-right`}>차변잔액</th>
                <th className={`${thCls} text-right`}>차변합계</th>
                <th className={`${thCls} text-center`}>계정과목</th>
                <th className={`${thCls} text-right`}>대변합계</th>
                <th className={`${thCls} text-right`}>대변잔액</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.code}>
                  <td className={`${tdCls} num text-right`}>{r.debitBalance ? fmt(r.debitBalance) : ""}</td>
                  <td className={`${tdCls} num text-right text-gray-600`}>{fmt(r.debit)}</td>
                  <td className={`${tdCls} text-center`}><span className="text-xs text-gray-400">{r.code}</span> {accountName(r.code)}</td>
                  <td className={`${tdCls} num text-right text-gray-600`}>{fmt(r.credit)}</td>
                  <td className={`${tdCls} num text-right`}>{r.creditBalance ? fmt(r.creditBalance) : ""}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-brand-50 font-semibold">
                <td className={`${tdCls} num text-right`}>{fmt(sum("debitBalance"))}</td>
                <td className={`${tdCls} num text-right`}>{fmt(sum("debit"))}</td>
                <td className={`${tdCls} text-center`}>합계 {balanced ? <span className="text-brand-700">· 차대 일치 ✓</span> : <span className="text-rose-600">· 차대 불일치</span>}</td>
                <td className={`${tdCls} num text-right`}>{fmt(sum("credit"))}</td>
                <td className={`${tdCls} num text-right`}>{fmt(sum("creditBalance"))}</td>
              </tr>
            </tfoot>
          </table>
        )}
      </Panel>
    </div>
  );
}
