"use client";

import { useState } from "react";
import { parseFile } from "@/lib/parse";
import type { ClassifyContext } from "@/lib/classify";
import type { Transaction } from "@/lib/types";

export default function Upload({
  ctx,
  ownNames,
  onChangeOwnNames,
  onImport,
  onLoadSample,
  onClear,
  hasData,
}: {
  ctx: ClassifyContext;
  ownNames: string[];
  onChangeOwnNames: (names: string[]) => void;
  onImport: (txs: Transaction[]) => number;
  onLoadSample: () => void;
  onClear: () => void;
  hasData: boolean;
}) {
  const [messages, setMessages] = useState<{ ok: boolean; text: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [namesText, setNamesText] = useState(ownNames.join(", "));

  async function handle(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    const out: { ok: boolean; text: string }[] = [];
    for (const f of Array.from(files)) {
      const r = await parseFile(f, ctx);
      if (r.error || r.transactions.length === 0) {
        out.push({ ok: false, text: `${f.name}: ${r.error ?? "읽을 수 있는 거래가 없습니다."}` });
      } else {
        const added = onImport(r.transactions);
        const kind = r.source === "bank" ? "통장" : "카드";
        const dup = r.transactions.length - added;
        out.push({ ok: true, text: `${f.name}: ${kind} 거래 ${r.transactions.length}건 읽음, ${added}건 추가${dup ? ` (이미 있던 ${dup}건 제외)` : ""}` });
      }
    }
    setMessages(out);
    setBusy(false);
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <label className="block text-sm font-semibold" htmlFor="own-names">우리 회사·대표자 이름</label>
        <p className="mt-1 text-xs text-gray-500">
          이 이름과 주고받은 돈은 내 계좌끼리 옮긴 것으로 보고 수입·지출에서 뺍니다. 여러 개는 쉼표로 구분하세요.
        </p>
        <div className="mt-2 flex gap-2">
          <input
            id="own-names"
            className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-1.5 text-sm"
            placeholder="예: 코리아엔터(주), 홍길동"
            value={namesText}
            onChange={(e) => setNamesText(e.target.value)}
          />
          <button
            onClick={() => onChangeOwnNames(namesText.split(",").map((s) => s.trim()).filter(Boolean))}
            className="shrink-0 rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white hover:bg-gray-700"
          >
            저장
          </button>
        </div>
      </div>

      <label
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); handle(e.dataTransfer.files); }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-14 text-center transition ${drag ? "border-blue-500 bg-blue-50" : "border-gray-300 bg-white hover:bg-gray-50"}`}
      >
        <input type="file" accept=".xlsx,.xls,.csv" multiple className="hidden" onChange={(e) => { handle(e.target.files); e.target.value = ""; }} />
        <div className="text-base font-semibold">{busy ? "읽는 중..." : "은행·카드 거래내역 엑셀 파일을 여기에 끌어다 놓으세요"}</div>
        <div className="mt-1 text-sm text-gray-500">또는 눌러서 파일 선택 · .xlsx .xls .csv · 여러 개 가능</div>
      </label>

      {messages.length > 0 && (
        <ul className="space-y-1.5">
          {messages.map((m, i) => (
            <li key={i} className={`rounded-md px-3 py-2 text-sm ${m.ok ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}>{m.text}</li>
          ))}
        </ul>
      )}

      <div className="rounded-xl border border-gray-200 bg-white p-5 text-sm leading-relaxed text-gray-700">
        <h3 className="mb-2 font-semibold text-gray-900">파일 받는 법</h3>
        <ul className="list-disc space-y-1 pl-5">
          <li><b>은행</b>: 인터넷뱅킹 → 조회 → 거래내역조회 → 기간 선택 → <b>엑셀 저장</b></li>
          <li><b>카드</b>: 카드사 홈페이지 → 이용내역 조회 → <b>엑셀 다운로드</b></li>
          <li>같은 파일을 두 번 올려도 거래가 중복되지 않습니다.</li>
        </ul>
        <p className="mt-3 text-xs text-gray-500">
          올린 파일은 서버로 전송되지 않고 지금 쓰는 브라우저 안에만 저장됩니다. 다른 컴퓨터에서는 보이지 않아요.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button onClick={onLoadSample} className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm hover:bg-gray-50">
          예시 데이터로 둘러보기
        </button>
        {hasData && (
          <button
            onClick={() => { if (confirm("저장된 거래를 모두 지울까요? 되돌릴 수 없습니다.")) onClear(); }}
            className="rounded-md border border-rose-200 bg-white px-3 py-1.5 text-sm text-rose-600 hover:bg-rose-50"
          >
            모든 데이터 지우기
          </button>
        )}
      </div>
    </div>
  );
}
