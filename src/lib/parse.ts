import * as XLSX from "xlsx";
import type { Direction, Source, Transaction } from "./types";
import { classify, type ClassifyContext } from "./classify";

export type ParsedTransaction = Omit<Transaction, "account" | "status">;

// 은행·카드사마다 열 이름이 달라서, 아래 후보 중 하나라도 포함하면 그 열로 본다.
const COLS = {
  date: ["거래일시", "거래일자", "거래일", "이용일자", "이용일시", "이용일", "승인일자", "승인일시", "승인일", "매출일", "일자", "날짜"],
  desc: ["적요", "거래내용", "기재내용", "내용", "가맹점명", "이용가맹점", "가맹점", "이용하신곳", "이용처", "받는분", "보낸분", "거래처", "메모", "통장표시", "예금주명", "의뢰인", "수취인"],
  in: ["입금액", "입금", "맡기신금액", "맡기신"],
  out: ["출금액", "출금", "찾으신금액", "찾으신", "지급액"],
  amount: ["이용금액", "승인금액", "결제금액", "매출금액", "거래금액", "금액"],
  kind: ["구분", "입출금구분", "거래구분"],
  balance: ["잔액", "거래후잔액", "거래후 잔액"],
  cancel: ["취소여부", "취소구분", "상태", "승인구분"],
};

type ColKey = keyof typeof COLS;

// 거래처 이름이 들어 있을 가능성이 높은 열 순서
const PARTY_HEADERS = ["받는분", "보낸분", "예금주명", "거래처", "가맹점", "이용하신곳", "이용처", "의뢰인", "수취인", "거래내용", "기재내용", "메모", "내용", "통장표시", "적요"];

// 거래처가 아니라 거래 방식을 나타내는 말
const GENERIC = /^(인터넷출금이체|인터넷뱅킹|인터넷|전자금융|타행이체|당행이체|이체|fb이체|bz뱅크|자동이체|입금|출금|체크|체크카드|모바일|스마트뱅킹|기업스마트뱅킹|cms|펌뱅킹|대체|현금|창구|atm|신규|오픈뱅킹|\d+월)$/i;

function isGeneric(v: string) {
  return GENERIC.test(v.normalize("NFKC").replace(/\s/g, ""));
}

function norm(v: unknown): string {
  return String(v ?? "").replace(/\s/g, "");
}

interface Columns extends Partial<Record<Exclude<ColKey, "desc">, number>> {
  desc: number[]; // 적요·받는분 등 내용 열은 여러 개일 수 있어 모두 이어 붙인다
  party: number[]; // 거래처를 찾을 열, 우선순위 순
}

function findColumns(header: unknown[]): Columns {
  const cells = header.map(norm);
  const found: Columns = { desc: [], party: [] };
  const used = new Set<number>();
  // 더 구체적인 열(입금·출금·잔액)을 먼저 잡아야 "금액" 같은 일반 이름과 안 겹친다.
  const order = ["date", "in", "out", "balance", "amount", "cancel", "kind"] as const;
  for (const key of order) {
    for (const cand of COLS[key]) {
      const idx = cells.findIndex((c, i) => !used.has(i) && c.includes(cand.replace(/\s/g, "")));
      if (idx >= 0) {
        found[key] = idx;
        used.add(idx);
        break;
      }
    }
  }
  cells.forEach((c, i) => {
    if (!used.has(i) && c && COLS.desc.some((cand) => c.includes(cand))) found.desc.push(i);
  });
  for (const h of PARTY_HEADERS) {
    found.desc.forEach((i) => {
      if (cells[i].includes(h) && !found.party.includes(i)) found.party.push(i);
    });
  }
  return found;
}

function toNumber(v: unknown): number {
  if (typeof v === "number") return v;
  const s = String(v ?? "").replace(/[,원\s]/g, "");
  if (!s || s === "-") return 0;
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function toDate(v: unknown): string | null {
  if (v instanceof Date && !isNaN(v.getTime())) {
    return `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}`;
  }
  if (typeof v === "number" && v > 20000 && v < 80000) {
    const d = XLSX.SSF.parse_date_code(v);
    if (d) return `${d.y}-${pad(d.m)}-${pad(d.d)}`;
  }
  const s = String(v ?? "").trim();
  let m = s.match(/(\d{4})[.\-/년\s]+(\d{1,2})[.\-/월\s]+(\d{1,2})/);
  if (m) return `${m[1]}-${pad(+m[2])}-${pad(+m[3])}`;
  m = s.match(/^(\d{4})(\d{2})(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{2})[.\-/](\d{1,2})[.\-/](\d{1,2})/); // 24.03.05
  if (m) return `20${m[1]}-${pad(+m[2])}-${pad(+m[3])}`;
  return null;
}

function toTime(v: unknown): string | undefined {
  if (v instanceof Date && !isNaN(v.getTime())) {
    const t = `${pad(v.getHours())}:${pad(v.getMinutes())}:${pad(v.getSeconds())}`;
    return t === "00:00:00" ? undefined : t;
  }
  const m = String(v ?? "").match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  return m ? `${pad(+m[1])}:${m[2]}:${m[3] ?? "00"}` : undefined;
}

export interface ParseResult {
  transactions: ParsedTransaction[];
  source: Source | null;
  rowsRead: number;
  error?: string;
}

export function parseRows(rows: unknown[][], sourceName: string): ParseResult {
  // 상단의 계좌정보·제목 줄을 건너뛰고 열 이름이 있는 줄을 찾는다.
  let headerIdx = -1;
  let cols: Columns = { desc: [], party: [] };
  for (let i = 0; i < Math.min(rows.length, 40); i++) {
    const c = findColumns(rows[i] ?? []);
    const hasMoney = c.in !== undefined || c.out !== undefined || c.amount !== undefined;
    if (c.date !== undefined && hasMoney) {
      headerIdx = i;
      cols = c;
      break;
    }
  }
  if (headerIdx < 0) {
    return {
      transactions: [],
      source: null,
      rowsRead: 0,
      error: "날짜와 금액 열을 찾지 못했습니다. 은행·카드사에서 내려받은 거래내역 파일이 맞는지 확인해 주세요.",
    };
  }

  const isBank = cols.in !== undefined || cols.out !== undefined || cols.balance !== undefined;
  const source: Source = isBank ? "bank" : "card";
  const seen = new Map<string, number>();
  const transactions: ParsedTransaction[] = [];

  for (const row of rows.slice(headerIdx + 1)) {
    if (!row) continue;
    const date = toDate(row[cols.date!]);
    if (!date) continue; // 합계 줄 등

    let amount = 0;
    let direction: Direction = "out";
    if (cols.in !== undefined || cols.out !== undefined) {
      const inAmt = cols.in !== undefined ? toNumber(row[cols.in]) : 0;
      const outAmt = cols.out !== undefined ? toNumber(row[cols.out]) : 0;
      if (inAmt > 0) {
        amount = inAmt;
        direction = "in";
      } else {
        amount = outAmt;
      }
    } else if (cols.amount !== undefined) {
      amount = toNumber(row[cols.amount]);
      const kind = cols.kind !== undefined ? norm(row[cols.kind]) : "";
      if (isBank && kind.includes("입금")) direction = "in";
      else if (isBank && amount < 0) {
        direction = "out";
        amount = -amount;
      }
      const cancel = [cols.cancel, cols.kind].map((i) => (i !== undefined ? norm(row[i]) : "")).join("");
      if (!isBank && cancel.includes("취소") && amount > 0) amount = -amount;
    }
    // 통장에 찍힌 체크카드 취소 입금은 수입이 아니라 지출을 되돌린 것
    if (isBank && direction === "in" && cols.kind !== undefined && norm(row[cols.kind]).includes("취소")) {
      direction = "out";
      amount = -amount;
    }
    if (amount === 0) continue;
    const time = toTime(row[cols.date!]);

    const description = cols.desc
      .map((i) => String(row[i] ?? "").trim())
      .filter((v, i, arr) => v && arr.findIndex((w) => w.normalize("NFKC") === v.normalize("NFKC")) === i)
      .join(" ");
    const balance = cols.balance !== undefined ? toNumber(row[cols.balance]) : undefined;

    // 같은 파일을 다시 올려도 중복되지 않도록 내용 기반 ID를 만든다.
    const counterparty =
      cols.party.map((i) => String(row[i] ?? "").trim()).find((v) => v && !isGeneric(v)) ?? description;
    const base = [source, sourceName, date, time ?? "", description, amount, direction, balance ?? ""].join("|");
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);

    transactions.push({
      id: `${base}#${n}`,
      date,
      time,
      description: description || "(내용 없음)",
      counterparty: counterparty || "(내용 없음)",
      amount,
      direction,
      balance,
      source,
      sourceName,
    });
  }

  return { transactions, source, rowsRead: transactions.length };
}

/** 시트 상단이나 파일 이름에서 계좌번호를 찾아 계좌 이름으로 쓴다 */
function findAccountNo(wb: XLSX.WorkBook, fileName: string): string | null {
  const re = /(\d{3,6}-\d{2,6}-\d{2,7}(?:-\d{1,3})?)/;
  for (const name of wb.SheetNames) {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[name], { header: 1, raw: false, defval: "" });
    for (const row of rows.slice(0, 15)) {
      for (const cell of row) {
        const text = String(cell);
        if (!/계좌번호|계좌/.test(text)) continue;
        const m = text.match(re);
        if (m) return m[1];
      }
    }
  }
  const m = fileName.match(re);
  return m ? m[1] : null;
}

export async function parseFile(file: File): Promise<ParseResult & { sourceName: string }> {
  const buf = await file.arrayBuffer();
  const fallbackName = file.name.replace(/\.(xlsx?|csv)$/i, "");
  let wb: XLSX.WorkBook;
  try {
    wb = XLSX.read(buf, { type: "array", cellDates: true, codepage: 949 });
  } catch {
    return { transactions: [], source: null, rowsRead: 0, sourceName: fallbackName, error: "파일을 열 수 없습니다. 엑셀(.xlsx, .xls) 또는 CSV 파일인지 확인해 주세요." };
  }
  const accountNo = findAccountNo(wb, file.name);
  // 시트가 여러 개면 거래내역이 있는 첫 시트를 쓴다.
  let last: ParseResult | null = null;
  for (const name of wb.SheetNames) {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[name], { header: 1, raw: true, defval: "" });
    const probe = parseRows(rows, "");
    if (probe.transactions.length === 0) {
      last = probe;
      continue;
    }
    const sourceName = accountNo ? `${probe.source === "card" ? "카드" : "계좌"} ${accountNo}` : fallbackName;
    return { ...parseRows(rows, sourceName), sourceName };
  }
  return { ...(last ?? { transactions: [], source: null, rowsRead: 0, error: "빈 파일입니다." }), sourceName: fallbackName };
}

/** 분류까지 마친 거래로 바꾼다 */
export function toTransactions(parsed: ParsedTransaction[], ctx: ClassifyContext): Transaction[] {
  return parsed.map((p) => {
    const account = classify(p, ctx);
    return { ...p, account, status: account ? "auto" : "review" };
  });
}
