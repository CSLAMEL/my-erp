import { classify } from "./classify";
import type { Direction, Source, Transaction } from "./types";

// 화면을 미리 볼 수 있는 가짜 데이터 (소형 엔터테인먼트사 가정)
type Row = [day: number, desc: string, amount: number, dir: Direction, src: Source];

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

export function sampleTransactions(): Transaction[] {
  const months = ["2026-08", "2026-09", "2026-10", "2026-11"];
  const out: Transaction[] = [];
  let balance = 32_000_000;
  months.forEach((m, mi) => {
    const rows = [...MONTHLY];
    if (mi === 1) rows.push([22, "OO페스티벌 공연료", 8_000_000, "in", "bank"]);
    if (mi === 2) rows.push([17, "뮤직비디오 제작 선금", 6_500_000, "out", "bank"]);
    rows.sort((a, b) => a[0] - b[0]);
    rows.forEach(([day, desc, base, dir, src], i) => {
      const amount = Math.round((base * (0.85 + ((i * 7 + mi * 13) % 30) / 100)) / 100) * 100;
      if (src === "bank") balance += dir === "in" ? amount : -amount;
      out.push({
        id: `sample|${m}|${i}`,
        date: `${m}-${String(day).padStart(2, "0")}`,
        description: desc,
        amount,
        direction: dir,
        balance: src === "bank" ? balance : undefined,
        source: src,
        sourceName: src === "bank" ? "예시 사업자통장" : "예시 법인카드",
        account: classify({ description: desc, direction: dir }),
        autoClassified: true,
      });
    });
  });
  return out;
}
