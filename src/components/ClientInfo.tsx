"use client";

import ClientForm from "./ClientForm";
import type { PageProps } from "./props";
import { Button, PageTitle, Panel } from "./ui";

export default function ClientInfo({ erp, client, data, go }: PageProps) {
  const { id, createdAt, ...fields } = client;
  return (
    <div className="space-y-5">
      <PageTitle title="업체 정보" sub={`${client.name} · 등록 ${createdAt.slice(0, 10)}`} />
      <Panel>
        <ClientForm
          key={id}
          initial={fields}
          submitLabel="저장"
          onSubmit={(f) => {
            erp.updateClient({ ...client, ...f });
            alert("저장했습니다. 승인되지 않은 거래는 바뀐 정보로 다시 분류했습니다.");
          }}
        />
      </Panel>
      <Panel title="업체 삭제">
        <p className="mb-3 text-sm text-gray-600">이 업체와 거래 {data.transactions.length}건이 모두 지워집니다. 되돌릴 수 없으니 먼저 환경 설정에서 백업하세요.</p>
        <Button
          variant="danger"
          onClick={() => {
            if (prompt(`삭제하려면 업체 이름 "${client.name}"을 입력하세요`) !== client.name) return;
            erp.removeClient(id);
            go("clients");
          }}
        >
          업체 삭제
        </Button>
      </Panel>
    </div>
  );
}
