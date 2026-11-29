import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useApi } from "../hooks/useApi";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { categoryIcon } from "../lib/categories";
import { PLACEHOLDER_IMAGE } from "../lib/placeholder";
import type { Category } from "../types";
import { EmptyState, ErrorState } from "../components/EmptyState";

export default function Categories() {
  useDocumentTitle("Categories");
  const { data, error, loading, reload } = useApi<Category[]>("/categories");

  return (
    <div className="page">
      <header className="page-head">
        <h1>Shop by category</h1>
        <p>Find exactly what you're looking for in our curated collections.</p>
      </header>

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading ? (
        <div className="category-grid">
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} className="skeleton category-card-skeleton" />
          ))}
        </div>
      ) : !data || data.length === 0 ? (
        <EmptyState title="No categories yet">Check back soon, we're stocking the shelves.</EmptyState>
      ) : (
        <div className="category-grid">
          {data.map((c) => (
            <Link key={c.id} to={`/shop?category=${c.slug}`} className="category-card">
              <div className="category-card-media">
                {c.image ? (
                  <img src={c.image || PLACEHOLDER_IMAGE} alt="" loading="lazy" />
                ) : (
                  <span className="category-emoji lg" aria-hidden="true">
                    {categoryIcon(c.slug)}
                  </span>
                )}
              </div>
              <div className="category-card-body">
                <h2>{c.name}</h2>
                {c.description && <p>{c.description}</p>}
                <span className="category-card-foot">
                  <span>{c._count?.products ?? 0} products</span>
                  <span className="shop-link">
                    Shop now <ArrowRight size={16} />
                  </span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
