# ShopEase Storefront

React 19 + TypeScript + Vite, React Router, React Three Fiber (3D hero and optional 3D product viewer).

## Run locally
```bash
npm install
cp .env.example .env     # VITE_API_URL=http://localhost:5000/api
npm run dev
```

## Deploy (Vercel)
- Set `VITE_API_URL` to `https://<your-api>/api`. `vercel.json` rewrites all routes to the SPA, so deep links and
  payment redirects like `/order-success` work.
- **Safari / strict cookie settings:** the login session uses a cross-site cookie (Vercel → Render). Some browsers
  block those. For a bulletproof setup, proxy the API through Vercel so it is same-site:
  add `{ "source": "/api/:path*", "destination": "https://<your-api>/api/:path*" }` as the *first* rewrite in
  `vercel.json` and set `VITE_API_URL=/api`.

## 3D product models
Set `model3DUrl` (a `.glb`/`.gltf` URL) on a product and its page automatically shows a "3D view" tab.
