export const formatPrice = (value: number | string): string => {
  const n = Number(value);
  if (!Number.isFinite(n)) return "৳0";
  const frac = Math.abs(n % 1) > 0.001;
  return `৳${n.toLocaleString("en-IN", { minimumFractionDigits: frac ? 2 : 0, maximumFractionDigits: 2 })}`;
};

/** Short axis/KPI amounts using the lakh/crore convention (৳2.5L, ৳1.2Cr). */
export const compactPrice = (n: number): string => {
  const a = Math.abs(n);
  const trim = (v: number) => (v >= 10 ? Math.round(v) : Math.round(v * 10) / 10).toString();
  if (a >= 1e7) return `৳${trim(n / 1e7)}Cr`;
  if (a >= 1e5) return `৳${trim(n / 1e5)}L`;
  if (a >= 1e3) return `৳${trim(n / 1e3)}k`;
  return `৳${Math.round(n)}`;
};

export const formatDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

export const timeAgo = (iso: string): string => {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`;
  return formatDate(iso);
};

export const initials = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("") || "?";

export const pluralize = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;
