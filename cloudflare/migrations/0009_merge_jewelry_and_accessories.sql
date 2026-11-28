-- Rename & revise 'jewelry' to 'Jewelry & Accessories', migrate all 'accessories' products into it,
-- and remove the separate 'Finer Accessories' ('accessories') category.

-- 1. Rename and revise the 'jewelry' category
UPDATE categories
SET
  name = 'Jewelry & Accessories',
  note = '18K Gold Vermeil, Pearls & Small Leather Goods',
  description = 'Hand-forged 2.5-micron 18k antique-gold vermeil jewelry, luminous freshwater pearls, and precision-skived full-grain leather accessories backed by complimentary lifetime atelier care.'
WHERE slug = 'jewelry';

-- 2. Move all products from 'accessories' into 'jewelry' ('Jewelry & Accessories')
UPDATE products
SET
  category_slug = 'jewelry',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE category_slug = 'accessories';

-- 3. Keep historical order items aligned with the consolidated category slug
UPDATE order_items
SET category_slug = 'jewelry'
WHERE category_slug = 'accessories';

-- 4. Remove the 'Finer Accessories' category
DELETE FROM categories
WHERE slug = 'accessories';

-- 5. Update brand collection copy from four to three signature houses
UPDATE brand_content
SET
  collection_description = 'Explore our three signature houses—crafted in small batches from heirloom materials and backed by complimentary lifetime atelier care.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE key = 'home';
