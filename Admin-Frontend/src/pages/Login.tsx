import { FormEvent, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail, ShieldCheck, Store, BarChart3, Package, Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../lib/api";

export default function Login() {
  const { user, loading, login, expired } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!loading && user && !busy) return <Navigate to="/" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      await login(email, password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(errorMessage(err, "We couldn't sign you in."));
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-brand-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-brand-600/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-600 shadow-[0_8px_20px_rgba(101,37,239,.5)]">
            <Store size={21} />
          </span>
          <span className="font-display text-xl font-extrabold">
            ShopEase <span className="text-brand-300">Admin</span>
          </span>
        </div>
        <div className="relative max-w-md">
          <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight">Everything your store needs, in one place.</h1>
          <ul className="mt-8 space-y-4 text-ink-300">
            <li className="flex items-center gap-3"><BarChart3 size={20} className="text-brand-300" /> Live sales and revenue insights</li>
            <li className="flex items-center gap-3"><Package size={20} className="text-brand-300" /> Manage products, stock and orders</li>
            <li className="flex items-center gap-3"><ShieldCheck size={20} className="text-brand-300" /> Restricted to authorised staff</li>
          </ul>
        </div>
        <p className="relative text-sm text-ink-400">© {new Date().getFullYear()} ShopEase</p>
      </aside>

      <section className="grid place-items-center bg-ink-50 px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-600 text-white"><Store size={20} /></span>
            <span className="font-display text-xl font-extrabold">ShopEase <span className="text-brand-600">Admin</span></span>
          </div>

          <h2 className="text-3xl font-extrabold">Welcome back</h2>
          <p className="mt-2 text-sm text-ink-500">Sign in with your administrator account.</p>

          {expired && !error && (
            <p role="status" className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
              Your session has ended. Please sign in again.
            </p>
          )}
          {error && (
            <p role="alert" className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {error}
            </p>
          )}

          <form onSubmit={submit} className="mt-7 space-y-5" noValidate>
            <div>
              <label className="label" htmlFor="email">Email</label>
              <div className="relative">
                <Mail size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
                <input id="email" type="email" autoComplete="username" autoFocus className="input !pl-10" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@shopease.com" />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="password">Password</label>
              <div className="relative">
                <Lock size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
                <input id="password" type={show ? "text" : "password"} autoComplete="current-password" className="input !pl-10 !pr-11" value={password} onChange={(e) => setPassword(e.target.value)} />
                <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-ink-400 hover:text-ink-700">
                  {show ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>
            <button type="submit" className="btn btn-primary w-full !py-3" disabled={busy}>
              {busy ? <><Loader2 size={18} className="animate-spin" /> Signing in…</> : "Sign in"}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
