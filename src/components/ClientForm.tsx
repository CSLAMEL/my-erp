"use client";

import { useState } from "react";
import { formatBizNo } from "@/lib/format";
import type { Client, EntityType, TaxType } from "@/lib/types";
import { Button, inputCls } from "./ui";

export type ClientFields = Omit<Client, "id" | "createdAt">;

export const blankClient: ClientFields = {
  name: "",
  bizNo: "",
  ceo: "",
  entity: "개인",
  taxType: "일반과세",
  industry: "",
  aliases: [],
  memo: "",
};

export default function ClientForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial: ClientFields;
  submitLabel: string;
  onSubmit: (c: ClientFields) => void;
  onCancel?: () => void;
}) {
  const [f, setF] = useState(initial);
  const [aliases, setAliases] = useState(initial.aliases.join(", "));
  const set = <K extends keyof ClientFields>(k: K, v: ClientFields[K]) => setF((p) => ({ ...p, [k]: v }));

  return (
    <form
      className="grid gap-4 md:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!f.name.trim()) return;
        onSubmit({ ...f, name: f.name.trim(), aliases: aliases.split(",").map((s) => s.trim()).filter(Boolean) });
      }}
    >
      <Field label="상호 *">
        <input className={inputCls} required value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="예: 코스모스엔터(주)" />
      </Field>
      <Field label="사업자등록번호">
        <input className={inputCls} inputMode="numeric" value={f.bizNo} onChange={(e) => set("bizNo", formatBizNo(e.target.value))} placeholder="000-00-00000" />
      </Field>
      <Field label="대표자" hint="대표자와 주고받은 돈은 개인사업자면 인출금, 법인이면 가지급금·가수금으로 분류합니다.">
        <input className={inputCls} value={f.ceo} onChange={(e) => set("ceo", e.target.value)} />
      </Field>
      <Field label="업종">
        <input className={inputCls} value={f.industry} onChange={(e) => set("industry", e.target.value)} placeholder="예: 엔터테인먼트, 건설" />
      </Field>
      <Field label="사업자 구분">
        <select className={inputCls} value={f.entity} onChange={(e) => set("entity", e.target.value as EntityType)}>
          <option>개인</option>
          <option>법인</option>
        </select>
      </Field>
      <Field label="과세 유형">
        <select className={inputCls} value={f.taxType} onChange={(e) => set("taxType", e.target.value as TaxType)}>
          <option>일반과세</option>
          <option>간이과세</option>
          <option>면세</option>
        </select>
      </Field>
      <Field label="통장에 찍히는 다른 이름" hint="이 이름과 주고받은 돈은 같은 업체 계좌끼리 옮긴 것(보통예금 대체)으로 봅니다. 쉼표로 구분.">
        <input className={inputCls} value={aliases} onChange={(e) => setAliases(e.target.value)} placeholder="예: 코스모스엔터, 코스모스" />
      </Field>
      <Field label="메모">
        <input className={inputCls} value={f.memo} onChange={(e) => set("memo", e.target.value)} />
      </Field>
      <div className="flex gap-2 md:col-span-2">
        <Button type="submit" variant="primary">{submitLabel}</Button>
        {onCancel && <Button onClick={onCancel}>취소</Button>}
      </div>
    </form>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">{label}</span>
      {children}
      {hint && <span className="text-xs text-gray-500">{hint}</span>}
    </label>
  );
}
