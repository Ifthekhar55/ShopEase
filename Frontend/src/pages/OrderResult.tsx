import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { CheckCircle2, XCircle, Clock } from "lucide-react";
import { apiFetch } from "../lib/api";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { formatPrice } from "../lib/format";
import { PLACEHOLDER_IMAGE, onImageError } from "../lib/placeholder";
import type { Order } from "../types";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { PageLoader } from "../components/PageLoader";

type Kind = "success" | "fail" | "cancel";

export default function OrderResult({ kind }: { kind: Kind }) {
  const [params] = useSearchParams();
  const tranId = params.get("tran_id");
  const { user, loading: authLoading } = useAuth();
  const { refreshCart, openCart } = useCart();

  useDocumentTitle(kind === "success" ? "Order confirmed" : kind === "cancel" ? "Payment cancelled" : "Payment failed");

  const [order, setOrder] = useState<Order | null>(null);
  const [lookupFailed, setLookupFailed] = useState(false);
  const attempts = useRef(0);

  // The cart is cleared server-side on successful payment; sync the badge.
  useEffect(() => {
    if (user) void refreshCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Load the order. On success, poll briefly: the gateway's server notification can land a moment
  // after the customer's browser does, so the order may still read "pending" for a few seconds.
  useEffect(() => {
    if (!user || !tranId) return;
    let alive = true;
    let timer: number | undefined;

    const load = async () => {
      try {
        const o = await apiFetch<Order>(`/orders/${encodeURIComponent(tranId)}`);
        if (!alive) return;
        setOrder(o);
        if (kind === "success" && o.paymentStatus === "PENDING" && attempts.current++ < 6) {
          timer = window.setTimeout(load, 2500);
        }
      } catch {
        if (alive) setLookupFailed(true);
      }
    };
    void load();
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [user, tranId, kind]);

  if (authLoading) return <PageLoader />;
  if (!user) return <Navigate to={`/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`} replace />;

  const confirming = kind === "success" && order?.paymentStatus === "PENDING";
  const paid = kind === "success" && order?.paymentStatus === "PAID";

  return (
    <div className="page result-page">
      <div className={`result-card ${kind === "success" && !confirming ? "ok" : kind === "success" ? "wait" : "bad"}`}>
        {kind === "success" ? (
          confirming ? (
            <Clock size={56} aria-hidden="true" />
          ) : (
            <CheckCircle2 size={56} aria-hidden="true" />
          )
        ) : (
          <XCircle size={56} aria-hidden="true" />
        )}

        <h1>
          {kind === "success"
            ? confirming
              ? "Confirming your payment…"
              : "Thank you, your order is confirmed"
            : kind === "cancel"
              ? "Payment cancelled"
              : "Payment didn't go through"}
        </h1>

        <p>
          {kind === "success"
            ? confirming
              ? "This usually takes a few seconds. You can safely leave this page, and we'll email you once it's confirmed."
              : order
                ? `Order ${order.orderNumber} is on its way to being packed. We've emailed you the details.`
                : "We've emailed you the details."
            : "Your order wasn't placed and you haven't been charged by us. Your cart is still saved, so you can try again."}
        </p>

        {order && kind === "success" && (
          <div className="result-summary">
            <ul>
              {order.items.map((i) => (
                <li key={i.id}>
                  <img src={i.image || PLACEHOLDER_IMAGE} alt="" onError={onImageError} />
                  <span>
                    {i.name} <small>× {i.quantity}</small>
                  </span>
                  <b>{formatPrice(Number(i.price) * i.quantity)}</b>
                </li>
              ))}
            </ul>
            <div className="result-total">
              <span>{paid ? "Total paid" : "Total"}</span>
              <b>{formatPrice(order.totalAmount)}</b>
            </div>
          </div>
        )}

        {lookupFailed && kind === "success" && <p className="muted">We couldn't load the order details, but you can find it under My orders.</p>}

        <div className="result-actions">
          {kind === "success" ? (
            <>
              {order && (
                <Link className="btn btn-primary" to={`/orders/${order.id}`}>
                  View order
                </Link>
              )}
              <Link className="btn btn-ghost" to="/shop">
                Continue shopping
              </Link>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-primary" onClick={openCart}>
                Back to my cart
              </button>
              <Link className="btn btn-ghost" to="/shop">
                Continue shopping
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
