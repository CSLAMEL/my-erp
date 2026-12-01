"use client";

import { downloadCsv } from "@/lib/download";
import { month, monthLabel, won } from "@/lib/format";
import { balanceCheck } from "@/lib/journal";
import type { PageProps } from "./props";
import { Badge, Button, PageTitle, Panel } from "./ui";

export default function Closing({ erp, client, data, period, go }: PageProps) {
  const monthTxs = data.transactions.filter((t) => month(t.date) === period);
  const state = data.closing[period] ?? { reviewed: false, closed: false };
  const review = monthTxs.filter((t) => t.status === "review").length;
  const pending = monthTxs.filter((t) => t.status === "auto").length;
  const sources = new Set(monthTxs.map((t) => t.sourceName));
  const checks = balanceCheck(data.transactions.filter((t) => month(t.date) <= period));
  const balanceOk = checks.every((c) => c.ok);

  const items: { label: string; ok: boolean; detail: string; action?: () => void }[] = [
    { label: "자료 수집", ok: sources.size > 0, detail: sources.size ? `계좌·카드 ${sources.size}개, 거래 ${monthTxs.length}건` : "이번 달 자료가 없습니다", action: () => go("collect") },
    { label: "확인 필요 거래 처리", ok: review === 0, detail: review ? `${review}건 남음` : "모두 분류됨", action: () => go("bookkeeping") },
    { label: "전표 승인", ok: pending === 0 && review === 0, detail: pending ? `승인 대기 ${pending}건` : review ? "확인 필요 거래를 먼저 분류하세요" : "모두 승인됨", action: () => go("bookkeeping") },
    { label: "통장 잔액 확인", ok: balanceOk, detail: checks.length ? (balanceOk ? "빠진 거래 없음" : "잔액이 맞지 않는 계좌가 있습니다") : "잔액 정보가 있는 통장이 없습니다" },
  ];
  const allOk = items.every((i) => i.ok);

  return (
    <div className="space-y-5">
      <PageTitle
        title="월결산 관리"
        sub={`${client.name} · ${monthLabel(period)}`}
        actions={state.closed ? <Badge tone="green">마감됨</Badge> : state.reviewed ? <Badge tone="blue">검토 완료</Badge> : <Badge>진행 중</Badge>}
      />

      <Panel title="결산 체크리스트">
        <ul className="divide-y divide-[#e7eee9]">
          {items.map((i) => (
            <li key={i.label} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div className="flex items-center gap-3">
                <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${i.ok ? "bg-brand-800 text-white" : "bg-amber-100 text-amber-800"}`}>{i.ok ? "✓" : "!"}</span>
                <div>
                  <div className="font-medium">{i.label}</div>
                  <div className="text-xs text-gray-500">{i.detail}</div>
                </div>
              </div>
              {!i.ok && i.action && <Button onClick={i.action}>처리하기</Button>}
            </li>
          ))}
          <li className="flex items-center justify-between gap-2 py-3">
            <label className="flex items-center gap-3">
              <input type="checkbox" className="h-5 w-5" checked={state.reviewed} disabled={state.closed} onChange={(e) => erp.setClosing(client.id, period, { reviewed: e.target.checked })} />
              <div>
                <div className="font-medium">담당자 검토 완료</div>
                <div className="text-xs text-gray-500">전표와 시산표를 직접 확인했으면 체크하세요</div>
              </div>
            </label>
          </li>
        </ul>
        <div className="mt-4 flex flex-wrap gap-2 border-t border-[#e7eee9] pt-4">
          {state.closed ? (
            <Button onClick={() => confirm("마감을 풀까요? 이 달의 거래를 다시 수정할 수 있게 됩니다.") && erp.setClosing(client.id, period, { closed: false })}>마감 해제</Button>
          ) : (
            <Button
              variant="primary"
              disabled={!state.reviewed}
              onClick={() => (allOk || confirm("아직 끝나지 않은 항목이 있습니다. 그래도 마감할까요?")) && erp.setClosing(client.id, period, { closed: true })}
            >
              {monthLabel(period)} 마감
            </Button>
          )}
          <Button onClick={() => downloadCsv(`${client.name}_월결산_${period}.csv`, [["항목", "상태", "내용"], ...items.map((i) => [i.label, i.ok ? "완료" : "미완료", i.detail]), ["담당자 검토", state.reviewed ? "완료" : "미완료", ""], ["마감", state.closed ? "마감" : "미마감", ""]])}>
            체크리스트 CSV
          </Button>
        </div>
        <p className="mt-2 text-xs text-gray-500">마감하면 이 달의 거래는 수정할 수 없고, 새로 올리는 자료에서도 이 달 거래는 제외됩니다.</p>
      </Panel>

      <Panel title="통장 잔액 확인">
        {checks.length === 0 ? (
          <p className="text-sm text-gray-400">잔액 정보가 있는 통장이 없습니다.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {checks.map((c) => (
              <li key={c.sourceName} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-brand-50 px-3 py-2">
                <span>{data.sourceLabels[c.sourceName] || c.sourceName} <span className="text-xs text-gray-400">· {c.count}건</span></span>
                {c.ok ? (
                  <span className="num text-brand-800">통장 잔액 {won(c.actual)} · 일치 ✓</span>
                ) : (
                  <span className="num text-rose-600">통장 {won(c.actual)} / 계산 {won(c.expected)} · 차이 {won(c.actual - c.expected)}</span>
                )}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-xs text-gray-500">첫 거래 직전 잔액에 입출금을 더한 값이 마지막 잔액과 같은지 봅니다. 다르면 중간 기간 자료가 빠졌을 수 있습니다.</p>
      </Panel>
    </div>
  );
}
