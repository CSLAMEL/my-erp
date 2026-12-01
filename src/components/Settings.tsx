"use client";

import { useRef } from "react";
import { downloadText } from "@/lib/download";
import { today } from "@/lib/format";
import type { Erp } from "@/lib/store";
import { Button, PageTitle, Panel } from "./ui";

export default function Settings({ erp }: { erp: Erp }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const txCount = Object.values(erp.data).reduce((s, d) => s + d.transactions.length, 0);

  async function restore(file: File | undefined) {
    if (!file) return;
    try {
      const raw = JSON.parse(await file.text());
      if (!confirm("지금 이 브라우저의 모든 데이터를 백업 파일 내용으로 바꿉니다. 계속할까요?")) return;
      alert(erp.importBackup(raw) ? "복원했습니다." : "이 프로그램의 백업 파일이 아닙니다.");
    } catch {
      alert("파일을 읽을 수 없습니다.");
    }
  }

  return (
    <div className="space-y-5">
      <PageTitle title="환경 설정" />
      <Panel title="데이터 저장 위치">
        <ul className="list-disc space-y-1 pl-5 text-sm text-gray-700">
          <li>모든 데이터는 <b>지금 사용하는 브라우저 안에만</b> 저장되고 서버로 전송되지 않습니다.</li>
          <li>다른 컴퓨터나 다른 브라우저에서는 보이지 않습니다. 브라우저 데이터를 지우면 함께 지워집니다.</li>
          <li>그래서 <b>정기적으로 백업 파일을 내려받아</b> 안전한 곳에 보관하세요.</li>
        </ul>
        <p className="mt-3 text-sm text-gray-500">현재: 업체 {erp.clients.length}곳 · 거래 {txCount.toLocaleString()}건</p>
      </Panel>
      <Panel title="백업과 복원">
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => downloadText(`my-erp-backup-${today()}.json`, JSON.stringify(erp.exportBackup()))}>백업 파일 내려받기</Button>
          <Button onClick={() => fileRef.current?.click()}>백업 파일로 복원</Button>
          <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={(e) => { restore(e.target.files?.[0]); e.target.value = ""; }} />
        </div>
        <p className="mt-2 text-xs text-gray-500">백업 파일에는 고객사 거래내역이 모두 들어 있습니다. 외부에 공유하지 마세요.</p>
      </Panel>
      <Panel title="준비 중인 기능">
        <ul className="list-disc space-y-1 pl-5 text-sm text-gray-600">
          <li>AI 분류·상담 (AI API 연결 필요)</li>
          <li>세금계산서·부가세 신고 자료</li>
          <li>인사급여, 원천세</li>
          <li>로그인과 서버 저장 (여러 기기·여러 담당자)</li>
        </ul>
      </Panel>
    </div>
  );
}
