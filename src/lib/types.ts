export type Source = "bank" | "card";
export type Direction = "in" | "out";

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:MM:SS (있을 때만)
  description: string; // 적요·거래내용·가맹점명
  amount: number; // 양수. 카드 취소 건만 음수
  direction: Direction; // in = 입금, out = 출금
  balance?: number; // 거래 후 잔액 (은행만)
  source: Source;
  sourceName: string; // 파일 이름 또는 계좌·카드 이름
  account: string; // 계정과목
  autoClassified: boolean; // true = 자동 분류, false = 사용자가 직접 지정
}
