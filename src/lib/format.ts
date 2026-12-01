export const fmt = (n: number) => Math.round(n).toLocaleString("ko-KR");
export const won = (n: number) => `${fmt(n)}원`;
export const manwon = (n: number) => {
  const abs = Math.abs(n);
  if (abs >= 100_000_000) return `${(n / 100_000_000).toFixed(1)}억`;
  if (abs >= 10_000) return `${fmt(n / 10_000)}만`;
  return fmt(n);
};
export const month = (date: string) => date.slice(0, 7);
export const monthLabel = (m: string) => `${m.slice(0, 4)}년 ${Number(m.slice(5))}월`;
export const today = () => new Date().toISOString().slice(0, 10);
export const thisMonth = () => today().slice(0, 7);

/** 사업자등록번호 000-00-00000 형식 */
export function formatBizNo(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 10);
  if (d.length <= 3) return d;
  if (d.length <= 5) return `${d.slice(0, 3)}-${d.slice(3)}`;
  return `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5)}`;
}
