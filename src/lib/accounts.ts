// 계정과목 목록. kind 가 "transfer" 인 항목은 손익 계산에서 빠진다.
export type AccountKind = "income" | "expense" | "transfer";

export const ACCOUNTS: { name: string; kind: AccountKind }[] = [
  { name: "출연료수입", kind: "income" },
  { name: "공연수입", kind: "income" },
  { name: "음원·저작권수입", kind: "income" },
  { name: "광고·협찬수입", kind: "income" },
  { name: "매니지먼트수입", kind: "income" },
  { name: "기타수입", kind: "income" },
  { name: "아티스트정산금", kind: "expense" },
  { name: "외주용역비", kind: "expense" },
  { name: "급여", kind: "expense" },
  { name: "4대보험", kind: "expense" },
  { name: "제작비", kind: "expense" },
  { name: "촬영·장비비", kind: "expense" },
  { name: "의상·분장비", kind: "expense" },
  { name: "광고선전비", kind: "expense" },
  { name: "임차료", kind: "expense" },
  { name: "여비교통비", kind: "expense" },
  { name: "차량유지비", kind: "expense" },
  { name: "복리후생비", kind: "expense" },
  { name: "접대비", kind: "expense" },
  { name: "통신비", kind: "expense" },
  { name: "지급수수료", kind: "expense" },
  { name: "소모품비", kind: "expense" },
  { name: "세금과공과", kind: "expense" },
  { name: "미분류", kind: "expense" },
  { name: "카드대금결제", kind: "transfer" },
  { name: "내부이체", kind: "transfer" },
  { name: "차입금·대여금", kind: "transfer" },
];

const KIND = new Map(ACCOUNTS.map((a) => [a.name, a.kind]));

export function accountKind(name: string): AccountKind {
  return KIND.get(name) ?? "expense";
}
