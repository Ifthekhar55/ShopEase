import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Pagination as PaginationT } from "../lib/types";

function pages(page: number, total: number): (number | "gap")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const set = [...new Set([1, total, page - 1, page, page + 1])].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  set.forEach((p, i) => {
    if (i > 0 && p - set[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

export function Pagination({ pagination, onChange, noun = "results" }: { pagination: PaginationT; onChange: (page: number) => void; noun?: string }) {
  const { page, limit, total, totalPages } = pagination;
  if (total === 0) return null;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 px-5 py-3.5 text-sm text-ink-500">
      <span>
        Showing <b className="text-ink-800">{from.toLocaleString()}–{to.toLocaleString()}</b> of <b className="text-ink-800">{total.toLocaleString()}</b> {noun}
      </span>
      {totalPages > 1 && (
        <nav className="flex items-center gap-1" aria-label="Pagination">
          <button type="button" className="icon-btn" onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="Previous page">
            <ChevronLeft size={18} />
          </button>
          {pages(page, totalPages).map((p, i) =>
            p === "gap" ? (
              <span key={`g${i}`} className="px-1 text-ink-400" aria-hidden="true">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onChange(p)}
                aria-current={p === page ? "page" : undefined}
                className={`h-9 min-w-9 rounded-lg px-2 text-sm font-semibold transition ${p === page ? "bg-brand-600 text-white" : "text-ink-600 hover:bg-ink-100"}`}
              >
                {p}
              </button>
            )
          )}
          <button type="button" className="icon-btn" onClick={() => onChange(page + 1)} disabled={page >= totalPages} aria-label="Next page">
            <ChevronRight size={18} />
          </button>
        </nav>
      )}
    </div>
  );
}
