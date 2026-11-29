import { FormEvent, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { SlidersHorizontal, X, SearchX } from "lucide-react";
import { useApi } from "../hooks/useApi";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { toProduct } from "../lib/mappers";
import { formatPrice } from "../lib/format";
import type { Category, Pagination as PaginationT } from "../types";
import { ProductGrid, ProductGridSkeleton } from "../components/ProductCard";
import { Pagination } from "../components/Pagination";
import { EmptyState, ErrorState } from "../components/EmptyState";

const PAGE_SIZE = 12;

const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
] as const;

interface ProductsResponse {
  products: unknown[];
  pagination: PaginationT;
}

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const search = params.get("search") ?? "";
  const category = params.get("category") ?? "";
  const sort = params.get("sort") ?? "newest";
  const minPrice = params.get("minPrice") ?? "";
  const maxPrice = params.get("maxPrice") ?? "";
  const page = Math.max(1, Number(params.get("page")) || 1);

  const [minDraft, setMinDraft] = useState(minPrice);
  const [maxDraft, setMaxDraft] = useState(maxPrice);
  useEffect(() => {
    setMinDraft(minPrice);
    setMaxDraft(maxPrice);
  }, [minPrice, maxPrice]);

  const categories = useApi<Category[]>("/categories");
  const activeCategory = categories.data?.find((c) => c.slug === category);

  const path = useMemo(() => {
    const q = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE), sort });
    if (search) q.set("search", search);
    if (category) q.set("category", category);
    if (minPrice) q.set("minPrice", minPrice);
    if (maxPrice) q.set("maxPrice", maxPrice);
    return `/products?${q.toString()}`;
  }, [page, sort, search, category, minPrice, maxPrice]);

  const { data, error, loading, reload } = useApi<ProductsResponse>(path);
  const products = useMemo(() => data?.products.map(toProduct) ?? [], [data]);
  const pagination = data?.pagination;

  useDocumentTitle(activeCategory?.name ?? (search ? `Search: ${search}` : "Shop"));

  /** Update query params; any filter change goes back to page 1. */
  const update = (patch: Record<string, string | null>, keepPage = false) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    if (!keepPage) next.delete("page");
    setParams(next);
  };

  const applyPrice = (e: FormEvent) => {
    e.preventDefault();
    const lo = Number(minDraft);
    const hi = Number(maxDraft);
    if (minDraft && maxDraft && lo > hi) {
      update({ minPrice: String(hi), maxPrice: String(lo) });
      return;
    }
    update({ minPrice: minDraft || null, maxPrice: maxDraft || null });
  };

  const clearAll = () => setParams(new URLSearchParams());
  const hasFilters = Boolean(search || category || minPrice || maxPrice);

  const chips: { label: string; clear: () => void }[] = [];
  if (search) chips.push({ label: `"${search}"`, clear: () => update({ search: null }) });
  if (category) chips.push({ label: activeCategory?.name ?? category, clear: () => update({ category: null }) });
  if (minPrice || maxPrice)
    chips.push({
      label: `${minPrice ? formatPrice(minPrice) : "Any"} – ${maxPrice ? formatPrice(maxPrice) : "Any"}`,
      clear: () => update({ minPrice: null, maxPrice: null }),
    });

  return (
    <div className="page shop-page">
      <header className="page-head">
        <h1>{activeCategory?.name ?? (search ? "Search results" : "All products")}</h1>
        <p>
          {activeCategory?.description ??
            (loading && !data
              ? "Loading products…"
              : `${pagination?.total ?? 0} ${pagination?.total === 1 ? "product" : "products"}${search ? ` matching "${search}"` : ""}`)}
        </p>
      </header>

      <div className="shop-toolbar">
        <button type="button" className="btn btn-ghost btn-sm filters-toggle" onClick={() => setFiltersOpen((o) => !o)} aria-expanded={filtersOpen}>
          <SlidersHorizontal size={16} /> Filters
        </button>

        {chips.length > 0 && (
          <ul className="chips" aria-label="Active filters">
            {chips.map((c) => (
              <li key={c.label}>
                <button type="button" onClick={c.clear} aria-label={`Remove filter ${c.label}`}>
                  {c.label} <X size={14} />
                </button>
              </li>
            ))}
            <li>
              <button type="button" className="chip-clear" onClick={clearAll}>
                Clear all
              </button>
            </li>
          </ul>
        )}

        <label className="sort">
          <span>Sort by</span>
          <select value={sort} onChange={(e) => update({ sort: e.target.value === "newest" ? null : e.target.value })}>
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="shop-layout">
        <aside className={`filters ${filtersOpen ? "open" : ""}`} aria-label="Filters">
          <section>
            <h2>Category</h2>
            <ul className="filter-list">
              <li>
                <button type="button" className={!category ? "active" : ""} onClick={() => update({ category: null })}>
                  All categories
                </button>
              </li>
              {categories.data?.map((c) => (
                <li key={c.id}>
                  <button type="button" className={category === c.slug ? "active" : ""} onClick={() => update({ category: c.slug })}>
                    <span>{c.name}</span>
                    <small>{c._count?.products ?? 0}</small>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2>Price (৳)</h2>
            <form className="price-filter" onSubmit={applyPrice}>
              <input type="number" min={0} inputMode="numeric" placeholder="Min" value={minDraft} onChange={(e) => setMinDraft(e.target.value)} aria-label="Minimum price" />
              <span>to</span>
              <input type="number" min={0} inputMode="numeric" placeholder="Max" value={maxDraft} onChange={(e) => setMaxDraft(e.target.value)} aria-label="Maximum price" />
              <button type="submit" className="btn btn-soft btn-sm">
                Apply
              </button>
            </form>
          </section>
        </aside>

        <div className="shop-results" aria-live="polite" aria-busy={loading}>
          {error && !data ? (
            <ErrorState message={error} onRetry={reload} />
          ) : loading && !data ? (
            <ProductGridSkeleton count={PAGE_SIZE} />
          ) : products.length === 0 ? (
            <EmptyState
              icon={<SearchX size={40} />}
              title="No products found"
              action={
                hasFilters ? (
                  <button type="button" className="btn btn-primary" onClick={clearAll}>
                    Clear filters
                  </button>
                ) : undefined
              }
            >
              {hasFilters ? "Try a different search or remove some filters." : "There's nothing here yet. Please check back soon."}
            </EmptyState>
          ) : (
            <div className={loading ? "is-refreshing" : undefined}>
              <ProductGrid products={products} />
              <Pagination
                page={pagination?.page ?? page}
                totalPages={pagination?.totalPages ?? 1}
                onChange={(p) => {
                  update({ page: p > 1 ? String(p) : null }, true);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
