import { useState } from "react";
import { Link } from "react-router-dom";
import { Heart, ShoppingBag } from "lucide-react";
import type { Product } from "../types";
import { formatPrice } from "../lib/format";
import { PLACEHOLDER_IMAGE, onImageError } from "../lib/placeholder";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { Stars } from "./Stars";

export function ProductCard({ product }: { product: Product }) {
  const { addToCart } = useCart();
  const wishlist = useWishlist();
  const [adding, setAdding] = useState(false);

  const outOfStock = product.stock <= 0;
  const saved = wishlist.has(product.id);
  const href = `/product/${product.slug}`;

  const handleAdd = async () => {
    setAdding(true);
    await addToCart(product.id, 1);
    setAdding(false);
  };

  return (
    <article className="product-card">
      <div className="product-media">
        <Link to={href} tabIndex={-1} aria-hidden="true">
          <img src={product.images[0] || PLACEHOLDER_IMAGE} alt="" loading="lazy" onError={onImageError} />
        </Link>

        <div className="product-badges">
          {outOfStock ? (
            <span className="badge badge-muted">Sold out</span>
          ) : (
            <>
              {product.discountPercent > 0 && <span className="badge badge-sale">{product.discountPercent}% off</span>}
              {product.stock <= 5 && <span className="badge badge-warn">Only {product.stock} left</span>}
            </>
          )}
        </div>

        <button
          type="button"
          className={`wish-btn ${saved ? "saved" : ""}`}
          onClick={() => wishlist.toggle(product.id)}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
        >
          <Heart size={18} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>

      <div className="product-body">
        {product.category && <span className="product-cat">{product.category.name}</span>}
        <h3 className="product-name">
          <Link to={href}>{product.name}</Link>
        </h3>

        {product.numReviews > 0 && (
          <div className="product-rating">
            <Stars value={product.rating} size={14} />
            <span>({product.numReviews})</span>
          </div>
        )}

        <div className="price-row">
          <strong>{formatPrice(product.price)}</strong>
          {product.discountPercent > 0 && <del>{formatPrice(product.originalPrice)}</del>}
        </div>

        <button type="button" className="btn btn-soft btn-block" onClick={handleAdd} disabled={outOfStock || adding}>
          <ShoppingBag size={17} />
          {outOfStock ? "Sold out" : adding ? "Adding…" : "Add to cart"}
        </button>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="product-card skeleton-card" aria-hidden="true">
      <div className="product-media skeleton" />
      <div className="product-body">
        <span className="skeleton line w40" />
        <span className="skeleton line w80" />
        <span className="skeleton line w50" />
        <span className="skeleton block" />
      </div>
    </div>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="product-grid">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="product-grid">
      {Array.from({ length: count }, (_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}
