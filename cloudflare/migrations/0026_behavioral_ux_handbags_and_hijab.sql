-- Behavioral UX & Catalog Architecture Upgrade:
-- 1. Expand Handbags from 2 -> 4 silhouettes (Goldilocks choice architecture inside ৳6,790–৳13,280; existing prices untouched)
-- 2. Resolve Hijab mental-folder friction with clear Festive & Heirloom Edition positioning (৳5,940–৳9,490)
-- 3. Everyday Jewelry prices (৳3,840, ৳4,250, ৳4,580) & existing Handbags prices (৳6,790, ৳13,280) remain untouched.

INSERT OR REPLACE INTO products (
  slug, sku, category_slug, name, subtitle, description, material, dimensions,
  price, compare_at_price, stock, image, image_alt, gallery_json, is_featured, is_published, sort_order
) VALUES
(
  'gulshan-ivory-top-handle-satchel',
  'MZ-BAG-103',
  'handbags',
  'Gulshan Ivory Top-Handle Satchel',
  'Architectural Pebbled Calfskin · Top-Handle & Crossbody',
  'Shaped for effortless daytime lunches, studio meetings, and evening dawats—cut from supple pebbled cream-ivory calfskin with a solid brushed antique-gold turnlock clasp, structured top handle, and detachable slender crossbody strap. Generously proportioned inside to carry an iPhone Pro Max, long wallet, sunglasses, keys, and touch-up essentials without losing its crisp silhouette.',
  'LWG Gold-Rated Pebbled Italian Calfskin, Brushed Antique-Gold Turnlock Hardware, Suede Interior Lining',
  '24 cm (W) × 18 cm (H) × 9.5 cm (D) · Detachable 108 cm crossbody strap',
  8940,
  NULL,
  12,
  '/images/products/bag-ivory-satchel.webp',
  'Structured pebbled cream-ivory calfskin top-handle satchel with brushed antique-gold turnlock clasp and crossbody strap on travertine stone',
  '["/images/products/bag-ivory-satchel.webp"]',
  1,
  1,
  2
),
(
  'baridhara-cognac-workday-tote',
  'MZ-BAG-104',
  'handbags',
  'Baridhara Cognac Workday Tote',
  'Executive Structured Calfskin · Fits 13" Laptop',
  'An understated executive workday tote cut from warm cognac full-grain pebbled calfskin with reinforced rolled shoulder handles and gusseted side panels that keep documents, a 13-inch laptop, charger, and everyday cosmetics neatly organized. Designed to soften gracefully with wear and backed by complimentary lifetime leather conditioning.',
  'LWG Gold-Rated Full-Grain Pebbled Calfskin, Brushed Solid Brass Rings, Microsuede Interior with Zip Pocket',
  '34 cm (W) × 26 cm (H) × 13 cm (D) · 22 cm shoulder handle drop',
  10860,
  NULL,
  10,
  '/images/products/bag-cognac-tote.webp',
  'Warm cognac structured pebbled calfskin executive workday tote with rolled leather handles on travertine stone',
  '["/images/products/bag-cognac-tote.webp"]',
  1,
  1,
  3
);

-- Reposition Hijab collection clearly into the Festive & Heirloom Edition mental folder with accessible Dhaka luxury tiers
UPDATE categories
SET
  note = 'Festive Jamdani Silk · Evening Mulberry & Cashmere Hijabs',
  description = 'Heirloom and occasion hijabs tailored for Bangladeshi women—breathable, non-slip drapes in Narayanganj pit-loom Jamdani silk, heavyweight 22-momme mulberry silk, and Grade-A cashmere for Eid, weddings, and refined evenings.'
WHERE slug = 'scarves';

UPDATE products
SET
  subtitle = 'Festive & Evening Edition · 22-Momme Mulberry Silk',
  price = 5940,
  compare_at_price = NULL,
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'champagne-mulberry-evening-stole';

UPDATE products
SET
  subtitle = 'Heirloom Edition · Master-Loom Narayanganj Jamdani',
  price = 7480,
  compare_at_price = NULL,
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'crimson-jamdani-silk-scarf';

UPDATE products
SET
  subtitle = 'Heirloom Winter Edition · Grade-A Cashmere & Silk',
  price = 9490,
  compare_at_price = NULL,
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'sylhet-emerald-cashmere-shawl';
