import { lazy, Suspense, useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Truck, ShieldCheck, Headset, RotateCcw } from "lucide-react";
import { useApi } from "../hooks/useApi";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { toProduct } from "../lib/mappers";
import { categoryIcon } from "../lib/categories";
import type { Category, Pagination, Product } from "../types";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { ProductGrid, ProductGridSkeleton } from "../components/ProductCard";
import { ErrorState } from "../components/EmptyState";

const Hero3D = lazy(() => import("../Hero3D"));

interface ProductsResponse {
  products: unknown[];
  pagination: Pagination;
}

const BENEFITS = [
  { icon: Truck, title: "Free shipping", text: "On every order, across Bangladesh" },
  { icon: ShieldCheck, title: "Secure checkout", text: "Payments are protected by SSLCommerz" },
  { icon: Headset, title: "Here to help", text: "Friendly support, Mon-Fri" },
  { icon: RotateCcw, title: "Easy returns", text: "30 days on unused items" },
];

export default function Home() {
  useDocumentTitle();

  const categories = useApi<Category[]>("/categories");
  const featured = useApi<ProductsResponse>("/products?featured=true&limit=8");
  const latest = useApi<ProductsResponse>("/products?sort=newest&limit=8");

  const featuredProducts = useMemo<Product[]>(() => featured.data?.products.map(toProduct) ?? [], [featured.data]);
  const latestProducts = useMemo<Product[]>(() => latest.data?.products.map(toProduct) ?? [], [latest.data]);
  const sortedCategories = useMemo(
    () => [...(categories.data ?? [])].sort((a, b) => (b._count?.products ?? 0) - (a._count?.products ?? 0)),
    [categories.data]
  );
  const gaming = categories.data?.find((c) => c.slug === "gaming");

  // Only show a "featured" shelf when something is actually featured.
  const showFeatured = featured.loading || featuredProducts.length > 0;

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <h1 id="hero-title">Upgrade your everyday</h1>
          <p>Electronics, fashion and home essentials, delivered free across Bangladesh.</p>
          <div className="hero-actions">
            <Link className="btn btn-primary btn-lg" to="/shop">
              Shop all products <ArrowRight size={18} />
            </Link>
            <Link className="btn btn-ghost btn-lg" to="/categories">
              Browse categories
            </Link>
          </div>
          <ul className="hero-trust">
            <li>
              <Truck size={18} /> Free shipping
            </li>
            <li>
              <ShieldCheck size={18} /> Secure payment
            </li>
            <li>
              <RotateCcw size={18} /> 30-day returns
            </li>
          </ul>
        </div>
        <div className="hero-art">
          <ErrorBoundary>
            <Suspense fallback={<div className="hero-fallback" />}>
              <Hero3D />
            </Suspense>
          </ErrorBoundary>
        </div>
      </section>

      <section className="section" aria-labelledby="cat-title">
        <div className="section-heading">
          <div>
            <h2 id="cat-title">Shop by category</h2>
            <p>Explore collections picked for every part of your day.</p>
          </div>
          <Link to="/categories" className="view-all">
            All categories <ArrowRight size={16} />
          </Link>
        </div>

        {categories.loading ? (
          <div className="category-strip">
            {Array.from({ length: 6 }, (_, i) => (
              <span key={i} className="skeleton category-skeleton" />
            ))}
          </div>
        ) : categories.error ? (
          <ErrorState message={categories.error} onRetry={categories.reload} />
        ) : (
          <div className="category-strip">
            {sortedCategories.map((c) => (
              <Link key={c.id} className="category-tile" to={`/shop?category=${c.slug}`}>
                <span className="category-emoji" aria-hidden="true">
                  {categoryIcon(c.slug)}
                </span>
                <span className="category-name">{c.name}</span>
                <span className="category-count">{c._count?.products ?? 0} items</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {showFeatured && (
        <section className="section" aria-labelledby="feat-title">
          <div className="section-heading">
            <div>
              <h2 id="feat-title">Featured picks</h2>
              <p>Hand-picked favorites from our team.</p>
            </div>
            <Link to="/shop" className="view-all">
              View all <ArrowRight size={16} />
            </Link>
          </div>
          {featured.loading ? <ProductGridSkeleton count={4} /> : <ProductGrid products={featuredProducts} />}
        </section>
      )}

      {gaming && (
        <section className="promo" aria-labelledby="promo-title">
          <div className="promo-copy">
            <h2 id="promo-title">Play more. Pay less.</h2>
            <p>Consoles, controllers and accessories, with free delivery on everything.</p>
            <Link to="/shop?category=gaming" className="btn btn-light btn-lg">
              Shop gaming <ArrowRight size={18} />
            </Link>
          </div>
          <img
            className="promo-img"
            src="https://images.unsplash.com/photo-1593305841991-05c297ba4575?auto=format&fit=crop&w=900&q=85"
            alt="A wireless game controller"
            loading="lazy"
          />
        </section>
      )}

      <section className="section" aria-labelledby="new-title">
        <div className="section-heading">
          <div>
            <h2 id="new-title">New arrivals</h2>
            <p>The latest additions to the store.</p>
          </div>
          <Link to="/shop?sort=newest" className="view-all">
            View all <ArrowRight size={16} />
          </Link>
        </div>
        {latest.loading ? (
          <ProductGridSkeleton count={4} />
        ) : latest.error ? (
          <ErrorState message={latest.error} onRetry={latest.reload} />
        ) : latestProducts.length === 0 ? (
          <p className="muted">New products are on their way. Check back soon.</p>
        ) : (
          <ProductGrid products={latestProducts} />
        )}
      </section>

      <section className="benefits" aria-label="Why shop with us">
        {BENEFITS.map(({ icon: Icon, title, text }) => (
          <div key={title}>
            <Icon size={26} aria-hidden="true" />
            <span>
              <b>{title}</b>
              <small>{text}</small>
            </span>
          </div>
        ))}
      </section>
    </>
  );
}
