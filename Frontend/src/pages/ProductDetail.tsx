import { FormEvent, lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Heart, ShoppingBag, Truck, RotateCcw, ShieldCheck, ChevronRight, Box, Trash2 } from "lucide-react";
import { apiFetch, errorMessage } from "../lib/api";
import { useApi } from "../hooks/useApi";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { toProduct } from "../lib/mappers";
import { formatDate, formatPrice, initials } from "../lib/format";
import { PLACEHOLDER_IMAGE, onImageError } from "../lib/placeholder";
import type { Pagination, Product, Review } from "../types";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { useWishlist } from "../context/WishlistContext";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { ProductGrid } from "../components/ProductCard";
import { QuantityStepper } from "../components/QuantityStepper";
import { RatingInput, Stars } from "../components/Stars";
import { ErrorState } from "../components/EmptyState";
import { PageLoader } from "../components/PageLoader";

const ProductViewer3D = lazy(() => import("../components/ProductViewer3D"));

const REVIEWS_PER_PAGE = 5;

interface ReviewsResponse {
  reviews: Review[];
  pagination: Pick<Pagination, "page" | "totalPages" | "total">;
}

export default function ProductDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { data: raw, error, loading, reload } = useApi<Record<string, unknown>>(slug ? `/products/${encodeURIComponent(slug)}` : null);
  const product = useMemo<Product | null>(() => (raw ? toProduct(raw) : null), [raw]);

  useDocumentTitle(product?.name);

  if (loading && !product) return <PageLoader />;
  if (error || !product) {
    return (
      <div className="page">
        <ErrorState message={error ?? "We couldn't find that product."} onRetry={reload} />
        <p className="center">
          <Link className="btn btn-ghost" to="/shop">
            Back to shop
          </Link>
        </p>
      </div>
    );
  }

  // `key` resets gallery/quantity/reviews state when navigating between products.
  return <ProductView key={product.id} product={product} onRatingChanged={reload} />;
}

function ProductView({ product, onRatingChanged }: { product: Product; onRatingChanged: () => void }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const wishlist = useWishlist();
  const toast = useToast();

  const [active, setActive] = useState<number | "3d">(0);
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState<"add" | "buy" | null>(null);

  const outOfStock = product.stock <= 0;
  const saved = wishlist.has(product.id);
  const images = product.images.length ? product.images : [PLACEHOLDER_IMAGE];
  const has3D = Boolean(product.model3DUrl);

  const related = useApi<{ products: unknown[] }>(product.category ? `/products?category=${product.category.slug}&limit=5` : null);
  const relatedProducts = useMemo(
    () => (related.data?.products.map(toProduct) ?? []).filter((p) => p.id !== product.id).slice(0, 4),
    [related.data, product.id]
  );

  const handleAdd = async (buyNow: boolean) => {
    setBusy(buyNow ? "buy" : "add");
    const ok = await addToCart(product.id, qty);
    setBusy(null);
    if (ok && buyNow) navigate("/checkout");
  };

  return (
    <div className="page product-page">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <ChevronRight size={14} />
        <Link to="/shop">Shop</Link>
        {product.category && (
          <>
            <ChevronRight size={14} />
            <Link to={`/shop?category=${product.category.slug}`}>{product.category.name}</Link>
          </>
        )}
        <ChevronRight size={14} />
        <span aria-current="page">{product.name}</span>
      </nav>

      <div className="product-layout">
        <div className="gallery">
          <div className="gallery-stage">
            {active === "3d" && product.model3DUrl ? (
              <ErrorBoundary fallback={<div className="viewer-error">This 3D model couldn't be loaded.</div>}>
                <Suspense fallback={<div className="viewer-error">Loading 3D viewer…</div>}>
                  <ProductViewer3D url={product.model3DUrl} />
                </Suspense>
              </ErrorBoundary>
            ) : (
              <img src={images[typeof active === "number" ? active : 0]} alt={product.name} onError={onImageError} />
            )}
            {product.discountPercent > 0 && !outOfStock && <span className="badge badge-sale gallery-badge">{product.discountPercent}% off</span>}
          </div>

          {(images.length > 1 || has3D) && (
            <ul className="thumbs" aria-label="Product views">
              {images.map((src, i) => (
                <li key={src + i}>
                  <button type="button" className={active === i ? "active" : ""} onClick={() => setActive(i)} aria-label={`Show image ${i + 1}`} aria-pressed={active === i}>
                    <img src={src} alt="" onError={onImageError} />
                  </button>
                </li>
              ))}
              {has3D && (
                <li>
                  <button type="button" className={`thumb-3d ${active === "3d" ? "active" : ""}`} onClick={() => setActive("3d")} aria-pressed={active === "3d"}>
                    <Box size={22} />
                    <span>3D view</span>
                  </button>
                </li>
              )}
            </ul>
          )}
        </div>

        <div className="product-info">
          {product.category && (
            <Link className="product-cat" to={`/shop?category=${product.category.slug}`}>
              {product.category.name}
            </Link>
          )}
          <h1>{product.name}</h1>

          <div className="product-rating lg">
            {product.numReviews > 0 ? (
              <>
                <Stars value={product.rating} size={18} />
                <a href="#reviews">
                  {product.rating.toFixed(1)} ({product.numReviews} {product.numReviews === 1 ? "review" : "reviews"})
                </a>
              </>
            ) : (
              <a href="#reviews">No reviews yet</a>
            )}
          </div>

          <div className="price-row lg">
            <strong>{formatPrice(product.price)}</strong>
            {product.discountPercent > 0 && (
              <>
                <del>{formatPrice(product.originalPrice)}</del>
                <span className="save">Save {formatPrice(product.originalPrice - product.price)}</span>
              </>
            )}
          </div>

          <p className={`stock ${outOfStock ? "out" : product.stock <= 5 ? "low" : "in"}`}>
            {outOfStock ? "Out of stock" : product.stock <= 5 ? `Only ${product.stock} left in stock` : "In stock"}
          </p>

          <p className="product-desc">{product.description}</p>

          {!outOfStock && (
            <div className="buy-row">
              <QuantityStepper value={qty} max={product.stock} onChange={(n) => setQty(Math.min(Math.max(1, n), product.stock))} />
              <button type="button" className="btn btn-primary btn-lg" onClick={() => handleAdd(false)} disabled={busy !== null}>
                <ShoppingBag size={18} /> {busy === "add" ? "Adding…" : "Add to cart"}
              </button>
              <button
                type="button"
                className={`icon-btn outlined ${saved ? "saved" : ""}`}
                onClick={() => wishlist.toggle(product.id)}
                aria-pressed={saved}
                aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
              >
                <Heart size={20} fill={saved ? "currentColor" : "none"} />
              </button>
            </div>
          )}
          {!outOfStock && (
            <button type="button" className="btn btn-ghost btn-lg btn-block" onClick={() => handleAdd(true)} disabled={busy !== null}>
              {busy === "buy" ? "Please wait…" : "Buy now"}
            </button>
          )}
          {outOfStock && (
            <button
              type="button"
              className="btn btn-ghost btn-lg"
              onClick={() => wishlist.toggle(product.id)}
            >
              <Heart size={18} fill={saved ? "currentColor" : "none"} /> {saved ? "Saved to wishlist" : "Save for later"}
            </button>
          )}

          <ul className="assurances">
            <li>
              <Truck size={20} /> <span>Free delivery across Bangladesh, usually 3-5 business days</span>
            </li>
            <li>
              <RotateCcw size={20} /> <span>30-day returns on unused items in original packaging</span>
            </li>
            <li>
              <ShieldCheck size={20} /> <span>Secure payment through SSLCommerz</span>
            </li>
          </ul>
        </div>
      </div>

      <Reviews productId={product.id} signedInUserId={user?.id} onChanged={onRatingChanged} toast={toast} />

      {relatedProducts.length > 0 && (
        <section className="section" aria-labelledby="related-title">
          <div className="section-heading">
            <div>
              <h2 id="related-title">You might also like</h2>
            </div>
          </div>
          <ProductGrid products={relatedProducts} />
        </section>
      )}
    </div>
  );
}

function Reviews({
  productId,
  signedInUserId,
  onChanged,
  toast,
}: {
  productId: string;
  signedInUserId?: string;
  onChanged: () => void;
  toast: ReturnType<typeof useToast>;
}) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const load = useCallback(
    async (nextPage: number, replace: boolean) => {
      setLoading(true);
      try {
        const res = await apiFetch<ReviewsResponse>(`/products/${productId}/reviews?page=${nextPage}&limit=${REVIEWS_PER_PAGE}`);
        setReviews((prev) => (replace ? res.reviews : [...prev, ...res.reviews]));
        setPage(nextPage);
        setTotalPages(res.pagination.totalPages);
      } catch {
        /* the rest of the page is still usable */
      } finally {
        setLoading(false);
      }
    },
    [productId]
  );

  useEffect(() => {
    void load(1, true);
  }, [load]);

  const mine = reviews.find((r) => r.userId === signedInUserId);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (rating === 0) {
      setFormError("Choose a star rating.");
      return;
    }
    setFormError("");
    setSubmitting(true);
    try {
      await apiFetch(`/products/${productId}/reviews`, {
        method: "POST",
        body: JSON.stringify({ rating, comment: comment.trim() || undefined }),
      });
      toast.success("Thanks for your review!");
      setRating(0);
      setComment("");
      await load(1, true);
      onChanged();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async (id: string) => {
    try {
      await apiFetch(`/reviews/${id}`, { method: "DELETE" });
      toast.success("Review deleted");
      await load(1, true);
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <section className="section reviews" id="reviews" aria-labelledby="reviews-title">
      <div className="section-heading">
        <div>
          <h2 id="reviews-title">Customer reviews</h2>
        </div>
      </div>

      <div className="reviews-layout">
        <div className="review-list">
          {loading && reviews.length === 0 ? (
            <p className="muted">Loading reviews…</p>
          ) : reviews.length === 0 ? (
            <p className="muted">No reviews yet. Be the first to share what you think.</p>
          ) : (
            <ul>
              {reviews.map((r) => (
                <li key={r.id} className="review">
                  <span className="avatar avatar-initials">{initials(r.user.name)}</span>
                  <div>
                    <div className="review-head">
                      <b>{r.user.name}</b>
                      <time dateTime={r.createdAt}>{formatDate(r.createdAt)}</time>
                    </div>
                    <Stars value={r.rating} size={15} />
                    {r.comment && <p>{r.comment}</p>}
                    {r.userId === signedInUserId && (
                      <button type="button" className="link-btn danger" onClick={() => remove(r.id)}>
                        <Trash2 size={14} /> Delete my review
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {page < totalPages && (
            <button type="button" className="btn btn-ghost" onClick={() => load(page + 1, false)} disabled={loading}>
              {loading ? "Loading…" : "Show more reviews"}
            </button>
          )}
        </div>

        <div className="review-form-wrap">
          {!signedInUserId ? (
            <div className="callout">
              <h3>Share your thoughts</h3>
              <p>Sign in to review this product.</p>
              <Link className="btn btn-primary" to={`/login?redirect=${encodeURIComponent(window.location.pathname + "#reviews")}`}>
                Sign in
              </Link>
            </div>
          ) : mine ? (
            <div className="callout">
              <h3>You've reviewed this product</h3>
              <p>Thanks for helping other shoppers decide.</p>
            </div>
          ) : (
            <form className="callout" onSubmit={submit} noValidate>
              <h3>Write a review</h3>
              <RatingInput value={rating} onChange={setRating} />
              <label className="field">
                <span>Your review (optional)</span>
                <textarea rows={4} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What did you like or dislike?" />
              </label>
              {formError && (
                <p className="form-error" role="alert">
                  {formError}
                </p>
              )}
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? "Posting…" : "Post review"}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
