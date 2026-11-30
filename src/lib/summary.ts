import { accountKind } from "./accounts";
import type { Transaction } from "./types";

export const month = (date: string) => date.slice(0, 7);

/** 손익에 들어가는 금액. 수입은 +, 비용은 +, 이체는 0 */
function pnl(t: Transaction) {
  const kind = accountKind(t.account);
  if (kind === "transfer") return { income: 0, expense: 0 };
  if (kind === "income") return { income: t.direction === "in" ? t.amount : -t.amount, expense: 0 };
  return { income: 0, expense: t.direction === "out" ? t.amount : -t.amount };
}

export interface MonthSummary {
  month: string;
  income: number;
  expense: number;
  profit: number;
}

export function monthlySummary(txs: Transaction[]): MonthSummary[] {
  const map = new Map<string, MonthSummary>();
  for (const t of txs) {
    const m = month(t.date);
    const s = map.get(m) ?? { month: m, income: 0, expense: 0, profit: 0 };
    const p = pnl(t);
    s.income += p.income;
    s.expense += p.expense;
    s.profit = s.income - s.expense;
    map.set(m, s);
  }
  return [...map.values()].sort((a, b) => a.month.localeCompare(b.month));
}

export function byAccount(txs: Transaction[], kind: "income" | "expense") {
  const map = new Map<string, number>();
  for (const t of txs) {
    if (accountKind(t.account) !== kind) continue;
    const p = pnl(t);
    map.set(t.account, (map.get(t.account) ?? 0) + (kind === "income" ? p.income : p.expense));
  }
  return [...map.entries()].map(([account, amount]) => ({ account, amount })).sort((a, b) => b.amount - a.amount);
}

/** 계좌별 최신 잔액 합계 */
export function latestBalance(txs: Transaction[]): number | null {
  const latest = new Map<string, Transaction>();
  for (const t of txs) {
    if (t.source !== "bank" || t.balance === undefined) continue;
    const cur = latest.get(t.sourceName);
    const at = `${t.date} ${t.time ?? ""}`;
    if (!cur || at > `${cur.date} ${cur.time ?? ""}`) latest.set(t.sourceName, t);
  }
  if (latest.size === 0) return null;
  return [...latest.values()].reduce((s, t) => s + (t.balance ?? 0), 0);
}

export const won = (n: number) => `${Math.round(n).toLocaleString("ko-KR")}원`;
export const manwon = (n: number) => {
  const abs = Math.abs(n);
  if (abs >= 100_000_000) return `${(n / 100_000_000).toFixed(1)}억`;
  if (abs >= 10_000) return `${Math.round(n / 10_000).toLocaleString("ko-KR")}만`;
  return Math.round(n).toLocaleString("ko-KR");
};
