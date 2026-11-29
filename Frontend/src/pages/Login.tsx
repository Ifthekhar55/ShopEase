import { FormEvent, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { ShoppingBag, Mail, Lock, User as UserIcon, Phone, ArrowRight, Eye, EyeOff, Truck, ShieldCheck, Heart } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { apiFetch, errorMessage } from "../lib/api";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import type { User } from "../types";
import { PageLoader } from "../components/PageLoader";

/** Only allow same-site relative redirects (blocks //evil.com and absolute URLs). */
const safeRedirect = (value: string | null): string => (value && value.startsWith("/") && !value.startsWith("//") ? value : "/");

export default function Login() {
  const [params] = useSearchParams();
  const redirect = safeRedirect(params.get("redirect"));
  const { user, loading: authLoading, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [isLogin, setIsLogin] = useState(params.get("mode") !== "register");
  useDocumentTitle(isLogin ? "Sign in" : "Create account");

  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);

  if (authLoading) return <PageLoader />;
  if (user && !busy) return <Navigate to={redirect} replace />;

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!isLogin && form.name.trim().length < 2) e.name = "Enter your full name.";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = "Enter a valid email address.";
    if (!isLogin && form.password.length < 6) e.password = "Use at least 6 characters.";
    if (isLogin && !form.password) e.password = "Enter your password.";
    return e;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    const found = validate();
    setErrors(found);
    setServerError("");
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      const payload = isLogin
        ? { email: form.email.trim(), password: form.password }
        : { name: form.name.trim(), email: form.email.trim(), password: form.password, phone: form.phone.trim() || undefined };
      const data = await apiFetch<{ user: User; accessToken: string }>(isLogin ? "/auth/login" : "/auth/register", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      login(data);
      toast.success(isLogin ? `Welcome back, ${data.user.name.split(" ")[0]}!` : "Your account is ready. Welcome to ShopEase!");
      navigate(redirect, { replace: true });
    } catch (err) {
      setServerError(errorMessage(err, "We couldn't sign you in."));
      setBusy(false);
    }
  };

  const switchMode = () => {
    setIsLogin((v) => !v);
    setErrors({});
    setServerError("");
  };

  const err = (k: string) => errors[k] && <small className="field-error">{errors[k]}</small>;

  return (
    <div className="auth-page">
      <aside className="auth-visual">
        <Link to="/" className="logo on-dark" aria-label="ShopEase home">
          <ShoppingBag size={30} strokeWidth={2.4} />
          <span>
            Shop<span className="logo-accent">Ease</span>
          </span>
        </Link>
        <div>
          <h1>Shopping made simple, stylish and easy.</h1>
          <ul>
            <li>
              <Truck size={20} /> Free delivery across Bangladesh
            </li>
            <li>
              <ShieldCheck size={20} /> Secure payments with SSLCommerz
            </li>
            <li>
              <Heart size={20} /> Save favorites and track every order
            </li>
          </ul>
        </div>
      </aside>

      <section className="auth-panel">
        <div className="auth-box">
          <h2>{isLogin ? "Welcome back" : "Create your account"}</h2>
          <p className="muted">{isLogin ? "Sign in to see your cart, wishlist and orders." : "It takes less than a minute."}</p>

          {serverError && (
            <div className="alert alert-error" role="alert">
              {serverError}
            </div>
          )}

          <form onSubmit={submit} noValidate>
            {!isLogin && (
              <label className={`field ${errors.name ? "has-error" : ""}`}>
                <span>Full name</span>
                <div className="input-icon">
                  <UserIcon size={18} />
                  <input value={form.name} onChange={set("name")} autoComplete="name" aria-invalid={Boolean(errors.name)} />
                </div>
                {err("name")}
              </label>
            )}

            <label className={`field ${errors.email ? "has-error" : ""}`}>
              <span>Email</span>
              <div className="input-icon">
                <Mail size={18} />
                <input type="email" value={form.email} onChange={set("email")} autoComplete="email" placeholder="you@example.com" aria-invalid={Boolean(errors.email)} />
              </div>
              {err("email")}
            </label>

            {!isLogin && (
              <label className="field">
                <span>Mobile number (optional)</span>
                <div className="input-icon">
                  <Phone size={18} />
                  <input type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" placeholder="01712345678" />
                </div>
              </label>
            )}

            <label className={`field ${errors.password ? "has-error" : ""}`}>
              <span>Password</span>
              <div className="input-icon">
                <Lock size={18} />
                <input
                  type={show ? "text" : "password"}
                  value={form.password}
                  onChange={set("password")}
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  aria-invalid={Boolean(errors.password)}
                />
                <button type="button" className="toggle" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}>
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {err("password")}
            </label>

            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
              {busy ? "Please wait…" : isLogin ? "Sign in" : "Create account"} {!busy && <ArrowRight size={18} />}
            </button>
          </form>

          <p className="auth-switch">
            {isLogin ? "New to ShopEase?" : "Already have an account?"}{" "}
            <button type="button" className="link-btn" onClick={switchMode}>
              {isLogin ? "Create an account" : "Sign in"}
            </button>
          </p>
        </div>
      </section>
    </div>
  );
}
