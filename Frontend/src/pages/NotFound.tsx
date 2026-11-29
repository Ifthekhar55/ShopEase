import { Link } from "react-router-dom";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export default function NotFound() {
  useDocumentTitle("Page not found");
  return (
    <div className="page not-found">
      <p className="nf-code" aria-hidden="true">
        404
      </p>
      <h1>We can't find that page</h1>
      <p>The link may be broken, or the page may have moved.</p>
      <div className="nf-actions">
        <Link className="btn btn-primary" to="/">
          Go to home
        </Link>
        <Link className="btn btn-ghost" to="/shop">
          Browse products
        </Link>
      </div>
    </div>
  );
}
