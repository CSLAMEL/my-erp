import type { Transaction } from "./types";
import type { LearnedRules } from "./classify";

// 1단계에서는 서버 없이 이 브라우저(localStorage)에만 저장한다.
const TX_KEY = "myerp.transactions.v1";
const RULE_KEY = "myerp.learned.v1";

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 저장 공간이 없거나 사생활 보호 모드: 화면에는 남아 있으므로 무시
  }
}

export const loadTransactions = () => load<Transaction[]>(TX_KEY, []);
export const saveTransactions = (t: Transaction[]) => save(TX_KEY, t);
export const loadLearned = () => load<LearnedRules>(RULE_KEY, {});
export const saveLearned = (r: LearnedRules) => save(RULE_KEY, r);

const OWN_KEY = "myerp.ownNames.v1";
export const loadOwnNames = () => load<string[]>(OWN_KEY, []);
export const saveOwnNames = (n: string[]) => save(OWN_KEY, n);
