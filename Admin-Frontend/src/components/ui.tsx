import { ReactNode, useState } from "react";
import { Search, X, Inbox, AlertTriangle, ImageOff } from "lucide-react";
import { ORDER_LABEL, ORDER_TONE, PAYMENT_LABEL, PAYMENT_TONE } from "../lib/status";
import { initials } from "../lib/format";
import type { OrderStatus, PaymentStatus } from "../lib/types";

export function OrderBadge({ status }: { status: OrderStatus }) {
  return <span className={`badge ${ORDER_TONE[status]}`}>{ORDER_LABEL[status]}</span>;
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return <span className={`badge ${PAYMENT_TONE[status]}`}>{PAYMENT_LABEL[status]}</span>;
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-extrabold sm:text-[1.7rem]">{title}</h1>
        {description && <p className="mt-1 text-sm text-ink-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative w-full sm:w-72">
      <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" aria-hidden="true" />
      <input type="search" className="input !pl-10 !pr-9 [&::-webkit-search-cancel-button]:hidden" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label="Clear search" className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-ink-400 hover:text-ink-700">
          <X size={14} />
        </button>
      )}
    </div>
  );
}

export interface TabItem {
  value: string;
  label: string;
  count?: number;
}

export function Tabs({ tabs, value, onChange, label }: { tabs: TabItem[]; value: string; onChange: (v: string) => void; label: string }) {
  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-1">
      <div role="tablist" aria-label={label} className="inline-flex min-w-full gap-1 border-b border-ink-200 sm:min-w-0">
        {tabs.map((t) => {
          const active = t.value === value;
          return (
            <button
              key={t.value}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => onChange(t.value)}
              className={`relative -mb-px flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition ${
                active ? "border-brand-600 text-brand-700" : "border-transparent text-ink-500 hover:text-ink-800"
              }`}
            >
              {t.label}
              {t.count !== undefined && (
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${active ? "bg-brand-100 text-brand-700" : "bg-ink-100 text-ink-500"}`}>{t.count.toLocaleString()}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-50 ${checked ? "bg-brand-600" : "bg-ink-300"}`}
    >
      <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : ""}`} />
    </button>
  );
}

export function Avatar({ name, src, size = 36 }: { name: string; src?: string | null; size?: number }) {
  const style = { width: size, height: size, fontSize: size * 0.36 };
  return src ? (
    <img src={src} alt="" style={style} className="shrink-0 rounded-full object-cover" />
  ) : (
    <span style={style} className="grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-600 to-brand-400 font-bold text-white" aria-hidden="true">
      {initials(name)}
    </span>
  );
}

/** Product/category image with a neutral fallback when the URL is missing or fails to load. */
export function Thumb({ src, alt = "", size = 44, rounded = "rounded-lg" }: { src?: string | null; alt?: string; size?: number; rounded?: string }) {
  const [failed, setFailed] = useState(false);
  const box = { width: size, height: size };
  if (!src || failed) {
    return (
      <span style={box} className={`grid shrink-0 place-items-center bg-ink-100 text-ink-400 ${rounded}`} aria-hidden="true">
        <ImageOff size={size * 0.4} />
      </span>
    );
  }
  return <img src={src} alt={alt} style={box} onError={() => setFailed(true)} className={`shrink-0 bg-ink-100 object-cover ${rounded}`} />;
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <span className={`skeleton block ${className}`} aria-hidden="true" />;
}

export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="divide-y divide-ink-100" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex items-center gap-6 px-5 py-4">
          {Array.from({ length: cols }, (_, c) => (
            <Skeleton key={c} className={`h-4 ${c === 0 ? "w-1/4" : "flex-1"}`} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title, children, action, icon }: { title: string; children?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="px-6 py-16 text-center">
      <span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-brand-50 text-brand-600">{icon ?? <Inbox size={26} />}</span>
      <h3 className="text-base font-bold">{title}</h3>
      {children && <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-500">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="px-6 py-14 text-center">
      <span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-red-50 text-red-600">
        <AlertTriangle size={26} />
      </span>
      <h3 className="text-base font-bold">We couldn't load this</h3>
      <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-500">{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-primary mt-5" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function Field({ label, error, hint, children, htmlFor }: { label: string; error?: string; hint?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div>
      <label className="label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {error ? <p className="field-error">{error}</p> : hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}
