"use client";

import { useMemo, useState } from "react";
import type { Transaction } from "@/lib/types";
import { ACCOUNTS } from "@/lib/accounts";
import { month, won } from "@/lib/summary";

export default function TransactionList({
  txs,
  initialOnlyUnclassified,
  onChangeAccount,
}: {
  txs: Transaction[];
  initialOnlyUnclassified: boolean;
  onChangeAccount: (t: Transaction, account: string) => void;
}) {
  const months = useMemo(() => [...new Set(txs.map((t) => month(t.date)))].sort().reverse(), [txs]);
  const [selMonth, setSelMonth] = useState(initialOnlyUnclassified ? "" : months[0] ?? "");
  const [onlyUnclassified, setOnlyUnclassified] = useState(initialOnlyUnclassified);
  const [query, setQuery] = useState("");

  const rows = useMemo(
    () =>
      txs
        .filter((t) => !selMonth || month(t.date) === selMonth)
        .filter((t) => !onlyUnclassified || t.account === "미분류")
        .filter((t) => !query || t.description.toLowerCase().includes(query.toLowerCase()))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [txs, selMonth, onlyUnclassified, query],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm" value={selMonth} onChange={(e) => setSelMonth(e.target.value)}>
          <option value="">전체 기간</option>
          {months.map((m) => (
            <option key={m} value={m}>{m.replace("-", "년 ")}월</option>
          ))}
        </select>
        <input
          className="min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm"
          placeholder="거래 내용 검색"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <label className="flex items-center gap-1.5 text-sm">
          <input type="checkbox" checked={onlyUnclassified} onChange={(e) => setOnlyUnclassified(e.target.checked)} />
          미분류만
        </label>
      </div>

      <p className="text-xs text-gray-500">
        계정과목을 바꾸면 같은 내용의 다른 거래에도 자동으로 적용되고, 다음에 올리는 파일에도 기억됩니다.
      </p>

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-gray-50 text-left text-xs text-gray-500">
            <tr>
              <th className="px-4 py-2.5 font-medium">날짜</th>
              <th className="px-4 py-2.5 font-medium">내용</th>
              <th className="px-4 py-2.5 font-medium">출처</th>
              <th className="px-4 py-2.5 text-right font-medium">금액</th>
              <th className="px-4 py-2.5 font-medium">계정과목</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.id} className="border-t border-gray-100">
                <td className="whitespace-nowrap px-4 py-2 tabular-nums text-gray-600">{t.date.slice(5).replace("-", ".")}</td>
                <td className="px-4 py-2">{t.description}</td>
                <td className="whitespace-nowrap px-4 py-2 text-xs text-gray-500">{t.source === "bank" ? "통장" : "카드"} · {t.sourceName}</td>
                <td className={`whitespace-nowrap px-4 py-2 text-right tabular-nums ${t.direction === "in" ? "text-blue-600" : ""}`}>
                  {t.amount < 0 ? (
                    <span className="text-gray-500">취소 {won(-t.amount)}</span>
                  ) : (
                    <>{t.direction === "in" ? "+" : "-"}{won(t.amount)}</>
                  )}
                </td>
                <td className="px-4 py-2">
                  <select
                    className={`rounded-md border px-2 py-1 text-sm ${t.account === "미분류" ? "border-amber-400 bg-amber-50" : "border-gray-200 bg-white"}`}
                    value={t.account}
                    onChange={(e) => onChangeAccount(t, e.target.value)}
                  >
                    {ACCOUNTS.map((a) => (
                      <option key={a.name} value={a.name}>{a.name}</option>
                    ))}
                  </select>
                  {!t.autoClassified && <span className="ml-1.5 text-[10px] text-gray-400">직접</span>}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-10 text-center text-gray-400">해당하는 거래가 없습니다.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-gray-500">{rows.length.toLocaleString()}건</p>
    </div>
  );
}
