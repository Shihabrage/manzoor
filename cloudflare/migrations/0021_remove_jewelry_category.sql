-- Completely remove the "Jewelry Accessories" (jewelry) category and its products,
-- leaving MANZOOR focused strictly on 2 signature categories: 01 Handbags and 02 Hijab.

DELETE FROM products WHERE category_slug = 'jewelry';
DELETE FROM categories WHERE slug = 'jewelry';

-- Renumber Hijab cleanly to 02
UPDATE categories
SET
  number = '02',
  sort_order = 2
WHERE slug = 'scarves';

-- Refresh brand_content copy for the two signature collections (Handbags & Hijab)
UPDATE brand_content
SET
  hero_description = 'A considered collection of women’s handbags and modest hijabs—shaped by quiet confidence, enduring design, and the artistry of Bangladesh.',
  collection_description = 'Explore our two signature collections—handcrafted leather handbags and modest hijabs backed by complimentary lifetime care.',
  story_body = 'MANZOOR is a Dhaka luxury house rooted in Gulshan and devoted to permanence: full-grain Italian and Tuscan leather handbags and breathable Jamdani silk and cashmere hijabs crafted for Bangladeshi women. Every numbered piece is priced transparently for enduring value and accompanied by complimentary lifetime care.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE key = 'home';
