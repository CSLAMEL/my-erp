export type Source = "bank" | "card";
export type Direction = "in" | "out";
export type EntityType = "개인" | "법인";
export type TaxType = "일반과세" | "간이과세" | "면세";

/** 수임업체 */
export interface Client {
  id: string;
  name: string; // 상호
  bizNo: string; // 사업자등록번호
  ceo: string; // 대표자
  entity: EntityType;
  taxType: TaxType;
  industry: string; // 업종
  /** 이 업체의 다른 이름(통장에 찍히는 상호 등). 이 이름과 주고받은 돈은 내 계좌끼리 옮긴 것 */
  aliases: string[];
  memo: string;
  createdAt: string;
}

/**
 * 통장·카드 거래 한 건. 분개는 이 거래와 상대 계정(account)으로 만든다.
 * - 통장 출금: 차변 상대계정 / 대변 보통예금
 * - 통장 입금: 차변 보통예금 / 대변 상대계정
 * - 카드 사용: 차변 상대계정 / 대변 미지급금
 */
export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:MM:SS
  description: string; // 원본 내용 (적요·받는분·메모 등을 합친 것)
  counterparty: string; // 거래처
  amount: number; // 양수. 취소 건만 음수
  direction: Direction;
  balance?: number; // 거래 후 잔액 (통장만)
  source: Source;
  sourceName: string; // 계좌·카드 식별 이름
  account: string; // 상대 계정 코드. "" 이면 미분류
  /** auto = 자동 분류(승인 전), review = 확인 필요, approved = 승인 */
  status: "auto" | "review" | "approved";
}

export interface MonthClosing {
  reviewed: boolean;
  closed: boolean;
}

/** 업체별로 따로 저장하는 데이터 */
export interface ClientData {
  transactions: Transaction[];
  learned: Record<string, string>; // 정규화된 거래처 → 계정 코드
  sourceLabels: Record<string, string>; // sourceName → 표시 이름
  closing: Record<string, MonthClosing>; // YYYY-MM → 마감 상태
}

export const emptyClientData = (): ClientData => ({ transactions: [], learned: {}, sourceLabels: {}, closing: {} });
