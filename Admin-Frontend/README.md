# ShopEase Admin

React 19 + TypeScript + Vite + Tailwind. Dashboard, orders, products, categories and customers.

## Run locally
```bash
npm install
cp .env.example .env      # VITE_API_URL=http://localhost:5000/api
npm run dev               # http://localhost:5174
```
Sign in with an ADMIN account (create one with `ADMIN_EMAIL`/`ADMIN_PASSWORD` + `npm run prisma:seed` in the backend).

## Deploy (Vercel)
- Set `VITE_API_URL` (include `/api`) and `VITE_STORE_URL` (your storefront URL).
- On the API, set `ADMIN_URL` to this app's URL so CORS allows it.
- `vercel.json` rewrites every route to the SPA.
- As with the storefront, the session cookie is cross-site (Vercel -> Render). If a browser blocks it, proxy `/api`
  through Vercel (add `{ "source": "/api/:path*", "destination": "https://<your-api>/api/:path*" }` as the first
  rewrite and set `VITE_API_URL=/api`).

## Notes
- Archiving a product hides it from the store but keeps order history; it can be restored.
- Cancelling a **paid** order restocks the items and emails the customer, but the refund itself is done in your
  SSLCommerz dashboard.
