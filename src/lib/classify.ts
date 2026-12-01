import type { Client, Direction, Transaction } from "./types";

interface Rule {
  code: string;
  direction: Direction;
  keywords: string[];
}

// 위에 있는 규칙이 먼저 적용된다. 키워드는 대소문자를 구분하지 않는다.
const RULES: Rule[] = [
  // 출금
  { direction: "out", code: "253", keywords: ["카드대금", "카드결제", "신한카드", "국민카드", "kb카드", "삼성카드", "현대카드", "롯데카드", "하나카드", "bc카드", "비씨카드", "우리카드", "nh카드", "농협카드"] },
  { direction: "out", code: "260", keywords: ["대여금상환", "차입금상환", "대출원금", "원리금"] },
  { direction: "out", code: "114", keywords: ["대여금", "대여"] },
  { direction: "out", code: "931", keywords: ["대출이자", "이자"] },
  { direction: "out", code: "817", keywords: ["국민연금", "국세", "지방세", "부가세", "부가가치세", "종합소득세", "원천세", "세무서", "위택스", "홈택스", "자동차세"] },
  { direction: "out", code: "811", keywords: ["건강보험", "고용보험", "산재보험", "근로복지공단"] },
  { direction: "out", code: "802", keywords: ["급여", "월급", "상여"] },
  { direction: "out", code: "845", keywords: ["용역", "외주", "프리랜서", "정산", "아티스트"] },
  { direction: "out", code: "819", keywords: ["월세", "임대료", "관리비", "스튜디오", "렌탈", "대관"] },
  { direction: "out", code: "814", keywords: ["skt", "sk텔레콤", "kt ", "lgu", "lg유플러스", "유플러스", "통신요금", "인터넷요금"] },
  { direction: "out", code: "815", keywords: ["한국전력", "전기요금", "도시가스", "수도요금"] },
  { direction: "out", code: "821", keywords: ["보험료", "화재보험", "자동차보험", "손해보험"] },
  { direction: "out", code: "846", keywords: ["녹음", "믹싱", "마스터링", "뮤직비디오", "제작"] },
  { direction: "out", code: "833", keywords: ["광고", "facebook", "페이스북", "meta", "구글애즈", "네이버광고", "인스타"] },
  { direction: "out", code: "831", keywords: ["수수료", "세무사", "회계", "법무", "노무"] },
  { direction: "out", code: "822", keywords: ["주유", "sk에너지", "gs칼텍스", "s-oil", "에쓰오일", "현대오일뱅크", "석유", "주유소", "충전소", "세차", "정비"] },
  { direction: "out", code: "812", keywords: ["택시", "카카오t", "ktx", "코레일", "srt", "항공", "대한항공", "아시아나", "고속버스", "주차", "하이패스", "톨게이트"] },
  { direction: "out", code: "813", keywords: ["접대", "선물", "플라워", "꽃집"] },
  { direction: "out", code: "811", keywords: ["식당", "김밥", "커피", "카페", "스타벅스", "이디야", "투썸", "메가커피", "컴포즈", "배달의민족", "쿠팡이츠", "요기요", "편의점", "gs25", "지에스25", "cu ", "씨유", "세븐일레븐", "이마트24", "국밥", "설렁탕", "감자탕", "해장국", "집밥", "분식", "치킨", "피자", "갈비", "고기", "냉면", "칼국수", "짬뽕", "반점", "식육", "한식", "뷔페", "순두부", "해물", "횟집", "수산", "찌개", "백반", "베이커리", "파리바게뜨", "뚜레쥬르"] },
  { direction: "out", code: "830", keywords: ["다이소", "쿠팡", "오피스", "문구", "이마트", "홈플러스", "의상", "헤어", "메이크업", "분장"] },
  // 입금
  { direction: "in", code: "114", keywords: ["대여금회수"] },
  { direction: "in", code: "260", keywords: ["대출실행", "대출금", "차입"] },
  { direction: "in", code: "901", keywords: ["이자", "결산"] },
  { direction: "in", code: "259", keywords: ["선급금", "선수금", "계약금"] },
  { direction: "in", code: "410", keywords: ["저작권", "음저협", "함저협", "komca", "음원", "멜론", "지니뮤직", "youtube", "유튜브", "출연료", "출연", "공연", "티켓", "모델료", "협찬", "광고", "매니지먼트"] },
];

/** 같은 거래처끼리 묶기 위한 정규화: 전각 문자 통일, 공백·기호·법인 표기 제거, 소문자 */
export function normalizeName(s: string): string {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/주식회사|유한회사|\(주\)|\(유\)|㈜/g, "")
    .replace(/[\s()\-_.,*]/g, "");
}

export interface ClassifyContext {
  learned?: Record<string, string>;
  client?: Pick<Client, "name" | "ceo" | "entity" | "aliases">;
}

/** 상대 계정 코드를 고른다. 모르면 "" */
export function classify(t: Pick<Transaction, "description" | "counterparty" | "direction" | "source">, ctx: ClassifyContext = {}): string {
  const key = normalizeName(t.counterparty);
  const learned = ctx.learned?.[`${t.direction}:${key}`];
  if (learned) return learned;

  if (t.source === "bank" && ctx.client) {
    const all = normalizeName(t.description);
    const own = [ctx.client.name, ...ctx.client.aliases].map(normalizeName).filter((n) => n.length >= 2);
    // 같은 업체 명의 계좌끼리 옮긴 돈
    if (own.some((n) => all.includes(n))) return "103";
    // 대표자와 주고받은 돈: 개인사업자는 인출금, 법인은 가지급금·가수금
    const ceo = normalizeName(ctx.client.ceo);
    if (ceo.length >= 2 && key === ceo) {
      if (ctx.client.entity === "개인") return "338";
      return t.direction === "out" ? "134" : "257";
    }
  }

  const text = ` ${t.description.normalize("NFKC").toLowerCase()} `;
  for (const rule of RULES) {
    if (rule.direction !== t.direction) continue;
    if (rule.keywords.some((k) => text.includes(k))) return rule.code;
  }
  return "";
}

export const learnKey = (t: Pick<Transaction, "direction" | "counterparty">) => `${t.direction}:${normalizeName(t.counterparty)}`;
