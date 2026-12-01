"use client";

import { useMemo, useState } from "react";
import { won } from "@/lib/format";
import { latestBalances } from "@/lib/journal";
import { parseFile } from "@/lib/parse";
import type { PageProps } from "./props";
import { Button, inputCls, PageTitle, Panel, tdCls, thCls } from "./ui";

export default function Collect({ erp, client, data }: PageProps) {
  const [messages, setMessages] = useState<{ ok: boolean; text: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);

  async function handle(files: FileList | null) {
    if (!files?.length) return;
    const list = Array.from(files);
    setBusy(true);
    const out: { ok: boolean; text: string }[] = [];
    for (const f of list) {
      const r = await parseFile(f);
      if (r.error || r.transactions.length === 0) {
        out.push({ ok: false, text: `${f.name}: ${r.error ?? "읽을 수 있는 거래가 없습니다."}` });
        continue;
      }
      const res = erp.importParsed(client.id, r.transactions);
      const kind = r.source === "bank" ? "통장" : "카드";
      const extra = [res.duplicate && `이미 있던 ${res.duplicate}건 제외`, res.closed && `마감된 달 ${res.closed}건 제외`].filter(Boolean).join(", ");
      out.push({ ok: true, text: `${f.name} → ${r.sourceName}: ${kind} 거래 ${r.transactions.length}건 중 ${res.added}건 추가${extra ? ` (${extra})` : ""}` });
    }
    setMessages(out);
    setBusy(false);
  }

  const sources = useMemo(() => {
    const map = new Map<string, { kind: string; count: number; from: string; to: string }>();
    for (const t of data.transactions) {
      const s = map.get(t.sourceName) ?? { kind: t.source === "bank" ? "통장" : "카드", count: 0, from: t.date, to: t.date };
      s.count++;
      if (t.date < s.from) s.from = t.date;
      if (t.date > s.to) s.to = t.date;
      map.set(t.sourceName, s);
    }
    const bal = new Map(latestBalances(data.transactions).map((b) => [b.sourceName, b.balance]));
    return [...map.entries()].map(([name, s]) => ({ name, ...s, balance: bal.get(name) }));
  }, [data.transactions]);

  return (
    <div className="space-y-5">
      <PageTitle title="자료 수집" sub={`${client.name} · 통장·카드 거래내역 엑셀을 올리면 자동으로 분류합니다`} />

      <label
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); handle(e.dataTransfer.files); }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition ${drag ? "border-brand-700 bg-brand-100" : "border-[#c9d6cf] bg-white hover:bg-brand-50"}`}
      >
        <input type="file" accept=".xlsx,.xls,.csv" multiple className="hidden" onChange={(e) => { handle(e.target.files); e.target.value = ""; }} />
        <div className="text-base font-semibold">{busy ? "읽는 중..." : "통장·카드 거래내역 엑셀 파일을 끌어다 놓으세요"}</div>
        <div className="mt-1 text-sm text-gray-500">또는 눌러서 선택 · .xlsx .xls .csv · 여러 개 가능 · 같은 파일을 다시 올려도 중복되지 않습니다</div>
      </label>

      {messages.length > 0 && (
        <ul className="space-y-1.5">
          {messages.map((m, i) => (
            <li key={i} className={`rounded-lg px-3 py-2 text-sm ${m.ok ? "bg-brand-100 text-brand-900" : "bg-rose-50 text-rose-800"}`}>{m.text}</li>
          ))}
        </ul>
      )}

      <Panel title="등록된 계좌·카드" className="overflow-x-auto">
        {sources.length === 0 ? (
          <p className="text-sm text-gray-400">아직 올린 자료가 없습니다.</p>
        ) : (
          <table className="w-full min-w-[680px] text-sm">
            <thead>
              <tr>{["구분", "식별", "표시 이름", "거래", "기간", "최근 잔액", ""].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {sources.map((s) => (
                <tr key={s.name}>
                  <td className={tdCls}>{s.kind}</td>
                  <td className={`${tdCls} num text-xs text-gray-500`}>{s.name}</td>
                  <td className={tdCls}>
                    <input
                      className={`${inputCls} w-44`}
                      defaultValue={data.sourceLabels[s.name] ?? ""}
                      placeholder="예: 기업은행 운영계좌"
                      onBlur={(e) => erp.setSourceLabel(client.id, s.name, e.target.value.trim())}
                    />
                  </td>
                  <td className={`${tdCls} num`}>{s.count}건</td>
                  <td className={`${tdCls} num text-xs text-gray-600`}>{s.from} ~ {s.to}</td>
                  <td className={`${tdCls} num`}>{s.balance === undefined ? "-" : won(s.balance)}</td>
                  <td className={`${tdCls} text-right`}>
                    <Button
                      variant="danger"
                      onClick={() => confirm(`${s.name}의 거래를 모두 지울까요? (마감된 달은 남습니다)`) && erp.deleteSource(client.id, s.name)}
                    >
                      삭제
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <Panel title="파일 받는 법">
        <ul className="list-disc space-y-1 pl-5 text-sm text-gray-700">
          <li><b>은행</b>: 인터넷뱅킹 → 조회 → 거래내역조회 → 기간 선택 → 엑셀 저장 (국민·신한·기업은행 양식 확인됨)</li>
          <li><b>카드</b>: 카드사 홈페이지 → 이용내역 조회 → 엑셀 다운로드</li>
          <li>계좌번호는 파일 상단이나 파일 이름에서 자동으로 찾습니다.</li>
        </ul>
      </Panel>
    </div>
  );
}
