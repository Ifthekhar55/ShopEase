# ShopEase API

Express + TypeScript + Prisma (PostgreSQL), JWT auth, Cloudinary uploads, SSLCommerz payments.

## Setup
```bash
npm install
cp .env.example .env        # fill in the values
npx prisma migrate deploy   # or `npm run prisma:migrate` while developing
npm run prisma:seed         # demo categories + products (safe to re-run)
npm run dev                 # http://localhost:5000  (docs at /api-docs)
```
To also create an admin account, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (8+ chars) before running the seed.
No default admin is ever created.

## Admin API
Everything under `/api/admin` requires an ADMIN account: `stats`, `orders` (list, status updates), `products`
(including archived), `categories`, `users`. Product and category writes use the regular `/api/products` and
`/api/categories` routes. The admin panel signs in with an `X-Client: admin` header, which gives it its own
session cookie (so it never replaces a customer's storefront session) and rejects non-admin accounts.
Create the first admin with `ADMIN_EMAIL` / `ADMIN_PASSWORD` + `npm run prisma:seed`.

## Deploying (Render)
- Build: `npm install && npx prisma generate && npm run build` · Start: `npx prisma migrate deploy && npm start`
- Set **`API_URL`** to your public API URL (e.g. `https://your-api.onrender.com`). SSLCommerz calls back to it.
- Set **`ADMIN_URL`** to your admin panel's URL.
- Set **`FRONTEND_URL`** to your Vercel URL (comma-separate to allow several origins).
- Set strong `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET`. In production the server refuses to start with the defaults.
- SSLCommerz: set `SSL_SANDBOX=false` and live credentials when you go live.

## Payment flow
`POST /api/orders/checkout` creates a PENDING order and returns a gateway URL → customer pays on SSLCommerz →
SSLCommerz POSTs to `/api/orders/callback/{success,fail,cancel,ipn}` → the API validates the payment (id + amount),
marks the order PAID once, decrements stock, clears the purchased items from the cart, and redirects to the
frontend (`/order-success`, `/order-fail`, `/order-cancel`).
