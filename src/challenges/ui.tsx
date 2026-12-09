import type { ReactNode } from "react";

/** Shared building blocks for challenge views, so every kind looks the same. */

export function Panel({ title, children, aside }: { title: ReactNode; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold text-navy">{title}</h3>
        {aside}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function DataRows({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="divide-y divide-mist text-sm">
      {rows.map(([k, v], i) => (
        <div key={i} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 py-2">
          <dt className="text-ink-muted">{k}</dt>
          <dd className="text-ink font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Large selectable option (radio semantics), keyboard accessible. */
export function OptionCard({
  name, value, checked, onChange, title, body, disabled,
}: {
  name: string; value: string; checked: boolean; onChange: (v: string) => void;
  title: ReactNode; body?: ReactNode; disabled?: boolean;
}) {
  return (
    <label className={`flex gap-3 rounded-[var(--radius-control)] border p-4 cursor-pointer transition-colors ${
      checked ? "border-navy bg-parchment ring-1 ring-navy" : "border-mist bg-white hover:border-silver"
    } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}>
      <input
        type="radio" name={name} value={value} checked={checked} disabled={disabled}
        onChange={() => onChange(value)} className="mt-1 accent-[var(--color-navy)]"
      />
      <span>
        <span className="block font-semibold text-navy">{title}</span>
        {body && <span className="block mt-1 text-sm text-ink-muted">{body}</span>}
      </span>
    </label>
  );
}

export function CheckRow({
  checked, onChange, children, disabled,
}: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; disabled?: boolean }) {
  return (
    <label className={`flex gap-3 rounded-[var(--radius-control)] border px-4 py-3 cursor-pointer text-sm transition-colors ${
      checked ? "border-navy bg-parchment" : "border-mist bg-white hover:border-silver"
    } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}>
      <input
        type="checkbox" checked={checked} disabled={disabled}
        onChange={(e) => onChange(e.target.checked)} className="mt-0.5 accent-[var(--color-navy)]"
      />
      <span>{children}</span>
    </label>
  );
}

export const fmtEur = (n: number, locale: "en" | "lt", dp = 1) => {
  const v = n.toLocaleString(locale === "lt" ? "lt-LT" : "en-GB", { minimumFractionDigits: dp, maximumFractionDigits: dp });
  return locale === "lt" ? `${v} mln. €` : `€${v}m`;
};

/** Lithuanian uses a decimal comma: rewrite "2.37" as "2,37" in generated text. */
export const localizeDecimals = (s: string, locale: "en" | "lt") => (locale === "lt" ? s.replace(/(\d)\.(\d)/g, "$1,$2") : s);

export const fmtNum = (n: number, locale: "en" | "lt", dp = 2) =>
  n.toLocaleString(locale === "lt" ? "lt-LT" : "en-GB", { minimumFractionDigits: dp, maximumFractionDigits: dp });
