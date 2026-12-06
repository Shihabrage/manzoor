-- Move Everyday Jewelry into a locked Exclusive vault (preserving all jewelry product data),
-- rename public Handbags category to "Hand Bags", and keep strictly two public storefront categories: Hand Bags & Hijab.

ALTER TABLE categories ADD COLUMN is_exclusive INTEGER NOT NULL DEFAULT 0 CHECK (is_exclusive IN (0, 1));

-- Ensure Hand Bags and Hijab are the only two public published storefront categories
UPDATE categories
SET
  name = 'Hand Bags',
  number = '01',
  sort_order = 1,
  is_published = 1,
  is_exclusive = 0
WHERE slug = 'handbags';

UPDATE categories
SET
  name = 'Hijab',
  number = '02',
  sort_order = 2,
  is_published = 1,
  is_exclusive = 0
WHERE slug = 'scarves';

-- Move Everyday Jewelry (and any legacy jewelry category) into the locked Exclusive vault without deleting any products
UPDATE categories
SET
  name = 'Exclusive',
  note = 'Private Collection · By Invitation Only',
  description = 'An invitation-only private jewelry collection. Access and pricing are available solely by private consultation.',
  is_published = 0,
  is_exclusive = 1
WHERE slug IN ('everyday-jewelry', 'jewelry');

-- Re-home any legacy jewelry products into everyday-jewelry if that category exists so all jewelry sits together in Exclusive
UPDATE products
SET category_slug = 'everyday-jewelry'
WHERE category_slug = 'jewelry'
  AND EXISTS (SELECT 1 FROM categories WHERE slug = 'everyday-jewelry');

-- Refresh storefront copy for the two public collections (Hand Bags & Hijab)
UPDATE brand_content
SET
  hero_description = 'A considered collection of women’s hand bags and modest hijabs—shaped by quiet confidence, enduring design, and the artistry of Bangladesh.',
  collection_description = 'Explore our two signature collections—handcrafted leather hand bags and modest silk & cashmere hijabs, backed by complimentary lifetime care.',
  story_body = 'MANZOOR is a Dhaka luxury house rooted in Gulshan and devoted to permanence: full-grain Italian and Tuscan leather hand bags and breathable Jamdani silk and cashmere hijabs crafted for Bangladeshi women. Every numbered piece is priced transparently for enduring value and accompanied by complimentary lifetime care.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE key = 'home';

-- Refresh default chatbot quick replies so Everyday Jewelry is no longer surfaced as a public storefront category
UPDATE chatbot_settings
SET
  quick_replies_json = '["Hand Bags & Prices","Hijab Collection","Delivery & Payment","Track My Order"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE key = 'default'
  AND quick_replies_json LIKE '%Everyday Jewelry%';
