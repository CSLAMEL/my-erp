import { toTransactions } from "./parse";
import type { Client, ClientData, Direction, Source } from "./types";
import { emptyClientData } from "./types";

// 화면을 미리 볼 수 있는 가상 업체 (소형 엔터테인먼트사)
type Row = [day: number, party: string, amount: number, dir: Direction, src: Source];

const MONTHLY: Row[] = [
  [3, "한국음악저작권협회", 1_850_000, "in", "bank"],
  [5, "(주)에이스광고 모델료", 12_000_000, "in", "bank"],
  [8, "KBS 출연료", 3_300_000, "in", "bank"],
  [10, "급여 김민지", 2_800_000, "out", "bank"],
  [10, "급여 박서준", 3_100_000, "out", "bank"],
  [10, "국민연금공단", 520_000, "out", "bank"],
  [10, "국민건강보험공단", 610_000, "out", "bank"],
  [12, "사무실 월세", 1_500_000, "out", "bank"],
  [14, "신한카드 카드대금", 2_480_000, "out", "bank"],
  [15, "아티스트 정산 이하늘", 4_200_000, "out", "bank"],
  [18, "멜론 음원 정산", 920_000, "in", "bank"],
  [20, "프리랜서 용역 최영상", 1_200_000, "out", "bank"],
  [25, "세무사 기장 수수료", 330_000, "out", "bank"],
  [2, "스타벅스 강남점", 18_500, "out", "card"],
  [4, "카카오T 택시", 23_400, "out", "card"],
  [6, "블루스튜디오 촬영 대관", 650_000, "out", "card"],
  [9, "GS칼텍스 주유", 85_000, "out", "card"],
  [11, "헤어앤메이크업 청담", 280_000, "out", "card"],
  [13, "쿠팡 사무용품", 64_300, "out", "card"],
  [16, "SKT 통신요금", 98_000, "out", "card"],
  [19, "한우명가 저녁식사", 420_000, "out", "card"],
  [21, "메타 인스타 광고", 300_000, "out", "card"],
  [23, "KTX 코레일 부산", 119_600, "out", "card"],
  [27, "한빛상사", 450_000, "out", "card"],
];

export function sampleClient(id: string): { client: Client; data: ClientData } {
  const client: Client = {
    id,
    name: "가상엔터 (예시)",
    bizNo: "000-00-00000",
    ceo: "홍길동",
    entity: "법인",
    taxType: "일반과세",
    industry: "엔터테인먼트",
    aliases: [],
    memo: "화면 확인용 가상 업체입니다.",
    createdAt: new Date().toISOString(),
  };
  const now = new Date();
  const months = [3, 2, 1, 0].map((back) => {
    const d = new Date(now.getFullYear(), now.getMonth() - back, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
  let balance = 32_000_000;
  const parsed = months.flatMap((m, mi) => {
    const rows = [...MONTHLY];
    if (mi === 1) rows.push([22, "OO페스티벌 공연료", 8_000_000, "in", "bank"]);
    if (mi === 2) rows.push([17, "뮤직비디오 제작 선금", 6_500_000, "out", "bank"]);
    rows.sort((a, b) => a[0] - b[0]);
    return rows.map(([day, party, base, dir, src], i) => {
      const amount = Math.round((base * (0.85 + ((i * 7 + mi * 13) % 30) / 100)) / 100) * 100;
      if (src === "bank") balance += dir === "in" ? amount : -amount;
      return {
        id: `sample|${m}|${i}`,
        date: `${m}-${String(day).padStart(2, "0")}`,
        time: `${String(9 + (i % 9)).padStart(2, "0")}:00:00`,
        description: party,
        counterparty: party,
        amount,
        direction: dir,
        balance: src === "bank" ? balance : undefined,
        source: src,
        sourceName: src === "bank" ? "계좌 000-000000-00-000" : "카드 0000",
      };
    });
  });
  const data = emptyClientData();
  // 지난달까지는 승인된 상태, 이번 달은 검토 전 상태로 둔다
  data.transactions = toTransactions(parsed, { client }).map((t) =>
    t.status === "auto" && !t.date.startsWith(months[3]) ? { ...t, status: "approved" as const } : t,
  );
  data.sourceLabels = { "계좌 000-000000-00-000": "예시은행 사업자통장", "카드 0000": "예시 법인카드" };
  return { client, data };
}
