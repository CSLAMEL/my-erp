import type { ReactNode } from "react";

export function PageTitle({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {sub && <p className="mt-1 text-sm text-gray-500">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, right, children, className = "" }: { title?: string; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-[#dce5df] bg-white p-5 ${className}`}>
      {(title || right) && (
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          {title && <h2 className="font-semibold">{title}</h2>}
          {right}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, tone = "", hint }: { label: string; value: string; tone?: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-[#dce5df] bg-white p-4">
      <div className="text-xs text-gray-500">{label}</div>
      <div className={`num mt-1 text-lg font-bold md:text-xl ${tone}`}>{value}</div>
      {hint && <div className="mt-0.5 text-[11px] text-gray-400">{hint}</div>}
    </div>
  );
}

export function Button({
  children,
  onClick,
  variant = "default",
  disabled,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "default" | "primary" | "danger";
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  const styles = {
    default: "border border-[#d6e0da] bg-white text-brand-800 hover:bg-brand-50",
    primary: "bg-brand-800 text-white hover:bg-brand-900",
    danger: "border border-rose-200 bg-white text-rose-600 hover:bg-rose-50",
  };
  return (
    <button type={type} disabled={disabled} onClick={onClick} className={`rounded-lg px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-40 ${styles[variant]}`}>
      {children}
    </button>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-12 text-center text-sm text-gray-400">{children}</p>;
}

export function Badge({ children, tone = "gray" }: { children: ReactNode; tone?: "gray" | "amber" | "green" | "blue" | "red" }) {
  const t = {
    gray: "bg-gray-100 text-gray-600",
    amber: "bg-amber-100 text-amber-800",
    green: "bg-brand-100 text-brand-800",
    blue: "bg-blue-50 text-blue-700",
    red: "bg-rose-50 text-rose-700",
  };
  return <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ${t[tone]}`}>{children}</span>;
}

export const inputCls = "rounded-lg border border-[#d6e0da] bg-white px-3 py-1.5 text-sm text-ink";
export const thCls = "whitespace-nowrap bg-brand-50 px-3 py-2.5 text-left text-xs font-medium text-gray-500";
export const tdCls = "border-t border-[#e7eee9] px-3 py-2";
