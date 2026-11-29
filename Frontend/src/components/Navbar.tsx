import { FormEvent, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Search, ShoppingBag, UserRound, Heart, Menu, X, LogOut, Package, Settings, ChevronDown } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { useToast } from "../context/ToastContext";
import { initials } from "../lib/format";

const LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/shop", label: "Shop" },
  { to: "/categories", label: "Categories" },
  { to: "/contact", label: "Contact" },
];

export function Navbar() {
  const { user, logout } = useAuth();
  const { itemCount, openCart } = useCart();
  const wishlist = useWishlist();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [query, setQuery] = useState("");
  const accountRef = useRef<HTMLDivElement>(null);

  // Keep the search box in sync with /shop?search=…
  useEffect(() => {
    setQuery(location.pathname === "/shop" ? new URLSearchParams(location.search).get("search") ?? "" : "");
  }, [location.pathname, location.search]);

  useEffect(() => {
    setMenuOpen(false);
    setAccountOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!accountOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!accountRef.current?.contains(e.target as Node)) setAccountOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setAccountOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [accountOpen]);

  const submitSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : "/shop");
  };

  const handleLogout = async () => {
    setAccountOpen(false);
    setMenuOpen(false);
    await logout();
    toast.info("You've been signed out.");
    navigate("/");
  };

  return (
    <header className="header">
      <div className="header-inner">
        <Link className="logo" to="/" aria-label="ShopEase home">
          <ShoppingBag size={28} strokeWidth={2.4} />
          <span>
            Shop<span className="logo-accent">Ease</span>
          </span>
        </Link>

        <form className="search" role="search" onSubmit={submitSearch}>
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products"
            aria-label="Search products"
          />
          {query && (
            <button type="button" className="search-clear" onClick={() => setQuery("")} aria-label="Clear search">
              <X size={16} />
            </button>
          )}
        </form>

        <nav className="nav" aria-label="Main">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => (isActive ? "active" : undefined)}>
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="header-actions">
          <Link to="/wishlist" className="icon-btn has-count" aria-label={`Wishlist, ${wishlist.count} items`}>
            <Heart size={21} />
            {wishlist.count > 0 && <span className="count">{wishlist.count}</span>}
          </Link>
          <button type="button" className="icon-btn has-count" onClick={openCart} aria-label={`Open cart, ${itemCount} items`}>
            <ShoppingBag size={21} />
            {itemCount > 0 && <span className="count">{itemCount}</span>}
          </button>

          {user ? (
            <div className="account" ref={accountRef}>
              <button
                type="button"
                className="account-trigger"
                onClick={() => setAccountOpen((o) => !o)}
                aria-expanded={accountOpen}
                aria-haspopup="menu"
              >
                {user.avatar ? <img src={user.avatar} alt="" className="avatar" /> : <span className="avatar avatar-initials">{initials(user.name)}</span>}
                <span className="account-name">{user.name.split(" ")[0]}</span>
                <ChevronDown size={14} />
              </button>
              {accountOpen && (
                <div className="menu" role="menu">
                  <div className="menu-head">
                    <b>{user.name}</b>
                    <span>{user.email}</span>
                  </div>
                  <Link role="menuitem" to="/account">
                    <Settings size={16} /> Account settings
                  </Link>
                  <Link role="menuitem" to="/orders">
                    <Package size={16} /> My orders
                  </Link>
                  <Link role="menuitem" to="/wishlist">
                    <Heart size={16} /> Wishlist
                  </Link>
                  <button role="menuitem" type="button" onClick={handleLogout}>
                    <LogOut size={16} /> Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="btn btn-primary btn-sm signin">
              <UserRound size={16} /> Sign in
            </Link>
          )}

          <button
            type="button"
            className="icon-btn mobile-menu"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="mobile-panel">
          <form className="search" role="search" onSubmit={submitSearch}>
            <Search size={18} aria-hidden="true" />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products" aria-label="Search products" />
          </form>
          <nav aria-label="Mobile">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => (isActive ? "active" : undefined)}>
                {l.label}
              </NavLink>
            ))}
            {user ? (
              <>
                <NavLink to="/orders">My orders</NavLink>
                <NavLink to="/wishlist">Wishlist</NavLink>
                <NavLink to="/account">Account settings</NavLink>
                <button type="button" onClick={handleLogout}>
                  Sign out
                </button>
              </>
            ) : (
              <NavLink to="/login">Sign in</NavLink>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
