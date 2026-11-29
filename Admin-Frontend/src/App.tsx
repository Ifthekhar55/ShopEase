import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ConfirmProvider } from "./context/ConfirmContext";
import { ToastProvider } from "./context/ToastContext";
import AdminLayout from "./layouts/AdminLayout";
import Login from "./pages/Login";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Products = lazy(() => import("./pages/Products"));
const Categories = lazy(() => import("./pages/Categories"));
const Orders = lazy(() => import("./pages/Orders"));
const Customers = lazy(() => import("./pages/Customers"));
const NotFound = lazy(() => import("./pages/NotFound"));

function Splash() {
  return (
    <div className="grid min-h-[60vh] place-items-center" role="status" aria-label="Loading">
      <span className="h-9 w-9 animate-spin rounded-full border-4 border-brand-100 border-t-brand-600" />
    </div>
  );
}

/** Only signed-in administrators get past this point. */
function RequireAdmin() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="min-h-screen bg-ink-50"><Splash /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return (
    <Suspense fallback={<Splash />}>
      <AdminLayout />
    </Suspense>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <ConfirmProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route element={<RequireAdmin />}>
                <Route index element={<Suspense fallback={<Splash />}><Dashboard /></Suspense>} />
                <Route path="products" element={<Suspense fallback={<Splash />}><Products /></Suspense>} />
                <Route path="categories" element={<Suspense fallback={<Splash />}><Categories /></Suspense>} />
                <Route path="orders" element={<Suspense fallback={<Splash />}><Orders /></Suspense>} />
                <Route path="customers" element={<Suspense fallback={<Splash />}><Customers /></Suspense>} />
                <Route path="*" element={<Suspense fallback={<Splash />}><NotFound /></Suspense>} />
              </Route>
            </Routes>
          </BrowserRouter>
        </ConfirmProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
