/** 엑셀에서 한글이 깨지지 않도록 BOM 을 붙인 CSV 를 내려받는다 */
export function downloadCsv(name: string, rows: (string | number)[][]) {
  const esc = (v: string | number) => {
    const s = String(v);
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  downloadText(name, "﻿" + rows.map((r) => r.map(esc).join(",")).join("\r\n"), "text/csv");
}

export function downloadText(name: string, text: string, type = "application/json") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
