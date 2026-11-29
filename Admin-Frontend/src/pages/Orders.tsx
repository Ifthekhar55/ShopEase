import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ShoppingCart, SearchX } from "lucide-react";
import { useApi } from "../hooks/useApi";
import { useDebounce } from "../hooks/useDebounce";
import { qs } from "../lib/api";
import { formatDate, formatPrice } from "../lib/format";
import type { Order, Pagination as PaginationT } from "../lib/types";
import { OrderDrawer } from "../components/OrderDrawer";
import { Pagination } from "../components/Pagination";
import { Avatar, EmptyState, ErrorState, OrderBadge, PageHeader, PaymentBadge, SearchInput, TableSkeleton, Tabs } from "../components/ui";

interface Response {
  orders: Order[];
  counts: Record<string, number>;
  pagination: PaginationT;
}

const PAGE_SIZE = 15;

export default function Orders() {
  useEffect(() => {
    document.title = "Orders | ShopEase Admin";
  }, []);

  const [params, setParams] = useSearchParams();
  const status = params.get("status") ?? "";
  const payment = params.get("payment") ?? "";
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

  // Push the debounced search into the URL (which drives the request).
  useEffect(() => {
    if (debounced !== urlSearch) update({ search: debounced || null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const { data, error, loading, refreshing, reload } = useApi<Response>(`/admin/orders${qs({ page, limit: PAGE_SIZE, status, search: urlSearch, paymentStatus: payment })}`);
  const [selected, setSelected] = useState<Order | null>(null);

  const c = data?.counts;
  const tabs = [
    { value: "", label: "All", count: c?.ALL },
    { value: "PENDING", label: "Awaiting payment", count: c?.PENDING },
    { value: "CONFIRMED", label: "Confirmed", count: c?.CONFIRMED },
    { value: "PROCESSING", label: "Processing", count: c?.PROCESSING },
    { value: "SHIPPED", label: "Shipped", count: c?.SHIPPED },
    { value: "DELIVERED", label: "Delivered", count: c?.DELIVERED },
    { value: "CANCELLED", label: "Cancelled", count: c?.CANCELLED },
  ];
  const filtered = Boolean(status || urlSearch || payment);

  return (
    <>
      <PageHeader title="Orders" description="Review payments and move orders through fulfilment." />

      <div className="card overflow-hidden">
        <div className="px-5 pt-2"><Tabs tabs={tabs} value={status} onChange={(v) => update({ status: v || null })} label="Order status" /></div>

        <div className="flex flex-wrap items-center gap-3 border-b border-ink-100 px-5 py-4">
          <SearchInput value={search} onChange={setSearch} placeholder="Search order, customer, phone…" />
          <select className="input !w-auto" value={payment} onChange={(e) => update({ payment: e.target.value || null })} aria-label="Payment status">
            <option value="">Any payment</option>
            <option value="PAID">Paid</option>
            <option value="PENDING">Unpaid</option>
            <option value="FAILED">Failed</option>
          </select>
          {filtered && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setSearch(""); setParams({}, { replace: true }); }}>Clear filters</button>
          )}
        </div>

        {error && !data ? (
          <ErrorState message={error} onRetry={reload} />
        ) : loading && !data ? (
          <TableSkeleton rows={8} cols={6} />
        ) : data && data.orders.length === 0 ? (
          <EmptyState icon={filtered ? <SearchX size={26} /> : <ShoppingCart size={26} />} title={filtered ? "No matching orders" : "No orders yet"}>
            {filtered ? "Try a different search or clear the filters." : "Orders appear here as soon as customers check out."}
          </EmptyState>
        ) : data ? (
          <div className={refreshing ? "opacity-60 transition" : "transition"}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px]">
                <thead className="bg-ink-50/70">
                  <tr>
                    <th className="th">Order</th><th className="th">Customer</th><th className="th">Date</th><th className="th text-right">Total</th><th className="th">Payment</th><th className="th">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {data.orders.map((o) => (
                    <tr key={o.id} tabIndex={0} onClick={() => setSelected(o)} onKeyDown={(e) => e.key === "Enter" && setSelected(o)} className="cursor-pointer transition hover:bg-brand-50/40 focus-visible:bg-brand-50/60">
                      <td className="td"><span className="font-mono text-[13px] font-semibold">{o.orderNumber}</span><p className="text-xs text-ink-500">{o.items.reduce((n, i) => n + i.quantity, 0)} items</p></td>
                      <td className="td">
                        <div className="flex items-center gap-3">
                          <Avatar name={o.user?.name ?? o.shippingName} size={34} />
                          <div className="min-w-0"><p className="truncate font-semibold">{o.user?.name ?? o.shippingName}</p><p className="truncate text-xs text-ink-500">{o.user?.email}</p></div>
                        </div>
                      </td>
                      <td className="td text-ink-600">{formatDate(o.createdAt)}</td>
                      <td className="td text-right font-semibold tabular-nums">{formatPrice(o.totalAmount)}</td>
                      <td className="td"><PaymentBadge status={o.paymentStatus} /></td>
                      <td className="td"><OrderBadge status={o.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={data.pagination} noun="orders" onChange={(p) => update({ page: p > 1 ? String(p) : null }, true)} />
          </div>
        ) : null}
      </div>

      <OrderDrawer
        order={selected}
        onClose={() => setSelected(null)}
        onUpdated={(o) => {
          setSelected(o);
          reload();
        }}
      />
    </>
  );
}
