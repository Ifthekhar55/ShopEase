import { Link } from "react-router-dom";
import { Package, ChevronRight } from "lucide-react";
import { useApi } from "../hooks/useApi";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { formatDate, formatPrice } from "../lib/format";
import { PLACEHOLDER_IMAGE, onImageError } from "../lib/placeholder";
import { STATUS_LABEL, STATUS_TONE } from "../lib/orders";
import type { Order } from "../types";
import { EmptyState, ErrorState } from "../components/EmptyState";

export default function Orders() {
  useDocumentTitle("My orders");
  const { data, error, loading, reload } = useApi<Order[]>("/orders");

  return (
    <div className="page narrow">
      <header className="page-head">
        <h1>My orders</h1>
        <p>Track your purchases and see what's on its way.</p>
      </header>

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading ? (
        <ul className="order-list">
          {[0, 1, 2].map((i) => (
            <li key={i} className="skeleton order-skeleton" />
          ))}
        </ul>
      ) : !data || data.length === 0 ? (
        <EmptyState
          icon={<Package size={40} />}
          title="No orders yet"
          action={
            <Link className="btn btn-primary" to="/shop">
              Start shopping
            </Link>
          }
        >
          When you place an order, it will show up here.
        </EmptyState>
      ) : (
        <ul className="order-list">
          {data.map((o) => (
            <li key={o.id}>
              <Link to={`/orders/${o.id}`} className="order-card">
                <div className="order-card-head">
                  <div>
                    <b>{o.orderNumber}</b>
                    <small>Placed {formatDate(o.createdAt)}</small>
                  </div>
                  <span className={`pill pill-${STATUS_TONE[o.status]}`}>{STATUS_LABEL[o.status]}</span>
                </div>
                <div className="order-card-body">
                  <div className="order-thumbs">
                    {o.items.slice(0, 4).map((i) => (
                      <img key={i.id} src={i.image || PLACEHOLDER_IMAGE} alt={i.name} onError={onImageError} />
                    ))}
                    {o.items.length > 4 && <span className="more">+{o.items.length - 4}</span>}
                  </div>
                  <div className="order-card-total">
                    <small>{o.items.reduce((n, i) => n + i.quantity, 0)} items</small>
                    <b>{formatPrice(o.totalAmount)}</b>
                  </div>
                  <ChevronRight size={20} aria-hidden="true" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
