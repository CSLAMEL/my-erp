import { account, isDebitNormal, SOURCE_ACCOUNT } from "./accounts";
import { month } from "./format";
import type { Transaction } from "./types";

export interface JournalLine {
  side: "차변" | "대변";
  code: string;
  sub: string; // 보조: 계좌·카드 이름 또는 거래처
  amount: number;
}

export interface JournalEntry {
  tx: Transaction;
  lines: [JournalLine, JournalLine];
}

/** 분류된 거래 한 건을 차변·대변 분개로 바꾼다. 미분류면 null */
export function toEntry(t: Transaction): JournalEntry | null {
  if (!t.account) return null;
  const src = SOURCE_ACCOUNT[t.source];
  // 통장 입금 또는 카드 환불이면 통장·카드 쪽이 차변
  let sourceDebit = t.direction === "in";
  let amount = t.amount;
  if (amount < 0) {
    // 취소 건은 반대로 기록
    sourceDebit = !sourceDebit;
    amount = -amount;
  }
  const srcLine: JournalLine = { side: sourceDebit ? "차변" : "대변", code: src, sub: t.sourceName, amount };
  const ctrLine: JournalLine = { side: sourceDebit ? "대변" : "차변", code: t.account, sub: t.counterparty, amount };
  return { tx: t, lines: sourceDebit ? [srcLine, ctrLine] : [ctrLine, srcLine] };
}

export const entriesOf = (txs: Transaction[]) =>
  txs
    .map(toEntry)
    .filter((e): e is JournalEntry => e !== null)
    .sort((a, b) => `${a.tx.date} ${a.tx.time ?? ""}`.localeCompare(`${b.tx.date} ${b.tx.time ?? ""}`));

export interface TrialRow {
  code: string;
  debit: number;
  credit: number;
  debitBalance: number;
  creditBalance: number;
}

/** 합계잔액시산표 */
export function trialBalance(entries: JournalEntry[]): TrialRow[] {
  const map = new Map<string, { debit: number; credit: number }>();
  for (const e of entries) {
    for (const l of e.lines) {
      const r = map.get(l.code) ?? { debit: 0, credit: 0 };
      if (l.side === "차변") r.debit += l.amount;
      else r.credit += l.amount;
      map.set(l.code, r);
    }
  }
  return [...map.entries()]
    .map(([code, r]) => {
      const diff = r.debit - r.credit;
      const normalDebit = isDebitNormal(code);
      return {
        code,
        debit: r.debit,
        credit: r.credit,
        debitBalance: diff > 0 || (diff === 0 && normalDebit) ? Math.max(diff, 0) : 0,
        creditBalance: diff < 0 ? -diff : 0,
      };
    })
    .sort((a, b) => a.code.localeCompare(b.code));
}

export interface ProfitLoss {
  revenue: number;
  expense: number;
  profit: number;
}

/** 손익: 수익 계정은 대변-차변, 비용 계정은 차변-대변 */
export function profitLoss(entries: JournalEntry[]): ProfitLoss {
  let revenue = 0;
  let expense = 0;
  for (const e of entries) {
    for (const l of e.lines) {
      const g = account(l.code)?.group;
      const signed = l.side === "차변" ? l.amount : -l.amount;
      if (g === "수익") revenue -= signed;
      if (g === "비용") expense += signed;
    }
  }
  return { revenue, expense, profit: revenue - expense };
}

export function byGroup(entries: JournalEntry[], group: "수익" | "비용") {
  const map = new Map<string, number>();
  for (const e of entries) {
    for (const l of e.lines) {
      if (account(l.code)?.group !== group) continue;
      const signed = l.side === "차변" ? l.amount : -l.amount;
      map.set(l.code, (map.get(l.code) ?? 0) + (group === "비용" ? signed : -signed));
    }
  }
  return [...map.entries()].map(([code, amount]) => ({ code, amount })).sort((a, b) => b.amount - a.amount);
}

export function monthlyProfitLoss(txs: Transaction[]) {
  const months = [...new Set(txs.map((t) => month(t.date)))].sort();
  return months.map((m) => ({ month: m, ...profitLoss(entriesOf(txs.filter((t) => month(t.date) === m))) }));
}

/** 계좌별 최신 잔액 (통장 내역의 잔액 기준) */
export function latestBalances(txs: Transaction[]) {
  const latest = new Map<string, Transaction>();
  for (const t of txs) {
    if (t.source !== "bank" || t.balance === undefined) continue;
    const cur = latest.get(t.sourceName);
    if (!cur || `${t.date} ${t.time ?? ""}` > `${cur.date} ${cur.time ?? ""}`) latest.set(t.sourceName, t);
  }
  return [...latest.values()].map((t) => ({ sourceName: t.sourceName, balance: t.balance ?? 0, date: t.date }));
}

/**
 * 통장 잔액 연속성 검사: 첫 거래 직전 잔액 + 입출금 합계 = 마지막 거래 후 잔액 인지.
 * 맞지 않으면 중간에 빠진 거래가 있다는 뜻이다. 같은 시각 거래는 순서를 알 수 없어 모든 경우를 허용한다.
 */
export function balanceCheck(txs: Transaction[]) {
  const bySource = new Map<string, Transaction[]>();
  for (const t of txs) {
    if (t.source !== "bank" || t.balance === undefined) continue;
    bySource.set(t.sourceName, [...(bySource.get(t.sourceName) ?? []), t]);
  }
  return [...bySource.entries()].map(([sourceName, list]) => {
    const at = (t: Transaction) => `${t.date} ${t.time ?? ""}`;
    const signed = (t: Transaction) => (t.direction === "in" ? t.amount : -t.amount);
    const sorted = [...list].sort((a, b) => at(a).localeCompare(at(b)));
    const first = sorted.filter((t) => at(t) === at(sorted[0]));
    const last = sorted.filter((t) => at(t) === at(sorted[sorted.length - 1]));
    const sum = sorted.reduce((s, t) => s + signed(t), 0);
    const openings = first.map((t) => (t.balance ?? 0) - signed(t));
    const finals = last.map((t) => t.balance ?? 0);
    const ok = openings.some((o) => finals.includes(o + sum));
    return { sourceName, ok, opening: openings[0], expected: openings[0] + sum, actual: finals[0], count: sorted.length };
  });
}
