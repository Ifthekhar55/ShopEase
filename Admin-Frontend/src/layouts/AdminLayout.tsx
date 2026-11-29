import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { LayoutDashboard, Package, ShoppingCart, Users, FolderTree, LogOut, Menu, X, Store, ChevronDown } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useOverlay } from "../hooks/useOverlay";
import { STORE_URL } from "../lib/status";
import { Avatar } from "../components/ui";

const NAV = [
  { group: "Overview", items: [{ to: "/", label: "Dashboard", icon: LayoutDashboard, end: true }] },
  {
    group: "Catalog",
    items: [
      { to: "/products", label: "Products", icon: Package },
      { to: "/categories", label: "Categories", icon: FolderTree },
    ],
  },
  {
    group: "Sales",
    items: [
      { to: "/orders", label: "Orders", icon: ShoppingCart },
      { to: "/customers", label: "Customers", icon: Users },
    ],
  },
];

const TITLES: Record<string, string> = { "/": "Dashboard", "/products": "Products", "/categories": "Categories", "/orders": "Orders", "/customers": "Customers" };

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col bg-brand-950 text-ink-300">
      <Link to="/" onClick={onNavigate} className="flex h-16 shrink-0 items-center gap-3 border-b border-white/10 px-6">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white shadow-[0_6px_16px_rgba(101,37,239,.45)]">
          <Store size={19} />
        </span>
        <span className="font-display text-lg font-extrabold leading-none text-white">
          ShopEase<span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-300">Admin</span>
        </span>
      </Link>
      <nav className="flex-1 space-y-6 overflow-y-auto px-4 py-6" aria-label="Main">
        {NAV.map((g) => (
          <div key={g.group}>
            <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-500">{g.group}</p>
            <ul className="space-y-1">
              {g.items.map(({ to, label, icon: Icon, ...rest }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={"end" in rest}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                        isActive ? "bg-white/10 text-white" : "text-ink-300 hover:bg-white/5 hover:text-white"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && <span className="absolute -left-4 top-2 bottom-2 w-1 rounded-r-full bg-brand-400" />}
                        <Icon size={19} className={isActive ? "text-brand-300" : "text-ink-400 group-hover:text-brand-300"} />
                        {label}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <a href={STORE_URL} target="_blank" rel="noreferrer" className="mx-4 mb-4 flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-sm font-semibold text-ink-300 transition hover:bg-white/5 hover:text-white">
        <Store size={16} /> View storefront
      </a>
    </div>
  );
}

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useOverlay(mobileOpen, () => setMobileOpen(false));
  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const down = (e: MouseEvent) => !menuRef.current?.contains(e.target as Node) && setMenuOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", down);
      document.removeEventListener("keydown", key);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
        <Sidebar />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-[130] animate-fade bg-ink-900/60 lg:hidden" onMouseDown={() => setMobileOpen(false)}>
          <aside className="h-full w-72 max-w-[85%] animate-slide-left" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Navigation">
            <button type="button" className="absolute right-3 top-3 z-10 rounded-lg p-2 text-white/70 hover:text-white" onClick={() => setMobileOpen(false)} aria-label="Close menu">
              <X size={20} />
            </button>
            <Sidebar onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-ink-200/70 bg-white/85 px-4 backdrop-blur-md sm:px-8">
        <div className="flex items-center gap-3">
          <button type="button" className="icon-btn lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu size={22} />
          </button>
          <h2 className="font-display text-lg font-bold">{TITLES[location.pathname] ?? "Admin"}</h2>
        </div>

        <div className="relative" ref={menuRef}>
          <button type="button" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen} aria-haspopup="menu" className="flex items-center gap-2.5 rounded-full border border-ink-200 bg-white py-1 pl-1 pr-3 transition hover:border-brand-400">
            <Avatar name={user?.name ?? "Admin"} src={user?.avatar} size={32} />
            <span className="hidden text-sm font-semibold sm:block">{user?.name}</span>
            <ChevronDown size={15} className="text-ink-400" />
          </button>
          {menuOpen && (
            <div role="menu" className="absolute right-0 top-[calc(100%+8px)] w-64 animate-pop rounded-2xl border border-ink-200 bg-white p-2 shadow-pop">
              <div className="border-b border-ink-100 px-3 pb-3 pt-2">
                <p className="truncate text-sm font-bold">{user?.name}</p>
                <p className="truncate text-xs text-ink-500">{user?.email}</p>
              </div>
              <a role="menuitem" href={STORE_URL} target="_blank" rel="noreferrer" className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-ink-600 hover:bg-ink-50">
                <Store size={16} /> View storefront
              </a>
              <button role="menuitem" type="button" onClick={handleLogout} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50">
                <LogOut size={16} /> Sign out
              </button>
            </div>
          )}
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-8 sm:py-8">
        <Outlet />
      </main>
    </div>
  );
}
