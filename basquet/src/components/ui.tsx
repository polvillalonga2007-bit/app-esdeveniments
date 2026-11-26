import Link from "next/link";

export function BackLink({ href, label = "Tornar" }: { href: string; label?: string }) {
  return (
    <Link href={href} aria-label={label} className="-ml-2.5 flex h-11 w-11 items-center justify-center rounded-full hover:bg-black/5">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M15 18l-6-6 6-6" />
      </svg>
    </Link>
  );
}

export function PageHead({ title, back, action, sub }: { title: string; back?: string; action?: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <header className="pb-4 pt-3">
      {back && <BackLink href={back} />}
      <div className="flex items-end justify-between gap-3">
        <h1 className="font-display text-[28px] font-bold leading-tight tracking-tight">{title}</h1>
        {action}
      </div>
      {sub && <div className="mt-1 text-sm text-muted">{sub}</div>}
    </header>
  );
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-2 mt-6 flex items-center justify-between">
      <h2 className="text-[13px] font-semibold uppercase tracking-wide text-muted">{children}</h2>
      {action}
    </div>
  );
}

export function Card({ children, className = "", href }: { children: React.ReactNode; className?: string; href?: string }) {
  const cls = `block rounded-2xl border border-line bg-white p-4 ${href ? "hover:border-ink/20 active:scale-[0.99] transition" : ""} ${className}`;
  if (href) return <Link href={href} className={cls}>{children}</Link>;
  return <div className={cls}>{children}</div>;
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}

export const inputClass =
  "h-12 w-full rounded-xl border border-line bg-white px-3.5 text-[16px] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";

export const textareaClass =
  "min-h-24 w-full rounded-xl border border-line bg-white px-3.5 py-3 text-[16px] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";

export const primaryButton =
  "flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-brand py-3.5 text-base font-semibold text-white hover:bg-brand-dark disabled:opacity-60";

export const secondaryButton =
  "flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-line bg-white text-[15px] font-semibold text-ink hover:bg-black/[0.03] disabled:opacity-60";

export const smallButton =
  "inline-flex h-9 items-center gap-1 rounded-full bg-brand px-3.5 text-sm font-semibold text-white hover:bg-brand-dark";

export const dangerLink = "text-sm font-semibold text-bad";

export function ErrorBox({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return <p role="alert" className="rounded-xl bg-bad-soft px-3.5 py-3 text-sm text-bad">{children}</p>;
}

export function Loading() {
  return <p className="p-8 text-center text-muted">Carregant…</p>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">{children}</div>;
}

export function Pill({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "ok" | "bad" | "warn" | "brand" }) {
  const tones = {
    neutral: "bg-black/[0.05] text-muted",
    ok: "bg-ok-soft text-ok",
    bad: "bg-bad-soft text-bad",
    warn: "bg-amber-100 text-amber-800",
    brand: "bg-brand-soft text-brand",
  };
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

export function Chips<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`h-9 shrink-0 rounded-full px-3.5 text-sm font-semibold ${value === o.value ? "bg-ink text-white" : "border border-line bg-white text-ink"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2 font-display text-xl font-bold tracking-tight">
      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-white">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3v18M5.6 5.6c3 3 3 9.8 0 12.8M18.4 5.6c-3 3-3 9.8 0 12.8" />
        </svg>
      </span>
      Banqueta
    </span>
  );
}

export function ScoreDots({ value, max = 5 }: { value?: number; max?: number }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={value ? `${value} de ${max}` : "Sense valorar"}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={`h-2 w-2 rounded-full ${value && i < value ? "bg-brand" : "bg-black/10"}`} />
      ))}
    </span>
  );
}
