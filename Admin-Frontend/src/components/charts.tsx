import { useMemo, useState } from "react";
import { compactPrice, formatPrice } from "../lib/format";
import { ORDER_COLOR, ORDER_LABEL } from "../lib/status";
import type { OrderStatus } from "../lib/types";

/* ---------- Area chart (revenue over time) ---------- */

const W = 720;
const H = 260;
const PAD = { l: 68, r: 14, t: 14, b: 30 };

/** Monotone cubic path through the points: smooth, and never dips below the data. */
function smoothPath(pts: { x: number; y: number }[]): string {
  const n = pts.length;
  if (n === 0) return "";
  if (n === 1) return `M${pts[0].x},${pts[0].y}`;
  const dx: number[] = [], dy: number[] = [], m: number[] = [], t: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = pts[i + 1].x - pts[i].x;
    dy[i] = pts[i + 1].y - pts[i].y;
    m[i] = dy[i] / dx[i];
  }
  t[0] = m[0];
  t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) {
      t[i] = 0;
      t[i + 1] = 0;
    } else {
      const a = t[i] / m[i], b = t[i + 1] / m[i], s = a * a + b * b;
      if (s > 9) {
        const k = 3 / Math.sqrt(s);
        t[i] = k * a * m[i];
        t[i + 1] = k * b * m[i];
      }
    }
  }
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C${pts[i].x + h},${pts[i].y + t[i] * h} ${pts[i + 1].x - h},${pts[i + 1].y - t[i + 1] * h} ${pts[i + 1].x},${pts[i + 1].y}`;
  }
  return d;
}

const niceMax = (max: number) => {
  if (max <= 0) return 1000;
  const pow = 10 ** Math.floor(Math.log10(max));
  const f = max / pow;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * pow;
};

const shortDate = (iso: string) => new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });

export function AreaChart({ data }: { data: { date: string; revenue: number; orders: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);

  const { pts, ticks, line, area, plotW, plotH } = useMemo(() => {
    const plotW = W - PAD.l - PAD.r;
    const plotH = H - PAD.t - PAD.b;
    const top = niceMax(Math.max(...data.map((d) => d.revenue), 0));
    const pts = data.map((d, i) => ({
      x: PAD.l + (data.length === 1 ? plotW / 2 : (i / (data.length - 1)) * plotW),
      y: PAD.t + plotH - (d.revenue / top) * plotH,
    }));
    const line = smoothPath(pts);
    const area = pts.length ? `${line} L${pts[pts.length - 1].x},${PAD.t + plotH} L${pts[0].x},${PAD.t + plotH} Z` : "";
    const ticks = [0, 1, 2, 3, 4].map((i) => ({ value: (top / 4) * i, y: PAD.t + plotH - (i / 4) * plotH }));
    return { pts, ticks, line, area, plotW, plotH };
  }, [data]);

  const active = hover !== null ? data[hover] : null;
  const total = data.reduce((s, d) => s + d.revenue, 0);

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * plotW;
    setHover(Math.max(0, Math.min(data.length - 1, Math.round((x / plotW) * (data.length - 1)))));
  };

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Revenue over the last ${data.length} days, ${formatPrice(total)} in total`}>
        <defs>
          <linearGradient id="rev-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#6525ef" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#6525ef" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t.y}>
            <line x1={PAD.l} x2={W - PAD.r} y1={t.y} y2={t.y} stroke="#e8e5f3" strokeDasharray={t.value === 0 ? undefined : "3 5"} />
            <text x={PAD.l - 10} y={t.y + 4} textAnchor="end" fontSize="11" fill="#8a85a8">
              {compactPrice(t.value)}
            </text>
          </g>
        ))}
        {data.map((d, i) =>
          i % 5 === 0 || i === data.length - 1 ? (
            <text key={d.date} x={pts[i].x} y={H - 8} textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"} fontSize="11" fill="#8a85a8">
              {shortDate(d.date)}
            </text>
          ) : null
        )}
        <path d={area} fill="url(#rev-fill)" />
        <path d={line} fill="none" stroke="#6525ef" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {hover !== null && (
          <g>
            <line x1={pts[hover].x} x2={pts[hover].x} y1={PAD.t} y2={PAD.t + plotH} stroke="#6525ef" strokeOpacity="0.35" />
            <circle cx={pts[hover].x} cy={pts[hover].y} r="5.5" fill="#fff" stroke="#6525ef" strokeWidth="3" />
          </g>
        )}
        <rect x={PAD.l} y={PAD.t} width={plotW} height={plotH} fill="transparent" onPointerMove={onMove} onPointerLeave={() => setHover(null)} style={{ touchAction: "pan-y" }} />
      </svg>

      {active && hover !== null && (
        <div
          className="pointer-events-none absolute z-10 min-w-[140px] -translate-x-1/2 rounded-xl bg-ink-900 px-3 py-2 text-xs text-white shadow-pop"
          style={{ left: `${Math.min(88, Math.max(12, (pts[hover].x / W) * 100))}%`, top: `${Math.max(0, (pts[hover].y / H) * 100 - 26)}%` }}
        >
          <p className="text-white/60">{shortDate(active.date)}</p>
          <p className="mt-0.5 text-sm font-bold">{formatPrice(active.revenue)}</p>
          <p className="text-white/60">{active.orders} {active.orders === 1 ? "order" : "orders"}</p>
        </div>
      )}
    </div>
  );
}

/* ---------- Donut (orders by status) ---------- */

const ORDER: OrderStatus[] = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];

export function StatusDonut({ counts }: { counts: Record<OrderStatus, number> }) {
  const total = ORDER.reduce((s, k) => s + (counts[k] ?? 0), 0);
  const R = 52;
  const C = 2 * Math.PI * R;
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
      <svg viewBox="0 0 140 140" className="h-40 w-40 shrink-0 -rotate-90" role="img" aria-label={`${total} orders by status`}>
        <circle cx="70" cy="70" r={R} fill="none" stroke="#efedf6" strokeWidth="16" />
        {total > 0 &&
          ORDER.map((k) => {
            const v = counts[k] ?? 0;
            if (!v) return null;
            const len = (v / total) * C;
            const el = (
              <circle key={k} cx="70" cy="70" r={R} fill="none" stroke={ORDER_COLOR[k]} strokeWidth="16" strokeDasharray={`${Math.max(len - 2, 0)} ${C - Math.max(len - 2, 0)}`} strokeDashoffset={-offset} />
            );
            offset += len;
            return el;
          })}
        <g className="rotate-90" style={{ transformOrigin: "70px 70px" }}>
          <text x="70" y="68" textAnchor="middle" fontSize="24" fontWeight="800" fill="#17142b" fontFamily="Manrope, sans-serif">
            {total.toLocaleString()}
          </text>
          <text x="70" y="86" textAnchor="middle" fontSize="10" fill="#8a85a8">
            orders
          </text>
        </g>
      </svg>
      <ul className="w-full space-y-2 text-sm">
        {ORDER.map((k) => (
          <li key={k} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-ink-600">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: ORDER_COLOR[k] }} />
              {ORDER_LABEL[k]}
            </span>
            <b className="tabular-nums">{(counts[k] ?? 0).toLocaleString()}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
