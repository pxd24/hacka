import { useState, type InputHTMLAttributes, type ReactNode } from "react";

/** Labelled input. */
export function Field({ label, hint, ...input }: { label: string; hint?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block text-sm">
      <span className="font-medium text-navy">{label}</span>
      <input className="field mt-1 w-full px-3 py-2.5" {...input} />
      {hint && <span className="mt-1 block text-xs text-ink-muted">{hint}</span>}
    </label>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return children ? <p className="rounded-md bg-seal-soft px-3 py-2 text-sm text-seal" role="alert">{children}</p> : null;
}
export function OkNote({ children }: { children: ReactNode }) {
  return children ? <p className="rounded-md bg-ledger-soft px-3 py-2 text-sm text-ledger" role="status">{children}</p> : null;
}

/** Copies text and confirms briefly. */
export function CopyButton({ text, label, done }: { text: string; label: string; done: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button type="button" className="btn btn-secondary !py-1.5 !px-3 text-xs"
      onClick={() => navigator.clipboard.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); })}>
      {copied ? done : label}
    </button>
  );
}

/** Wraps an async submit: busy flag, error message, reset. */
export function useSubmit() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError(null);
    try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  return { busy, error, run, setError };
}

/** "Managers 2/3" with a bar that turns red when the limit is reached. */
export function SeatBar({ label, used, limit, className = "" }: { label: string; used: number; limit: number; className?: string }) {
  const full = used >= limit;
  return (
    <div className={className}>
      <div className="flex justify-between gap-2 text-xs"><span className="text-ink-muted">{label}</span><span className={full ? "text-seal font-semibold" : "text-navy"}>{used}/{limit}</span></div>
      <div className="mt-1 h-2 rounded-full bg-mist overflow-hidden" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={limit} aria-valuenow={used}>
        <div className={`h-full rounded-full ${full ? "bg-seal" : "bg-ledger"}`} style={{ width: `${limit ? Math.min(100, (used / limit) * 100) : 100}%` }} />
      </div>
    </div>
  );
}
