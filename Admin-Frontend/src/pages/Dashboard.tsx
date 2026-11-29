import { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Banknote, ShoppingCart, Users, Package, TrendingUp, TrendingDown, ArrowRight, Truck, AlertTriangle, PackageX, Minus } from "lucide-react";
import { useApi } from "../hooks/useApi";
import { useAuth } from "../context/AuthContext";
import { compactPrice, formatPrice, timeAgo } from "../lib/format";
import type { Stats } from "../lib/types";
import { AreaChart, StatusDonut } from "../components/charts";
import { EmptyState, ErrorState, OrderBadge, Skeleton, Thumb } from "../components/ui";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function Trend({ value }: { value: number | null }) {
  if (value === null) return <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink-400"><Minus size={13} /> No prior data</span>;
  const up = value >= 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-bold ${up ? "text-emerald-600" : "text-red-600"}`}>
      <Icon size={14} /> {up ? "+" : ""}{value}%
      <span className="font-medium text-ink-400">vs previous 30 days</span>
    </span>
  );
}

function Kpi({ title, value, icon, tone, children }: { title: string; value: string; icon: ReactNode; tone: string; children: ReactNode }) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between">
        <p className="text-sm font-semibold text-ink-500">{title}</p>
        <span className={`grid h-10 w-10 place-items-center rounded-xl ${tone}`}>{icon}</span>
      </div>
      <p className="mt-3 font-display text-[1.7rem] font-extrabold leading-none tracking-tight">{value}</p>
      <div className="mt-3 min-h-[18px]">{children}</div>
    </div>
  );
}

function AlertLink({ to, icon, tone, title, text }: { to: string; icon: ReactNode; tone: string; title: string; text: string }) {
  return (
    <Link to={to} className="card group flex items-center gap-4 p-4 transition hover:border-brand-300">
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${tone}`}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg font-extrabold leading-tight">{title}</span>
        <span className="block truncate text-sm text-ink-500">{text}</span>
      </span>
      <ArrowRight size={18} className="text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
    </Link>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-36 !rounded-2xl" />)}</div>
      <div className="grid gap-6 xl:grid-cols-3"><Skeleton className="h-80 !rounded-2xl xl:col-span-2" /><Skeleton className="h-80 !rounded-2xl" /></div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data: s, error, loading, reload } = useApi<Stats>("/admin/stats");

  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold sm:text-[1.7rem]">{greeting()}, {user?.name.split(" ")[0]}</h1>
        <p className="mt-1 text-sm text-ink-500">{today}. Here's how your store is doing.</p>
      </div>

      {loading && !s ? (
        <DashboardSkeleton />
      ) : error && !s ? (
        <div className="card"><ErrorState message={error} onRetry={reload} /></div>
      ) : s ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi title="Revenue (30 days)" value={formatPrice(s.last30Days.revenue)} icon={<Banknote size={20} />} tone="bg-emerald-50 text-emerald-600">
              <Trend value={s.last30Days.revenueTrend} />
            </Kpi>
            <Kpi title="Orders (30 days)" value={s.last30Days.orders.toLocaleString()} icon={<ShoppingCart size={20} />} tone="bg-brand-50 text-brand-600">
              <Trend value={s.last30Days.ordersTrend} />
            </Kpi>
            <Kpi title="Customers" value={s.users.toLocaleString()} icon={<Users size={20} />} tone="bg-blue-50 text-blue-600">
              <span className="text-xs font-semibold text-ink-500">+{s.last30Days.customers} in the last 30 days</span>
            </Kpi>
            <Kpi title="Active products" value={s.products.toLocaleString()} icon={<Package size={20} />} tone="bg-amber-50 text-amber-600">
              <span className="text-xs font-semibold text-ink-500">All-time revenue {compactPrice(s.revenue)} from {s.orders.toLocaleString()} orders</span>
            </Kpi>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <AlertLink to="/orders?status=CONFIRMED" icon={<Truck size={21} />} tone="bg-brand-50 text-brand-600" title={`${s.toFulfil} to fulfil`} text={s.toFulfil ? "Paid orders waiting to ship" : "You're all caught up"} />
            <AlertLink to="/products?status=low" icon={<AlertTriangle size={21} />} tone="bg-amber-50 text-amber-600" title={`${s.lowStock} low on stock`} text={`${s.lowStockThreshold} or fewer units left`} />
            <AlertLink to="/products?status=out" icon={<PackageX size={21} />} tone="bg-red-50 text-red-600" title={`${s.outOfStock} sold out`} text={s.outOfStock ? "Restock to keep selling" : "Nothing is sold out"} />
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <section className="card p-6 xl:col-span-2" aria-labelledby="rev-title">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 id="rev-title" className="text-base font-bold">Revenue</h2>
                  <p className="text-sm text-ink-500">Paid orders, last 30 days</p>
                </div>
                <p className="font-display text-xl font-extrabold">{formatPrice(s.last30Days.revenue)}</p>
              </div>
              <AreaChart data={s.revenueByDay} />
            </section>

            <section className="card p-6" aria-labelledby="status-title">
              <h2 id="status-title" className="mb-5 text-base font-bold">Orders by status</h2>
              <StatusDonut counts={s.ordersByStatus} />
            </section>
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <section className="card overflow-hidden xl:col-span-2" aria-labelledby="recent-title">
              <div className="flex items-center justify-between px-6 py-5">
                <h2 id="recent-title" className="text-base font-bold">Recent orders</h2>
                <Link to="/orders" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">View all <ArrowRight size={15} /></Link>
              </div>
              {s.recentOrders.length === 0 ? (
                <EmptyState title="No orders yet">Orders will appear here as soon as customers check out.</EmptyState>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px]">
                    <tbody className="divide-y divide-ink-100 border-t border-ink-100">
                      {s.recentOrders.map((o) => (
                        <tr key={o.id} className="hover:bg-ink-50/60">
                          <td className="td">
                            <Link to={`/orders?search=${encodeURIComponent(o.orderNumber)}`} className="font-mono text-[13px] font-semibold text-brand-700 hover:underline">{o.orderNumber}</Link>
                            <p className="text-xs text-ink-500">{timeAgo(o.createdAt)}</p>
                          </td>
                          <td className="td"><p className="font-semibold">{o.user?.name ?? o.shippingName}</p></td>
                          <td className="td font-semibold tabular-nums">{formatPrice(o.totalAmount)}</td>
                          <td className="td text-right"><OrderBadge status={o.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <div className="space-y-6">
              <section className="card p-6" aria-labelledby="top-title">
                <h2 id="top-title" className="mb-4 text-base font-bold">Best sellers</h2>
                {s.topProducts.length === 0 ? (
                  <p className="text-sm text-ink-500">Sales data will show up here after your first paid order.</p>
                ) : (
                  <ul className="space-y-4">
                    {s.topProducts.map((p, i) => (
                      <li key={p.id} className="flex items-center gap-3">
                        <span className="w-4 text-center text-xs font-bold text-ink-400">{i + 1}</span>
                        <Thumb src={p.image} size={42} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">{p.name}</p>
                          <p className="text-xs text-ink-500">{formatPrice(p.price)}</p>
                        </div>
                        <span className="badge badge-violet">{p.unitsSold} sold</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="card p-6" aria-labelledby="low-title">
                <div className="mb-4 flex items-center justify-between">
                  <h2 id="low-title" className="text-base font-bold">Needs restocking</h2>
                  <Link to="/products?status=low" className="text-sm font-semibold text-brand-700 hover:underline">See all</Link>
                </div>
                {s.lowStockProducts.length === 0 ? (
                  <p className="text-sm text-ink-500">Every product is comfortably in stock.</p>
                ) : (
                  <ul className="space-y-3.5">
                    {s.lowStockProducts.map((p) => (
                      <li key={p.id} className="flex items-center gap-3">
                        <Thumb src={p.images[0]} size={38} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">{p.name}</p>
                          <p className="font-mono text-xs text-ink-500">{p.sku}</p>
                        </div>
                        <span className={`badge ${p.stock === 0 ? "badge-red" : "badge-amber"}`}>{p.stock === 0 ? "Sold out" : `${p.stock} left`}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
