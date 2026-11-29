import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Check } from "lucide-react";
import { useApi } from "../hooks/useApi";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { formatDate, formatDateTime, formatPrice } from "../lib/format";
import { PLACEHOLDER_IMAGE, onImageError } from "../lib/placeholder";
import { FULFILMENT_STEPS, PAYMENT_LABEL, STATUS_LABEL, STATUS_TONE } from "../lib/orders";
import type { Order } from "../types";
import { ErrorState } from "../components/EmptyState";
import { PageLoader } from "../components/PageLoader";

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: order, error, loading, reload } = useApi<Order>(id ? `/orders/${encodeURIComponent(id)}` : null);
  useDocumentTitle(order ? `Order ${order.orderNumber}` : "Order");

  if (loading && !order) return <PageLoader />;
  if (error || !order) {
    return (
      <div className="page narrow">
        <ErrorState message={error ?? "We couldn't find that order."} onRetry={reload} />
        <p className="center">
          <Link className="btn btn-ghost" to="/orders">
            Back to my orders
          </Link>
        </p>
      </div>
    );
  }

  const stepIndex = FULFILMENT_STEPS.indexOf(order.status);
  const showTracker = order.status !== "CANCELLED" && order.status !== "PENDING";

  return (
    <div className="page narrow">
      <Link className="back-link" to="/orders">
        <ArrowLeft size={16} /> My orders
      </Link>

      <header className="page-head row">
        <div>
          <h1>Order {order.orderNumber}</h1>
          <p>Placed {formatDateTime(order.createdAt)}</p>
        </div>
        <span className={`pill pill-${STATUS_TONE[order.status]} lg`}>{STATUS_LABEL[order.status]}</span>
      </header>

      {showTracker && (
        <ol className="tracker" aria-label="Order progress">
          {FULFILMENT_STEPS.map((s, i) => (
            <li key={s} className={i < stepIndex ? "done" : i === stepIndex ? "current" : ""} aria-current={i === stepIndex ? "step" : undefined}>
              <span className="tracker-dot">{i < stepIndex ? <Check size={14} /> : null}</span>
              <span>{STATUS_LABEL[s]}</span>
            </li>
          ))}
        </ol>
      )}

      <section className="panel">
        <h2>Items</h2>
        <ul className="summary-items">
          {order.items.map((i) => (
            <li key={i.id}>
              <div className="summary-thumb">
                <img src={i.image || PLACEHOLDER_IMAGE} alt="" onError={onImageError} />
                <span className="summary-qty">{i.quantity}</span>
              </div>
              <span className="summary-name">{i.name}</span>
              <b>{formatPrice(Number(i.price) * i.quantity)}</b>
            </li>
          ))}
        </ul>
        <dl className="totals">
          <div>
            <dt>Subtotal</dt>
            <dd>{formatPrice(order.subtotal)}</dd>
          </div>
          <div>
            <dt>Shipping</dt>
            <dd className={Number(order.shippingFee) === 0 ? "free" : undefined}>{Number(order.shippingFee) === 0 ? "Free" : formatPrice(order.shippingFee)}</dd>
          </div>
          <div className="grand">
            <dt>Total</dt>
            <dd>{formatPrice(order.totalAmount)}</dd>
          </div>
        </dl>
      </section>

      <div className="two-col">
        <section className="panel">
          <h2>Delivery address</h2>
          <address>
            <b>{order.shippingName}</b>
            <br />
            {order.shippingStreet}
            <br />
            {order.shippingCity}, {order.shippingState} {order.shippingPostal}
            <br />
            {order.shippingCountry}
            <br />
            <span className="muted">{order.shippingPhone}</span>
          </address>
        </section>
        <section className="panel">
          <h2>Payment</h2>
          <p>
            <span className={`pill pill-${order.paymentStatus === "PAID" ? "good" : order.paymentStatus === "PENDING" ? "warn" : "bad"}`}>
              {PAYMENT_LABEL[order.paymentStatus]}
            </span>
          </p>
          {order.paymentMethod && <p className="muted">Paid with {order.paymentMethod}</p>}
          {order.paidAt && <p className="muted">on {formatDate(order.paidAt)}</p>}
        </section>
      </div>
    </div>
  );
}
