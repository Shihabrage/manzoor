-- Storefront e-commerce, categories, products, orders (COD + bKash), live messaging & brand extensions

-- 1. Extend brand_content with store & editorial settings
ALTER TABLE brand_content ADD COLUMN bangla_tagline TEXT NOT NULL DEFAULT 'ঢাকা, বাংলাদেশ · যত্নে গড়া আভিজাত্য';
ALTER TABLE brand_content ADD COLUMN story_image TEXT NOT NULL DEFAULT '/images/products/scarf-jamdani-silk.webp';
ALTER TABLE brand_content ADD COLUMN story_image_alt TEXT NOT NULL DEFAULT 'Handwoven deep wine and antique gold Jamdani silk scarf';
ALTER TABLE brand_content ADD COLUMN bkash_number TEXT NOT NULL DEFAULT '01762049799';
ALTER TABLE brand_content ADD COLUMN whatsapp_number TEXT NOT NULL DEFAULT '01762049799';
ALTER TABLE brand_content ADD COLUMN delivery_inside_dhaka INTEGER NOT NULL DEFAULT 80;
ALTER TABLE brand_content ADD COLUMN delivery_outside_dhaka INTEGER NOT NULL DEFAULT 150;
ALTER TABLE brand_content ADD COLUMN instagram_url TEXT NOT NULL DEFAULT 'https://instagram.com/manzoor.dhaka';
ALTER TABLE brand_content ADD COLUMN facebook_url TEXT NOT NULL DEFAULT 'https://www.facebook.com/manzoorbdltd/';
ALTER TABLE brand_content ADD COLUMN studio_address TEXT NOT NULL DEFAULT 'Banani, Dhaka 1213, Bangladesh';

UPDATE brand_content
SET
  hero_image = '/images/products/hero-emerald-tote.webp',
  hero_image_alt = 'Deep emerald structured calfskin leather handbag resting on travertine stone',
  contact_email = CASE WHEN contact_email = '' THEN 'hello@manzoor.com.bd' ELSE contact_email END,
  contact_phone = CASE WHEN contact_phone = '' THEN '01762049799' ELSE contact_phone END,
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE key = 'home';

-- 2. Editable Categories
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  number TEXT NOT NULL DEFAULT '01',
  name TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL,
  image_alt TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  is_published INTEGER NOT NULL DEFAULT 1 CHECK (is_published IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_categories_published_order ON categories (is_published, sort_order, id);

INSERT OR IGNORE INTO categories (slug, number, name, note, description, image, image_alt, sort_order, is_published)
VALUES
  (
    'handbags',
    '01',
    'Handbags',
    'Structured Leather · Everyday & Evening',
    'Architectural silhouettes crafted from supple full-grain calfskin with understated antique-gold hardware.',
    '/images/products/hero-emerald-tote.webp',
    'Deep emerald structured calfskin leather handbag',
    1,
    1
  ),
  (
    'jewelry',
    '02',
    'Jewelry',
    '18K Antique Gold & Freshwater Pearls',
    'Sculptural ornaments and luminous freshwater pearls designed as timeless finishing touches.',
    '/images/products/jewelry-pearl-necklace.webp',
    'Baroque freshwater pearl and antique gold pendant necklace',
    2,
    1
  ),
  (
    'scarves',
    '03',
    'Silk & Scarves',
    'Handwoven Jamdani Silk & Cashmere Blends',
    'Heirloom textiles celebrating Bengal weaving heritage in contemporary deep jewel and champagne palettes.',
    '/images/products/scarf-jamdani-silk.webp',
    'Handwoven deep wine and antique gold Jamdani silk scarf',
    3,
    1
  ),
  (
    'accessories',
    '04',
    'Finer Accessories',
    'Small Leather Goods · Made to Be Kept',
    'Compact cardholders, eyewear cases, and daily leather companions finished with refined edge-painting.',
    '/images/products/acc-leather-wallet.webp',
    'Compact chestnut calfskin leather cardholder wallet',
    4,
    1
  );

-- 3. Products Table
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  sku TEXT NOT NULL UNIQUE,
  category_slug TEXT NOT NULL,
  name TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  material TEXT NOT NULL DEFAULT '',
  dimensions TEXT NOT NULL DEFAULT '',
  price INTEGER NOT NULL CHECK (price >= 0),
  compare_at_price INTEGER DEFAULT NULL,
  stock INTEGER NOT NULL DEFAULT 10 CHECK (stock >= 0),
  image TEXT NOT NULL,
  image_alt TEXT NOT NULL,
  gallery_json TEXT NOT NULL DEFAULT '[]',
  is_featured INTEGER NOT NULL DEFAULT 0 CHECK (is_featured IN (0, 1)),
  is_published INTEGER NOT NULL DEFAULT 1 CHECK (is_published IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (category_slug) REFERENCES categories(slug) ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products (category_slug, is_published, sort_order, id);
CREATE INDEX IF NOT EXISTS idx_products_featured ON products (is_featured, is_published, sort_order, id);

INSERT OR IGNORE INTO products (
  slug, sku, category_slug, name, subtitle, description, material, dimensions,
  price, compare_at_price, stock, image, image_alt, gallery_json, is_featured, is_published, sort_order
)
VALUES
  (
    'dhaka-emerald-atelier-tote',
    'MNZ-HB-001',
    'handbags',
    'Dhaka Emerald Atelier Tote',
    'Signature Structured Calfskin',
    'Our flagship architectural handbag shaped in deep forest emerald calfskin with brushed antique-gold clasp hardware, suede-lined interior pockets, and a detachable shoulder strap.',
    'Full-grain Italian calfskin · Brushed brass hardware',
    '28 cm × 21 cm × 11 cm',
    12500,
    14500,
    14,
    '/images/products/hero-emerald-tote.webp',
    'Deep emerald structured calfskin leather handbag on travertine plinth',
    '["/images/products/hero-emerald-tote.webp","/images/products/bag-cognac-tote.webp"]',
    1,
    1,
    1
  ),
  (
    'gulshan-cognac-everyday-tote',
    'MNZ-HB-002',
    'handbags',
    'Gulshan Cognac Everyday Tote',
    'Warm Tan Structured Carryall',
    'Designed for effortless daily rhythm from studio mornings to evening gatherings. Spacious enough for a 13-inch laptop while holding a clean, sculptural silhouette.',
    'Vegetable-tanned cognac calfskin · Cotton-twill lining',
    '34 cm × 26 cm × 13 cm',
    11800,
    NULL,
    18,
    '/images/products/bag-cognac-tote.webp',
    'Cognac tan structured calfskin leather everyday tote bag',
    '["/images/products/bag-cognac-tote.webp","/images/products/hero-emerald-tote.webp"]',
    1,
    1,
    2
  ),
  (
    'shonar-ivory-top-handle-satchel',
    'MNZ-HB-003',
    'handbags',
    'Shonar Ivory Top-Handle Satchel',
    'Warm Cream Leather · Turn-Lock Clasp',
    'A serene ivory leather satchel balanced with a refined antique-gold turn-lock clasp and delicate removable crossbody strap for formal afternoons and celebrations.',
    'Smooth ivory calfskin · Satin-brushed gold clasp',
    '24 cm × 18 cm × 10 cm',
    10500,
    11900,
    11,
    '/images/products/bag-ivory-satchel.webp',
    'Warm ivory cream leather top-handle satchel handbag',
    '["/images/products/bag-ivory-satchel.webp","/images/products/bag-espresso-clutch.webp"]',
    0,
    1,
    3
  ),
  (
    'dhanmondi-espresso-woven-clutch',
    'MNZ-HB-004',
    'handbags',
    'Dhanmondi Espresso Woven Clutch',
    'Intrecciato Evening Frame Clutch',
    'Hand-woven deep espresso calfskin set within a sleek antique-gold frame clasp. Effortlessly carries evening essentials with tactile warmth.',
    'Hand-woven espresso leather · Brushed gold frame',
    '22 cm × 12 cm × 5 cm',
    7800,
    NULL,
    16,
    '/images/products/bag-espresso-clutch.webp',
    'Deep espresso woven calfskin leather evening clutch with gold clasp',
    '["/images/products/bag-espresso-clutch.webp","/images/products/bag-ivory-satchel.webp"]',
    1,
    1,
    4
  ),
  (
    'padma-baroque-pearl-pendant',
    'MNZ-JW-001',
    'jewelry',
    'Padma Baroque Pearl Pendant',
    'Natural Freshwater Pearl · 18K Gold Vermeil',
    'Each organic baroque pearl is individually selected for its warm iridescence and suspended from a finely beaded 18k antique-gold vermeil chain.',
    '18k gold vermeil over sterling silver · Natural freshwater pearl',
    'Chain 45 cm + 5 cm extender · Pearl 14 mm',
    4800,
    5500,
    22,
    '/images/products/jewelry-pearl-necklace.webp',
    'Natural baroque pearl pendant on antique gold chain',
    '["/images/products/jewelry-pearl-necklace.webp","/images/products/jewelry-pearl-earrings.webp"]',
    1,
    1,
    5
  ),
  (
    'sonargaon-hammered-gold-cuff',
    'MNZ-JW-002',
    'jewelry',
    'Sonargaon Hammered Gold Cuff',
    'Sculptural Artisan Bangle',
    'Inspired by Bengal metalwork, this open cuff is lightly hand-hammered to catch warm ambient light without excessive shine.',
    '18k antique-gold plated brass · Hypoallergenic finish',
    'Inner diameter 5.8 cm (lightly adjustable)',
    3900,
    NULL,
    25,
    '/images/products/jewelry-gold-cuff.webp',
    'Sculptural hand-hammered antique gold cuff bracelet',
    '["/images/products/jewelry-gold-cuff.webp","/images/products/jewelry-pearl-necklace.webp"]',
    1,
    1,
    6
  ),
  (
    'chandbali-pearl-drop-earrings',
    'MNZ-JW-003',
    'jewelry',
    'Chandbali Pearl Drop Earrings',
    'Minimalist Heritage Drops',
    'A quiet contemporary nod to classic South Asian crescent earrings, pairing sculpted antique gold with luminous teardrop freshwater pearls.',
    '18k gold vermeil · Freshwater teardrop pearls',
    'Drop length 3.8 cm · Weight 5.2 g each',
    4200,
    4800,
    19,
    '/images/products/jewelry-pearl-earrings.webp',
    'Antique gold and teardrop freshwater pearl drop earrings',
    '["/images/products/jewelry-pearl-earrings.webp","/images/products/jewelry-gold-cuff.webp"]',
    0,
    1,
    7
  ),
  (
    'crimson-jamdani-silk-scarf',
    'MNZ-SC-001',
    'scarves',
    'Crimson Jamdani Silk Scarf',
    'Deep Wine & Antique Gold Weave',
    'Handwoven on traditional pit looms in Narayanganj, blending deep wine silk with subtle geometric zari motifs that drape with effortless grace.',
    '100% handwoven mulberry silk with antique zari thread',
    '195 cm × 70 cm',
    6400,
    7200,
    12,
    '/images/products/scarf-jamdani-silk.webp',
    'Deep wine and antique gold handwoven Jamdani silk scarf',
    '["/images/products/scarf-jamdani-silk.webp","/images/products/scarf-emerald-shawl.webp"]',
    1,
    1,
    8
  ),
  (
    'sylhet-emerald-cashmere-shawl',
    'MNZ-SC-002',
    'scarves',
    'Sylhet Emerald Cashmere Shawl',
    'Forest Emerald & Champagne Fringe',
    'Feather-light warmth woven from fine cashmere and mulberry silk in MANZOOR signature deep emerald, finished with hand-knotted tassels.',
    '70% fine cashmere · 30% mulberry silk',
    '200 cm × 75 cm',
    7600,
    NULL,
    10,
    '/images/products/scarf-emerald-shawl.webp',
    'Deep forest emerald and champagne woven cashmere-silk shawl',
    '["/images/products/scarf-emerald-shawl.webp","/images/products/scarf-champagne-stole.webp"]',
    0,
    1,
    9
  ),
  (
    'champagne-mulberry-evening-stole',
    'MNZ-SC-003',
    'scarves',
    'Champagne Mulberry Evening Stole',
    'Luminous Ivory Silk · Gold Selvedge',
    'A fluid champagne-ivory pure silk stole woven with a restrained antique-gold border—made to layer over evening wear across seasons.',
    '100% pure 16-momme mulberry silk',
    '190 cm × 65 cm',
    5200,
    NULL,
    15,
    '/images/products/scarf-champagne-stole.webp',
    'Luminous champagne ivory pure mulberry silk evening stole',
    '["/images/products/scarf-champagne-stole.webp","/images/products/scarf-jamdani-silk.webp"]',
    0,
    1,
    10
  ),
  (
    'atelier-chestnut-card-wallet',
    'MNZ-AC-001',
    'accessories',
    'Atelier Chestnut Card Wallet',
    'Compact Full-Grain Snap Wallet',
    'Six precision-skived card slots, folded-bill sleeve, and a quiet brushed gold snap in rich chestnut calfskin that develops a warm patina.',
    'Full-grain chestnut calfskin · Edge-painted finish',
    '10.5 cm × 8.5 cm × 1.8 cm',
    3200,
    3600,
    30,
    '/images/products/acc-leather-wallet.webp',
    'Compact chestnut calfskin leather snap cardholder wallet',
    '["/images/products/acc-leather-wallet.webp","/images/products/acc-eyewear-case.webp"]',
    1,
    1,
    11
  ),
  (
    'emerald-leather-eyewear-case',
    'MNZ-AC-002',
    'accessories',
    'Emerald Leather Eyewear Case',
    'Structured Suede-Lined Case',
    'Protects everyday opticals and statement sunglasses in structured olive-emerald grained leather lined with soft champagne microsuede.',
    'Grained calfskin leather · Champagne microsuede lining',
    '16.5 cm × 7.5 cm × 4 cm',
    2800,
    NULL,
    24,
    '/images/products/acc-eyewear-case.webp',
    'Structured olive-emerald grained leather eyewear case with sunglasses',
    '["/images/products/acc-eyewear-case.webp","/images/products/acc-leather-wallet.webp"]',
    0,
    1,
    12
  );

-- 4. Orders & Order Items (COD + bKash Send Money with TrxID)
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_number TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT NOT NULL DEFAULT '',
  delivery_zone TEXT NOT NULL DEFAULT 'inside_dhaka' CHECK (delivery_zone IN ('inside_dhaka', 'outside_dhaka')),
  shipping_address TEXT NOT NULL,
  order_note TEXT NOT NULL DEFAULT '',
  payment_method TEXT NOT NULL CHECK (payment_method IN ('cod', 'bkash')),
  bkash_sender TEXT NOT NULL DEFAULT '',
  bkash_trx_id TEXT NOT NULL DEFAULT '',
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'pending_verification', 'verified', 'refunded')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
  delivery_charge INTEGER NOT NULL DEFAULT 80 CHECK (delivery_charge >= 0),
  total INTEGER NOT NULL CHECK (total >= 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status);
CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders (customer_phone);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  product_id INTEGER,
  product_slug TEXT NOT NULL,
  product_name TEXT NOT NULL,
  product_image TEXT NOT NULL DEFAULT '',
  category_slug TEXT NOT NULL DEFAULT '',
  unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  line_total INTEGER NOT NULL CHECK (line_total >= 0),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items (order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_slug ON order_items (product_slug);

-- 5. Bottom-Right Live Messaging (Phone-number indexed conversation history)
CREATE TABLE IF NOT EXISTS customer_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phone TEXT NOT NULL,
  customer_name TEXT NOT NULL DEFAULT '',
  sender TEXT NOT NULL CHECK (sender IN ('customer', 'admin')),
  message TEXT NOT NULL,
  is_read_by_admin INTEGER NOT NULL DEFAULT 0 CHECK (is_read_by_admin IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_customer_messages_phone_time ON customer_messages (phone, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_customer_messages_unread ON customer_messages (is_read_by_admin, created_at DESC);

-- Also keep collection_entries synced to new photorealistic WebP images for backward compatibility
UPDATE collection_entries SET image = '/images/products/hero-emerald-tote.webp' WHERE slug = 'the-carry-collection';
UPDATE collection_entries SET image = '/images/products/jewelry-pearl-necklace.webp' WHERE slug = 'objects-of-adornment';
UPDATE collection_entries SET image = '/images/products/scarf-jamdani-silk.webp' WHERE slug = 'the-finer-details';
