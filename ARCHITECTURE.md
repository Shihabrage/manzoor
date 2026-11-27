# MANZOOR Storefront & Cloud Architecture

MANZOOR is a Bangladesh-based luxury women's accessories storefront running on **Cloudflare Workers Static Assets**, **Cloudflare Workers API**, **Cloudflare D1**, and optional **Cloudflare R2** media storage.

## Storefront Experience

- **Homepage (`/`)**: Editorial hero, clickable dynamic category showcase, featured products with direct Add to Bag & Wishlist, brand story, and contact atelier.
- **Category Catalog (`/product/{category}`)**: Dynamic category pages (`handbags`, `jewelry`, `scarves`, `accessories`, `all`) with search, sorting, and interactive product cards.
- **Product Detail (`/product/{category}/{slug}`)**: Multi-image gallery, specifications, stock indicator, Add to Bag, Buy Now, Wishlist, and Related Products.
- **Checkout (`/checkout`)**: Delivery zone calculation (Inside / Outside Dhaka) with **Cash on Delivery (COD)** and **bKash Send Money (`01762049799`)** + TrxID capture.
- **Live Concierge Messaging**: Bottom-right floating chat widget indexed by mobile number—entering a number automatically loads past messages and admin replies.
- **Admin Portal (`/admin`)**: Token-protected dashboard with sales & revenue statistics, per-product sales breakdown, order & bKash payment verification, full Product & Category CRUD, Live Message Inbox with replies, Brand/Store Settings editor, and Contact Inquiries.

## Local Development & Deployment

- Local frontend + Worker proxy: `npm run dev` + `npm run cf:dev`
- Apply D1 migrations: `npm run cf:d1:migrate:local` / `npm run cf:d1:migrate:remote`
- Deploy production: `npm run cf:deploy`
- Set Admin token: `npx wrangler secret put ADMIN_API_TOKEN`
