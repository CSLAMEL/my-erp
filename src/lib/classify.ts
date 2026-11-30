import type { Direction, Transaction } from "./types";

interface Rule {
  account: string;
  direction: Direction;
  keywords: string[];
}

// 위에 있는 규칙이 먼저 적용된다. 키워드는 대소문자를 구분하지 않는다.
const RULES: Rule[] = [
  // 출금
  { direction: "out", account: "카드대금결제", keywords: ["카드대금", "카드결제", "신한카드", "국민카드", "kb카드", "삼성카드", "현대카드", "롯데카드", "하나카드", "bc카드", "비씨카드", "우리카드", "nh카드", "농협카드"] },
  { direction: "out", account: "차입금·대여금", keywords: ["대여금", "차입금", "대출원금", "원리금"] },
  { direction: "in", account: "차입금·대여금", keywords: ["대여금", "차입금", "대출실행", "대출금"] },
  { direction: "out", account: "4대보험", keywords: ["국민연금", "건강보험", "고용보험", "산재보험", "근로복지공단"] },
  { direction: "out", account: "세금과공과", keywords: ["국세", "지방세", "부가세", "부가가치세", "종합소득세", "원천세", "세무서", "위택스", "홈택스", "자동차세"] },
  { direction: "out", account: "급여", keywords: ["급여", "월급", "상여"] },
  { direction: "out", account: "아티스트정산금", keywords: ["정산", "아티스트"] },
  { direction: "out", account: "외주용역비", keywords: ["용역", "외주", "프리랜서"] },
  { direction: "out", account: "임차료", keywords: ["월세", "임대료", "관리비"] },
  { direction: "out", account: "통신비", keywords: ["skt", "sk텔레콤", "kt ", "lgu", "lg유플러스", "유플러스", "통신요금", "인터넷요금"] },
  { direction: "out", account: "촬영·장비비", keywords: ["스튜디오", "렌탈", "장비", "조명", "카메라"] },
  { direction: "out", account: "의상·분장비", keywords: ["의상", "헤어", "메이크업", "분장", "네일"] },
  { direction: "out", account: "제작비", keywords: ["녹음", "믹싱", "마스터링", "뮤직비디오", "제작"] },
  { direction: "out", account: "광고선전비", keywords: ["광고", "facebook", "페이스북", "meta", "구글애즈", "네이버광고", "인스타"] },
  { direction: "out", account: "지급수수료", keywords: ["수수료", "세무사", "회계", "법무", "노무"] },
  { direction: "out", account: "차량유지비", keywords: ["주유", "sk에너지", "gs칼텍스", "s-oil", "에쓰오일", "현대오일뱅크", "석유", "주유소", "충전소", "세차", "정비"] },
  { direction: "out", account: "여비교통비", keywords: ["택시", "카카오t", "ktx", "코레일", "srt", "항공", "대한항공", "아시아나", "고속버스", "주차", "하이패스", "톨게이트"] },
  { direction: "out", account: "접대비", keywords: ["접대", "선물", "플라워", "꽃집"] },
  { direction: "out", account: "복리후생비", keywords: ["식당", "김밥", "커피", "카페", "스타벅스", "이디야", "투썸", "메가커피", "컴포즈", "배달의민족", "쿠팡이츠", "요기요", "편의점", "gs25", "지에스25", "cu ", "씨유", "세븐일레븐", "이마트24", "국밥", "설렁탕", "감자탕", "해장국", "집밥", "분식", "치킨", "피자", "갈비", "고기", "냉면", "칼국수", "짬뽕", "반점", "식육", "한식", "뷔페", "순두부", "해물", "횟집", "수산", "찌개", "백반", "베이커리", "파리바게뜨", "뚜레쥬르"] },
  { direction: "out", account: "소모품비", keywords: ["다이소", "쿠팡", "오피스", "문구", "이마트", "홈플러스"] },
  // 입금
  { direction: "in", account: "음원·저작권수입", keywords: ["저작권", "음저협", "함저협", "komca", "음원", "멜론", "지니뮤직", "플로", "벅스", "youtube", "유튜브"] },
  { direction: "in", account: "출연료수입", keywords: ["출연료", "출연"] },
  { direction: "in", account: "공연수입", keywords: ["공연", "티켓", "인터파크", "예스24", "멜론티켓"] },
  { direction: "in", account: "광고·협찬수입", keywords: ["광고", "협찬", "cf", "모델료"] },
  { direction: "in", account: "매니지먼트수입", keywords: ["매니지먼트", "에이전시"] },
];

/** 같은 적요끼리 묶기 위한 정규화: 공백·기호 제거, 소문자 */
export function normalizeDescription(s: string): string {
  // NFKC: 전각 문자 "（주）" 와 "(주)" 를 같게 본다
  return s.normalize("NFKC").toLowerCase().replace(/[\s()\-_.,*]|주식회사|유한회사/g, "");
}

/** 사용자가 직접 고친 분류: 정규화된 적요 → 계정과목 */
export type LearnedRules = Record<string, string>;

export interface ClassifyContext {
  learned?: LearnedRules;
  /** 우리 회사·대표자 이름. 이 이름과 주고받은 돈은 내 계좌끼리 옮긴 것(내부이체)으로 본다 */
  ownNames?: string[];
}

export function classify(t: Pick<Transaction, "description" | "direction">, ctx: ClassifyContext = {}): string {
  const key = normalizeDescription(t.description);
  if (ctx.learned?.[key]) return ctx.learned[key];
  const own = (ctx.ownNames ?? []).map(normalizeDescription).filter((n) => n.length >= 2);
  if (own.some((n) => key.includes(n))) return "내부이체";
  const text = ` ${t.description.normalize("NFKC").toLowerCase()} `;
  for (const rule of RULES) {
    if (rule.direction !== t.direction) continue;
    if (rule.keywords.some((k) => text.includes(k))) return rule.account;
  }
  return t.direction === "in" ? "기타수입" : "미분류";
}
