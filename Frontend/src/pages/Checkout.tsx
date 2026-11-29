import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Lock, MapPin, ShoppingBag, AlertTriangle } from "lucide-react";
import { apiFetch, errorMessage } from "../lib/api";
import { useApi } from "../hooks/useApi";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { formatPrice } from "../lib/format";
import { PLACEHOLDER_IMAGE, onImageError } from "../lib/placeholder";
import type { Address } from "../types";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { AddressErrors, AddressForm, AddressValues, emptyAddress, normalizePhone, validateAddress } from "../components/AddressForm";
import { EmptyState } from "../components/EmptyState";
import { PageLoader } from "../components/PageLoader";

export default function Checkout() {
  useDocumentTitle("Checkout");
  const { user } = useAuth();
  const { cart, loading: cartLoading, subtotal, itemCount } = useCart();
  const toast = useToast();
  const addresses = useApi<Address[]>("/profile/addresses");

  const [selected, setSelected] = useState<string | "new" | null>(null);
  const [form, setForm] = useState<AddressValues>(() => emptyAddress(user));
  const [errors, setErrors] = useState<AddressErrors>({});
  const [saveForLater, setSaveForLater] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  // Pick the default (or first) saved address once they've loaded.
  useEffect(() => {
    if (selected !== null || addresses.loading) return;
    const list = addresses.data ?? [];
    setSelected(list.find((a) => a.isDefault)?.id ?? list[0]?.id ?? "new");
  }, [addresses.data, addresses.loading, selected]);

  // If the customer returns from the payment page with the back button, unlock the form.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => e.persisted && setSubmitting(false);
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const items = cart?.items ?? [];
  const blocked = useMemo(() => items.some((i) => !i.product.isActive || i.product.stock < i.quantity), [items]);

  if (cart === null && cartLoading) return <PageLoader />;

  if (itemCount === 0) {
    return (
      <div className="page">
        <EmptyState
          icon={<ShoppingBag size={40} />}
          title="Your cart is empty"
          action={
            <Link className="btn btn-primary" to="/shop">
              Start shopping
            </Link>
          }
        >
          Add something to your cart and come back to check out.
        </EmptyState>
      </div>
    );
  }

  const savedAddresses = addresses.data ?? [];
  const usingNew = selected === "new";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting || blocked) return;
    setServerError("");

    let shipping: AddressValues | Address | undefined;
    if (usingNew) {
      const found = validateAddress(form);
      setErrors(found);
      if (Object.keys(found).length > 0) {
        document.getElementById("checkout-address")?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      shipping = { ...form, phone: normalizePhone(form.phone) };
    } else {
      shipping = savedAddresses.find((a) => a.id === selected);
    }
    if (!shipping) {
      setServerError("Choose a delivery address to continue.");
      return;
    }

    setSubmitting(true);
    try {
      if (usingNew && saveForLater) {
        // Best effort: a failure to save the address must not block the order.
        await apiFetch("/profile/addresses", {
          method: "POST",
          body: JSON.stringify({ ...shipping, isDefault: savedAddresses.length === 0 }),
        }).catch(() => undefined);
      }

      const res = await apiFetch<{ gatewayUrl: string }>("/orders/checkout", {
        method: "POST",
        body: JSON.stringify({
          shippingName: shipping.fullName.trim(),
          shippingPhone: normalizePhone(shipping.phone),
          shippingStreet: shipping.street.trim(),
          shippingCity: shipping.city.trim(),
          shippingState: shipping.state,
          shippingPostal: shipping.postalCode.trim(),
          shippingCountry: shipping.country || "Bangladesh",
        }),
      });

      // Hand off to SSLCommerz. Leave `submitting` on so the button can't be double-clicked.
      window.location.href = res.gatewayUrl;
    } catch (err) {
      const message = errorMessage(err, "We couldn't start your payment.");
      setServerError(message);
      toast.error(message);
      setSubmitting(false);
    }
  };

  return (
    <div className="page checkout-page">
      <header className="page-head">
        <h1>Checkout</h1>
        <p>Confirm where to send your order, then pay securely.</p>
      </header>

      <form className="checkout-layout" onSubmit={submit} noValidate>
        <div className="checkout-main">
          <section className="panel" id="checkout-address" aria-labelledby="ship-title">
            <h2 id="ship-title">
              <MapPin size={20} /> Delivery address
            </h2>

            {addresses.loading ? (
              <p className="muted">Loading your saved addresses…</p>
            ) : (
              <>
                {savedAddresses.length > 0 && (
                  <div className="address-options" role="radiogroup" aria-label="Saved addresses">
                    {savedAddresses.map((a) => (
                      <label key={a.id} className={`address-option ${selected === a.id ? "selected" : ""}`}>
                        <input type="radio" name="address" checked={selected === a.id} onChange={() => setSelected(a.id)} />
                        <span>
                          <b>
                            {a.fullName} <em>{a.label}</em>
                          </b>
                          <small>
                            {a.street}, {a.city}, {a.state} {a.postalCode}
                          </small>
                          <small>{a.phone}</small>
                        </span>
                      </label>
                    ))}
                    <label className={`address-option ${usingNew ? "selected" : ""}`}>
                      <input type="radio" name="address" checked={usingNew} onChange={() => setSelected("new")} />
                      <span>
                        <b>Use a different address</b>
                      </span>
                    </label>
                  </div>
                )}

                {usingNew && (
                  <>
                    <AddressForm values={form} errors={errors} onChange={setForm} idPrefix="ck" />
                    <label className="check">
                      <input type="checkbox" checked={saveForLater} onChange={(e) => setSaveForLater(e.target.checked)} />
                      <span>Save this address for next time</span>
                    </label>
                  </>
                )}
              </>
            )}
          </section>

          <section className="panel" aria-labelledby="pay-title">
            <h2 id="pay-title">
              <Lock size={20} /> Payment
            </h2>
            <p className="muted">
              You'll be taken to SSLCommerz to pay securely. We never see or store your card or mobile banking details.
            </p>
          </section>
        </div>

        <aside className="checkout-summary panel" aria-labelledby="sum-title">
          <h2 id="sum-title">Order summary</h2>
          <ul className="summary-items">
            {items.map((i) => (
              <li key={i.id}>
                <div className="summary-thumb">
                  <img src={i.product.images?.[0] || PLACEHOLDER_IMAGE} alt="" onError={onImageError} />
                  <span className="summary-qty">{i.quantity}</span>
                </div>
                <span className="summary-name">{i.product.name}</span>
                <b>{formatPrice(i.lineTotal)}</b>
              </li>
            ))}
          </ul>

          <dl className="totals">
            <div>
              <dt>Subtotal</dt>
              <dd>{formatPrice(subtotal)}</dd>
            </div>
            <div>
              <dt>Shipping</dt>
              <dd className="free">Free</dd>
            </div>
            <div className="grand">
              <dt>Total</dt>
              <dd>{formatPrice(subtotal)}</dd>
            </div>
          </dl>

          {blocked && (
            <p className="form-error" role="alert">
              <AlertTriangle size={16} /> Some items are unavailable or low on stock.{" "}
              <button type="button" className="link-btn" onClick={() => document.querySelector<HTMLButtonElement>('[aria-label^="Open cart"]')?.click()}>
                Review your cart
              </button>
            </p>
          )}
          {serverError && (
            <p className="form-error" role="alert">
              {serverError}
            </p>
          )}

          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting || blocked || addresses.loading}>
            {submitting ? "Redirecting to payment…" : `Pay ${formatPrice(subtotal)}`}
          </button>
          <p className="secure-note">
            <Lock size={14} /> Encrypted and secure
          </p>
        </aside>
      </form>
    </div>
  );
}
