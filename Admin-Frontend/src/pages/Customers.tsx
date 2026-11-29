import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Mail, Phone, SearchX, ShieldCheck, UserCheck, UserX, Users } from "lucide-react";
import { useApi } from "../hooks/useApi";
import { useDebounce } from "../hooks/useDebounce";
import { apiFetch, errorMessage, qs } from "../lib/api";
import { formatDate, formatPrice } from "../lib/format";
import type { Customer, Pagination as PaginationT } from "../lib/types";
import { useAuth } from "../context/AuthContext";
import { useConfirm } from "../context/ConfirmContext";
import { useToast } from "../context/ToastContext";
import { Pagination } from "../components/Pagination";
import { Avatar, EmptyState, ErrorState, PageHeader, SearchInput, TableSkeleton } from "../components/ui";

interface Response {
  users: Customer[];
  pagination: PaginationT;
}

const PAGE_SIZE = 15;

export default function Customers() {
  useEffect(() => {
    document.title = "Customers | ShopEase Admin";
  }, []);

  const { user: me } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get("page")) || 1);
  const role = params.get("role") ?? "";
  const urlSearch = params.get("search") ?? "";

  const [search, setSearch] = useState(urlSearch);
  const debounced = useDebounce(search);
  useEffect(() => {
    if (debounced !== urlSearch) {
      const next = new URLSearchParams(params);
      debounced ? next.set("search", debounced) : next.delete("search");
      next.delete("page");
      setParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const { data, error, loading, refreshing, reload } = useApi<Response>(`/admin/users${qs({ page, limit: PAGE_SIZE, search: urlSearch, role })}`);

  const setParam = (k: string, v: string | null, keepPage = false) => {
    const next = new URLSearchParams(params);
    v ? next.set(k, v) : next.delete(k);
    if (!keepPage) next.delete("page");
    setParams(next, { replace: true });
  };

  const toggle = async (u: Customer) => {
    const deactivate = u.isActive;
    const ok = await confirm({
      title: deactivate ? `Deactivate ${u.name}?` : `Reactivate ${u.name}?`,
      tone: deactivate ? "danger" : "primary",
      confirmLabel: deactivate ? "Deactivate" : "Reactivate",
      message: deactivate ? "They won't be able to sign in or place orders. Their order history is kept, and you can reactivate them any time." : "They'll be able to sign in and shop again.",
    });
    if (!ok) return;
    try {
      await apiFetch(`/admin/users/${u.id}`, { method: "PATCH", body: JSON.stringify({ isActive: !u.isActive }) });
      toast.success(deactivate ? "Account deactivated" : "Account reactivated");
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const filtered = Boolean(urlSearch || role);

  return (
    <>
      <PageHeader title="Customers" description="Everyone who has an account on your store." />

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-ink-100 px-5 py-4">
          <SearchInput value={search} onChange={setSearch} placeholder="Search name, email, phone…" />
          <select className="input !w-auto" value={role} onChange={(e) => setParam("role", e.target.value || null)} aria-label="Account type">
            <option value="">Everyone</option>
            <option value="USER">Customers</option>
            <option value="ADMIN">Admins</option>
          </select>
          {filtered && <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setSearch(""); setParams({}, { replace: true }); }}>Clear filters</button>}
        </div>

        {error && !data ? (
          <ErrorState message={error} onRetry={reload} />
        ) : loading && !data ? (
          <TableSkeleton rows={8} cols={5} />
        ) : data && data.users.length === 0 ? (
          <EmptyState icon={filtered ? <SearchX size={26} /> : <Users size={26} />} title={filtered ? "No matching customers" : "No customers yet"}>
            {filtered ? "Try a different search or clear the filters." : "Customers appear here when they create an account."}
          </EmptyState>
        ) : data ? (
          <div className={refreshing ? "opacity-60 transition" : "transition"}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px]">
                <thead className="bg-ink-50/70">
                  <tr><th className="th">Customer</th><th className="th">Contact</th><th className="th text-right">Orders</th><th className="th text-right">Total spent</th><th className="th">Joined</th><th className="th">Status</th><th className="th text-right">Action</th></tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {data.users.map((u) => {
                    const self = u.id === me?.id;
                    return (
                      <tr key={u.id} className={`hover:bg-ink-50/60 ${u.isActive ? "" : "bg-ink-50/50"}`}>
                        <td className="td">
                          <div className="flex items-center gap-3">
                            <Avatar name={u.name} src={u.avatar} size={38} />
                            <div className="min-w-0">
                              <p className="flex items-center gap-2 truncate font-semibold">{u.name}{u.role === "ADMIN" && <span className="badge badge-violet !py-0.5"><ShieldCheck size={11} /> Admin</span>}{self && <span className="text-xs font-medium text-ink-400">(you)</span>}</p>
                            </div>
                          </div>
                        </td>
                        <td className="td text-sm text-ink-600">
                          <p className="flex items-center gap-1.5"><Mail size={13} className="text-ink-400" /> {u.email}</p>
                          {u.phone && <p className="mt-0.5 flex items-center gap-1.5"><Phone size={13} className="text-ink-400" /> {u.phone}</p>}
                        </td>
                        <td className="td text-right tabular-nums">{u.orderCount}</td>
                        <td className="td text-right font-semibold tabular-nums">{u.totalSpent > 0 ? formatPrice(u.totalSpent) : <span className="font-normal text-ink-400">-</span>}</td>
                        <td className="td text-ink-600">{formatDate(u.createdAt)}</td>
                        <td className="td"><span className={`badge ${u.isActive ? "badge-green" : "badge-red"}`}>{u.isActive ? "Active" : "Deactivated"}</span></td>
                        <td className="td text-right">
                          {u.role === "ADMIN" || self ? (
                            <span className="text-xs text-ink-400">-</span>
                          ) : u.isActive ? (
                            <button type="button" className="btn btn-danger-soft btn-sm" onClick={() => toggle(u)}><UserX size={14} /> Deactivate</button>
                          ) : (
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => toggle(u)}><UserCheck size={14} /> Reactivate</button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination pagination={data.pagination} noun="accounts" onChange={(p) => setParam("page", p > 1 ? String(p) : null, true)} />
          </div>
        ) : null}
      </div>
    </>
  );
}
