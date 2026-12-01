"use client";

import { useState } from "react";
import { month, monthLabel } from "@/lib/format";
import type { Erp } from "@/lib/store";
import ClientForm, { blankClient } from "./ClientForm";
import { Badge, Button, Empty, PageTitle, Panel, tdCls, thCls } from "./ui";

export default function ClientsOverview({ erp, period, open }: { erp: Erp; period: string; open: (id: string) => void }) {
  const [adding, setAdding] = useState(erp.clients.length === 0);

  const rows = erp.clients.map((c) => {
    const d = erp.data[c.id];
    const txs = (d?.transactions ?? []).filter((t) => month(t.date) === period);
    return {
      c,
      total: txs.length,
      review: txs.filter((t) => t.status === "review").length,
      pending: txs.filter((t) => t.status === "auto").length,
      closing: d?.closing[period],
    };
  });

  return (
    <div className="space-y-5">
      <PageTitle
        title="수임업체 현황"
        sub={`${monthLabel(period)} 기준 · 업체 ${erp.clients.length}곳`}
        actions={
          <>
            <Button onClick={() => open(erp.addSampleClient())}>예시 업체 추가</Button>
            <Button variant="primary" onClick={() => setAdding(true)}>+ 업체 등록</Button>
          </>
        }
      />

      {adding && (
        <Panel title="새 업체 등록">
          <ClientForm
            initial={blankClient}
            submitLabel="등록"
            onCancel={erp.clients.length ? () => setAdding(false) : undefined}
            onSubmit={(f) => {
              const id = erp.addClient(f);
              setAdding(false);
              open(id);
            }}
          />
        </Panel>
      )}

      <Panel className="overflow-x-auto p-0">
        {rows.length === 0 ? (
          <Empty>등록된 업체가 없습니다. 업체를 등록하거나 예시 업체로 둘러보세요.</Empty>
        ) : (
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr>
                {["상호", "사업자번호", "구분", "당월 거래", "확인 필요", "승인 대기", "결산 상태", ""].map((h) => (
                  <th key={h} className={thCls}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ c, total, review, pending, closing }) => (
                <tr key={c.id} className="hover:bg-brand-50/60">
                  <td className={`${tdCls} font-medium`}>
                    <button className="text-left hover:underline" onClick={() => open(c.id)}>{c.name}</button>
                    {c.industry && <div className="text-xs font-normal text-gray-400">{c.industry}</div>}
                  </td>
                  <td className={`${tdCls} num text-gray-600`}>{c.bizNo || "-"}</td>
                  <td className={`${tdCls} text-xs text-gray-600`}>{c.entity} · {c.taxType}</td>
                  <td className={`${tdCls} num`}>{total ? `${total}건` : <span className="text-gray-400">자료 없음</span>}</td>
                  <td className={tdCls}>{review ? <Badge tone="amber">{review}건</Badge> : <span className="text-gray-300">-</span>}</td>
                  <td className={tdCls}>{pending ? <Badge tone="blue">{pending}건</Badge> : <span className="text-gray-300">-</span>}</td>
                  <td className={tdCls}>
                    {closing?.closed ? <Badge tone="green">마감</Badge> : closing?.reviewed ? <Badge tone="blue">검토 완료</Badge> : total ? <Badge>진행 중</Badge> : <Badge>미시작</Badge>}
                  </td>
                  <td className={`${tdCls} text-right`}>
                    <Button onClick={() => open(c.id)}>열기</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}
