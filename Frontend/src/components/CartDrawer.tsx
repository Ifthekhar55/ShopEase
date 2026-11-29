import { useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShoppingBag, X, ArrowRight, Trash2, AlertTriangle } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useOverlay } from "../hooks/useOverlay";
import { formatPrice } from "../lib/format";
import { PLACEHOLDER_IMAGE, onImageError } from "../lib/placeholder";
import { QuantityStepper } from "./QuantityStepper";

export function CartDrawer() {
  const { cart, itemCount, subtotal, isOpen, closeCart, updateItem, removeItem, busyIds } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const closeBtn = useRef<HTMLButtonElement>(null);

  useOverlay(isOpen, closeCart);
  useEffect(() => {
    if (isOpen) closeBtn.current?.focus();
  }, [isOpen]);

  if (!isOpen) return null;

  const items = cart?.items ?? [];
  const hasProblem = items.some((i) => !i.product.isActive || i.product.stock < i.quantity);

  return (
    <div className="overlay" onClick={closeCart}>
      <aside className="cart-drawer" role="dialog" aria-modal="true" aria-label="Shopping cart" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <h2>Your cart{itemCount > 0 && <span className="drawer-count"> ({itemCount})</span>}</h2>
          <button ref={closeBtn} type="button" className="icon-btn" onClick={closeCart} aria-label="Close cart">
            <X size={20} />
          </button>
        </div>

        {!user ? (
          <div className="drawer-empty">
            <ShoppingBag size={44} />
            <p>Sign in to see your cart</p>
            <Link className="btn btn-primary" to="/login" onClick={closeCart}>
              Sign in
            </Link>
          </div>
        ) : items.length === 0 ? (
          <div className="drawer-empty">
            <ShoppingBag size={44} />
            <p>Your cart is empty</p>
            <Link className="btn btn-primary" to="/shop" onClick={closeCart}>
              Start shopping
            </Link>
          </div>
        ) : (
          <>
            <ul className="cart-list">
              {items.map((item) => {
                const unavailable = !item.product.isActive || item.product.stock === 0;
                const short = !unavailable && item.product.stock < item.quantity;
                const busy = busyIds.has(item.id);
                return (
                  <li className={`cart-row ${busy ? "is-busy" : ""}`} key={item.id}>
                    <Link to={`/product/${item.product.slug}`} onClick={closeCart} className="cart-thumb">
                      <img src={item.product.images?.[0] || PLACEHOLDER_IMAGE} alt="" onError={onImageError} />
                    </Link>
                    <div className="cart-info">
                      <Link to={`/product/${item.product.slug}`} onClick={closeCart} className="cart-name">
                        {item.product.name}
                      </Link>
                      <span className="cart-price">{formatPrice(item.unitPrice)}</span>
                      {(unavailable || short) && (
                        <span className="cart-warn">
                          <AlertTriangle size={14} />
                          {unavailable ? "No longer available" : `Only ${item.product.stock} left`}
                        </span>
                      )}
                      <div className="cart-controls">
                        <QuantityStepper
                          size="sm"
                          value={item.quantity}
                          max={Math.max(item.product.stock, 1)}
                          disabled={busy || unavailable}
                          onChange={(q) => updateItem(item.id, q)}
                        />
                        <button
                          type="button"
                          className="link-btn danger"
                          onClick={() => removeItem(item.id)}
                          disabled={busy}
                          aria-label={`Remove ${item.product.name}`}
                        >
                          <Trash2 size={15} /> Remove
                        </button>
                      </div>
                    </div>
                    <strong className="cart-line">{formatPrice(item.lineTotal)}</strong>
                  </li>
                );
              })}
            </ul>

            <div className="cart-bottom">
              <div className="subtotal">
                <span>Subtotal</span>
                <b>{formatPrice(subtotal)}</b>
              </div>
              <p className="muted">Shipping is free. Taxes are included.</p>
              <button
                type="button"
                className="btn btn-primary btn-lg btn-block"
                disabled={hasProblem}
                onClick={() => {
                  closeCart();
                  navigate("/checkout");
                }}
              >
                Checkout <ArrowRight size={18} />
              </button>
              {hasProblem && <p className="form-error">Update or remove the unavailable items to continue.</p>}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
