// 계정과목표. 코드는 국내 세무 프로그램에서 흔히 쓰는 체계를 참고했다.
// 900번대 이하 표준 코드 외에 * 표시한 항목은 이 프로그램에서 정한 코드이므로,
// 다른 세무 프로그램으로 옮길 때는 그 프로그램의 코드에 맞춰 바꿔야 한다.
export type AccountGroup = "자산" | "부채" | "자본" | "수익" | "비용";

export interface Account {
  code: string;
  name: string;
  group: AccountGroup;
  custom?: boolean;
}

export const ACCOUNTS: Account[] = [
  { code: "101", name: "현금", group: "자산" },
  { code: "103", name: "보통예금", group: "자산" },
  { code: "108", name: "외상매출금", group: "자산" },
  { code: "114", name: "단기대여금", group: "자산" },
  { code: "120", name: "미수금", group: "자산" },
  { code: "131", name: "선급금", group: "자산" },
  { code: "134", name: "가지급금", group: "자산" },
  { code: "135", name: "부가세대급금", group: "자산" },
  { code: "251", name: "외상매입금", group: "부채" },
  { code: "253", name: "미지급금", group: "부채" },
  { code: "254", name: "예수금", group: "부채" },
  { code: "255", name: "부가세예수금", group: "부채" },
  { code: "257", name: "가수금", group: "부채" },
  { code: "259", name: "선수금", group: "부채" },
  { code: "260", name: "단기차입금", group: "부채" },
  { code: "331", name: "자본금", group: "자본" },
  { code: "338", name: "인출금", group: "자본" },
  { code: "401", name: "상품매출", group: "수익" },
  { code: "404", name: "제품매출", group: "수익" },
  { code: "410", name: "용역매출", group: "수익", custom: true },
  { code: "901", name: "이자수익", group: "수익" },
  { code: "930", name: "잡이익", group: "수익" },
  { code: "802", name: "직원급여", group: "비용" },
  { code: "811", name: "복리후생비", group: "비용" },
  { code: "812", name: "여비교통비", group: "비용" },
  { code: "813", name: "기업업무추진비", group: "비용" },
  { code: "814", name: "통신비", group: "비용" },
  { code: "815", name: "수도광열비", group: "비용" },
  { code: "817", name: "세금과공과", group: "비용" },
  { code: "819", name: "지급임차료", group: "비용" },
  { code: "821", name: "보험료", group: "비용" },
  { code: "822", name: "차량유지비", group: "비용" },
  { code: "830", name: "소모품비", group: "비용" },
  { code: "831", name: "지급수수료", group: "비용" },
  { code: "833", name: "광고선전비", group: "비용" },
  { code: "845", name: "외주용역비", group: "비용", custom: true },
  { code: "846", name: "제작비", group: "비용", custom: true },
  { code: "931", name: "이자비용", group: "비용" },
  { code: "960", name: "잡손실", group: "비용" },
];

const BY_CODE = new Map(ACCOUNTS.map((a) => [a.code, a]));

export const account = (code: string) => BY_CODE.get(code);
export const accountName = (code: string) => (code ? (BY_CODE.get(code)?.name ?? code) : "미분류");
export const accountLabel = (code: string) => (code ? `${code} ${accountName(code)}` : "미분류");

/** 통장·카드 자체를 나타내는 계정 */
export const SOURCE_ACCOUNT = { bank: "103", card: "253" } as const;

/** 차변에 남는 게 정상인 계정인지 */
export const isDebitNormal = (code: string) => {
  const g = BY_CODE.get(code)?.group;
  return g === "자산" || g === "비용";
};
