import { ACCOUNTS, type AccountGroup } from "@/lib/accounts";

const GROUPS: AccountGroup[] = ["수익", "비용", "자산", "부채", "자본"];

export default function AccountSelect({ value, onChange, disabled }: { value: string; onChange: (code: string) => void; disabled?: boolean }) {
  return (
    <select
      disabled={disabled}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`max-w-44 rounded-md border px-2 py-1 text-sm disabled:opacity-60 ${value ? "border-[#d6e0da] bg-white" : "border-amber-400 bg-amber-50"}`}
    >
      <option value="">확인 필요</option>
      {GROUPS.map((g) => (
        <optgroup key={g} label={g}>
          {ACCOUNTS.filter((a) => a.group === g).map((a) => (
            <option key={a.code} value={a.code}>{a.code} {a.name}</option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
