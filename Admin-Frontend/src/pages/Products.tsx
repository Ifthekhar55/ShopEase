import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Archive, ArchiveRestore, ExternalLink, Package, Pencil, Plus, SearchX, Star } from "lucide-react";
import { useApi } from "../hooks/useApi";
import { useDebounce } from "../hooks/useDebounce";
import { apiFetch, errorMessage, qs } from "../lib/api";
import { formatPrice } from "../lib/format";
import { STORE_URL } from "../lib/status";
import type { Category, Pagination as PaginationT, Product } from "../lib/types";
import { useConfirm } from "../context/ConfirmContext";
import { useToast } from "../context/ToastContext";
import { Pagination } from "../components/Pagination";
import { ProductDrawer } from "../components/ProductDrawer";
import { EmptyState, ErrorState, PageHeader, SearchInput, TableSkeleton, Tabs, Thumb } from "../components/ui";

interface Response {
  products: Product[];
  counts: { all: number; active: number; archived: number; low: number; out: number };
  lowStockThreshold: number;
  pagination: PaginationT;
}

const PAGE_SIZE = 12;

function StockCell({ product, threshold, onSave }: { product: Product; threshold: number; onSave: (stock: number) => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(String(product.stock));
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) input.current?.select();
  }, [editing]);

  const commit = async () => {
    const n = Number(value);
    setEditing(false);
    if (!Number.isInteger(n) || n < 0 || n === product.stock) return setValue(String(product.stock));
    await onSave(n);
  };

  if (editing) {
    return (
      <input
        ref={input}
        type="number"
        min={0}
        className="input !w-20 !py-1.5 text-center"
        value={value}
        aria-label={`Stock for ${product.name}`}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
          if (e.key === "Escape") {
            setValue(String(product.stock));
            setEditing(false);
          }
        }}
      />
    );
  }

  const tone = product.stock === 0 ? "badge-red" : product.stock <= threshold ? "badge-amber" : "badge-gray";
  return (
    <button type="button" onClick={() => { setValue(String(product.stock)); setEditing(true); }} title="Click to edit stock" className={`badge ${tone} cursor-text tabular-nums hover:ring-2 hover:ring-brand-300`}>
      {product.stock === 0 ? "Sold out" : `${product.stock} in stock`}
    </button>
  );
}

export default function Products() {
  useEffect(() => {
    document.title = "Products | ShopEase Admin";
  }, []);

  const toast = useToast();
  const confirm = useConfirm();
  const [params, setParams] = useSearchParams();
  const status = params.get("status") ?? "";
  const categoryId = params.get("category") ?? "";
  const sort = params.get("sort") ?? "newest";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const urlSearch = params.get("search") ?? "";

  const [search, setSearch] = useState(urlSearch);
  const debounced = useDebounce(search);
  useEffect(() => setSearch(urlSearch), [urlSearch]);

  const update = (patch: Record<string, string | null>, keepPage = false) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) (v ? next.set(k, v) : next.delete(k));
    if (!keepPage) next.delete("page");
    setParams(next, { replace: true });
  };
  useEffect(() => {
    if (debounced !== urlSearch) update({ search: debounced || null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const { data, error, loading, refreshing, reload } = useApi<Response>(`/admin/products${qs({ page, limit: PAGE_SIZE, search: urlSearch, categoryId, status, sort: sort === "newest" ? "" : sort })}`);
  const categories = useApi<Category[]>("/admin/categories");

  const [drawer, setDrawer] = useState<{ product: Product | null } | null>(null);

  const patch = async (p: Product, body: Record<string, unknown>, message: string) => {
    try {
      await apiFetch(`/products/${p.id}`, { method: "PATCH", body: JSON.stringify(body) });
      toast.success(message);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const archive = async (p: Product) => {
    const ok = await confirm({
      title: `Archive "${p.name}"?`,
      tone: "danger",
      confirmLabel: "Archive product",
      message: "It will be hidden from your store immediately. Past orders keep their history, and you can restore it any time.",
    });
    if (!ok) return;
    try {
      await apiFetch(`/products/${p.id}`, { method: "DELETE" });
      toast.success("Product archived");
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const c = data?.counts;
  const tabs = [
    { value: "", label: "All", count: c?.all },
    { value: "active", label: "Active", count: c?.active },
    { value: "low", label: "Low stock", count: c?.low },
    { value: "out", label: "Sold out", count: c?.out },
    { value: "archived", label: "Archived", count: c?.archived },
  ];
  const filtered = Boolean(status || urlSearch || categoryId);
  const noCategories = categories.data !== null && categories.data.length === 0;

  return (
    <>
      <PageHeader
        title="Products"
        description="Manage your catalogue, pricing and stock."
        actions={
          <button type="button" className="btn btn-primary" disabled={noCategories} onClick={() => setDrawer({ product: null })}>
            <Plus size={18} /> Add product
          </button>
        }
      />

      {noCategories && (
        <p className="mb-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          You need at least one category before adding products. <Link to="/categories" className="font-bold underline">Create a category</Link>
        </p>
      )}

      <div className="card overflow-hidden">
        <div className="px-5 pt-2"><Tabs tabs={tabs} value={status} onChange={(v) => update({ status: v || null })} label="Product status" /></div>
        <div className="flex flex-wrap items-center gap-3 border-b border-ink-100 px-5 py-4">
          <SearchInput value={search} onChange={setSearch} placeholder="Search name or SKU…" />
          <select className="input !w-auto" value={categoryId} onChange={(e) => update({ category: e.target.value || null })} aria-label="Category">
            <option value="">All categories</option>
            {categories.data?.map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
          </select>
          <select className="input !w-auto" value={sort} onChange={(e) => update({ sort: e.target.value === "newest" ? null : e.target.value })} aria-label="Sort">
            <option value="newest">Newest first</option>
            <option value="name">Name A–Z</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="stock_asc">Stock: lowest first</option>
          </select>
          {filtered && <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setSearch(""); setParams({}, { replace: true }); }}>Clear filters</button>}
        </div>

        {error && !data ? (
          <ErrorState message={error} onRetry={reload} />
        ) : loading && !data ? (
          <TableSkeleton rows={8} cols={5} />
        ) : data && data.products.length === 0 ? (
          <EmptyState
            icon={filtered ? <SearchX size={26} /> : <Package size={26} />}
            title={filtered ? "No matching products" : "No products yet"}
            action={!filtered && !noCategories ? <button type="button" className="btn btn-primary" onClick={() => setDrawer({ product: null })}><Plus size={16} /> Add your first product</button> : undefined}
          >
            {filtered ? "Try a different search or clear the filters." : "Add your first product to start selling."}
          </EmptyState>
        ) : data ? (
          <div className={refreshing ? "opacity-60 transition" : "transition"}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px]">
                <thead className="bg-ink-50/70">
                  <tr><th className="th">Product</th><th className="th">Category</th><th className="th">Price</th><th className="th">Stock</th><th className="th">Status</th><th className="th text-right">Actions</th></tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {data.products.map((p) => (
                    <tr key={p.id} className={`transition hover:bg-ink-50/60 ${p.isActive ? "" : "bg-ink-50/50"}`}>
                      <td className="td">
                        <div className="flex items-center gap-3">
                          <div className={p.isActive ? "" : "opacity-50 grayscale"}><Thumb src={p.images[0]} size={46} /></div>
                          <div className="min-w-0">
                            <button type="button" onClick={() => setDrawer({ product: p })} className="block max-w-[260px] truncate text-left font-semibold hover:text-brand-700 hover:underline">{p.name}</button>
                            <p className="font-mono text-xs text-ink-500">{p.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td className="td text-ink-600">{p.category?.name ?? "-"}</td>
                      <td className="td tabular-nums">
                        <span className="font-semibold">{formatPrice(p.discountPrice ?? p.price)}</span>
                        {p.discountPrice != null && <del className="ml-2 text-xs text-ink-400">{formatPrice(p.price)}</del>}
                      </td>
                      <td className="td"><StockCell product={p} threshold={data.lowStockThreshold} onSave={(stock) => patch(p, { stock }, `Stock updated to ${stock}`)} /></td>
                      <td className="td"><span className={`badge ${p.isActive ? "badge-green" : "badge-gray"}`}>{p.isActive ? "Active" : "Archived"}</span></td>
                      <td className="td">
                        <div className="flex items-center justify-end gap-0.5">
                          <button type="button" className={`icon-btn ${p.isFeatured ? "!text-amber-500" : ""}`} aria-pressed={p.isFeatured} aria-label={p.isFeatured ? "Remove from featured" : "Mark as featured"} title={p.isFeatured ? "Featured" : "Mark as featured"} onClick={() => patch(p, { isFeatured: !p.isFeatured }, p.isFeatured ? "Removed from featured" : "Marked as featured")}>
                            <Star size={17} fill={p.isFeatured ? "currentColor" : "none"} />
                          </button>
                          <button type="button" className="icon-btn" aria-label={`Edit ${p.name}`} title="Edit" onClick={() => setDrawer({ product: p })}><Pencil size={17} /></button>
                          {!p.isActive && <span className="h-9 w-9" aria-hidden="true" />}
                          {p.isActive && <a className="icon-btn" href={`${STORE_URL}/product/${p.slug}`} target="_blank" rel="noreferrer" aria-label={`View ${p.name} on the store`} title="View on store"><ExternalLink size={17} /></a>}
                          {p.isActive ? (
                            <button type="button" className="icon-btn hover:!bg-red-50 hover:!text-red-600" aria-label={`Archive ${p.name}`} title="Archive" onClick={() => archive(p)}><Archive size={17} /></button>
                          ) : (
                            <button type="button" className="icon-btn hover:!bg-emerald-50 hover:!text-emerald-600" aria-label={`Restore ${p.name}`} title="Restore" onClick={() => patch(p, { isActive: true }, "Product restored")}><ArchiveRestore size={17} /></button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={data.pagination} noun="products" onChange={(p) => update({ page: p > 1 ? String(p) : null }, true)} />
          </div>
        ) : null}
      </div>

      {drawer && (
        <ProductDrawer
          key={drawer.product?.id ?? "new"}
          product={drawer.product}
          categories={categories.data ?? []}
          onClose={() => setDrawer(null)}
          onSaved={() => {
            setDrawer(null);
            reload();
          }}
        />
      )}
    </>
  );
}
