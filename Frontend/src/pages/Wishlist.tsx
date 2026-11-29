import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useWishlist } from "../context/WishlistContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { ProductGrid, ProductGridSkeleton } from "../components/ProductCard";
import { EmptyState } from "../components/EmptyState";
import { PageLoader } from "../components/PageLoader";

export default function Wishlist() {
  useDocumentTitle("Wishlist");
  const { user, loading: authLoading } = useAuth();
  const { items, loading } = useWishlist();

  if (authLoading) return <PageLoader />;

  return (
    <div className="page">
      <header className="page-head">
        <h1>Your wishlist</h1>
        {user && items.length > 0 && <p>{items.length} saved {items.length === 1 ? "item" : "items"}</p>}
      </header>

      {!user ? (
        <EmptyState
          icon={<Heart size={40} />}
          title="Sign in to see your wishlist"
          action={
            <Link className="btn btn-primary" to="/login?redirect=/wishlist">
              Sign in
            </Link>
          }
        >
          Save products you love and find them here on any device.
        </EmptyState>
      ) : loading ? (
        <ProductGridSkeleton count={4} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Heart size={40} />}
          title="Nothing saved yet"
          action={
            <Link className="btn btn-primary" to="/shop">
              Browse products
            </Link>
          }
        >
          Tap the heart on any product to save it here.
        </EmptyState>
      ) : (
        <ProductGrid products={items} />
      )}
    </div>
  );
}
