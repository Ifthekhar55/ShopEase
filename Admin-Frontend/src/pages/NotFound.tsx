import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="grid place-items-center py-24 text-center">
      <p className="font-display text-8xl font-extrabold tracking-tighter text-brand-200" aria-hidden="true">404</p>
      <h1 className="mt-2 text-2xl font-extrabold">Page not found</h1>
      <p className="mt-2 text-ink-500">That page doesn't exist or has moved.</p>
      <Link to="/" className="btn btn-primary mt-6">Back to dashboard</Link>
    </div>
  );
}
