-- Add new "Everyday Jewelry" section (03) containing ONLY:
-- 1. Loose-design K-drama hand bracelet
-- 2. Delicate gold & pearl Payel (leg anklet)
-- 3. Stackable hand ring set
-- All pure still-life photography, strictly within ৳7,000–৳13,000, compare_at_price = NULL.

INSERT OR REPLACE INTO categories (
  slug, number, name, note, description, image, image_alt, sort_order, is_published
) VALUES (
  'everyday-jewelry',
  '03',
  'Everyday Jewelry',
  'K-Drama Loose Hand Bracelets · Delicate Leg Payel · Hand Rings',
  'Minimalist everyday pieces crafted in 18k champagne-gold vermeil and natural pearls—strictly curated around loose K-drama hand bracelets, delicate leg payels, and stackable hand rings.',
  '/images/products/everyday-loose-bracelet.webp',
  'K-drama inspired loose double-strand 18k gold hand bracelet resting on travertine stone',
  3,
  1
);

-- Ensure no stray items exist in everyday-jewelry before inserting the 3 focused pieces
DELETE FROM products WHERE category_slug = 'everyday-jewelry';

INSERT OR REPLACE INTO products (
  slug, sku, category_slug, name, subtitle, description, material, dimensions,
  price, compare_at_price, stock, image, image_alt, gallery_json, is_featured, is_published, sort_order
) VALUES
(
  'gangnam-clover-loose-hand-bracelet',
  'MZ-EJW-301',
  'everyday-jewelry',
  'Gangnam Clover Loose Hand Bracelet',
  'K-Drama Loose Double-Strand · 18K Gold & Mother-of-Pearl',
  'An airy, fluid loose-design hand bracelet inspired by modern Seoul drama styling—pairing delicate double-strand 18k champagne-gold chains with luminous white mother-of-pearl clover charms and tiny floating crystal drops. Crafted for effortless daily drape and quiet sparkle, backed by complimentary lifetime finish care.',
  '2.5-Micron 18K Champagne Gold Vermeil over 925 Sterling Silver, Natural Mother-of-Pearl, Faceted Crystal',
  '16.5 cm + 4 cm loose-drape extension chain',
  8600,
  NULL,
  15,
  '/images/products/everyday-loose-bracelet.webp',
  'K-drama inspired loose double-strand 18k champagne-gold hand bracelet with mother-of-pearl clovers on travertine stone',
  '["/images/products/everyday-loose-bracelet.webp"]',
  1,
  1,
  1
),
(
  'gulshan-delicate-gold-payel',
  'MZ-EJW-302',
  'everyday-jewelry',
  'Gulshan Delicate Gold & Pearl Payel',
  'Fine Everyday Leg Anklet (Pair) · 18K Gold Vermeil',
  'A refined modern take on the classic Bengal payel—crafted as a lightweight everyday leg anklet pair in slender 18k champagne-gold curb chain with miniature gold bead drops, luminous freshwater pearls, and a secure traditional S-hook clasp. Whisper-quiet and feather-light for effortless daily elegance with sarees, kamiz, or contemporary wear.',
  '2.5-Micron 18K Champagne Gold Vermeil over 925 Sterling Silver, Natural Freshwater Pearls, Solid S-Hook Clasp',
  'Sold as a matching pair · 24.5 cm + 2.5 cm adjuster (fits most ankles comfortably)',
  8400,
  NULL,
  16,
  '/images/products/everyday-gold-payel.webp',
  'Delicate 18k gold and freshwater pearl leg payel anklet pair with traditional S-hook clasp resting on cream travertine stone',
  '["/images/products/everyday-gold-payel.webp"]',
  1,
  1,
  2
),
(
  'hannam-pearl-gold-hand-ring-set',
  'MZ-EJW-303',
  'everyday-jewelry',
  'Hannam Pearl & Gold Hand Ring Set',
  'Stackable Everyday Hand Rings (Set of 3) · 18K Gold Vermeil',
  'A refined three-piece everyday hand ring suite inspired by K-drama quiet minimalism: a slender twisted gold rope band, a luminous solitaire freshwater pearl ring, and a signature emerald-accent solitaire. Wear stacked together or styled across fingers for effortless everyday polish.',
  '18K Antique Gold Vermeil over 925 Sterling Silver, Natural Freshwater Pearl, Lab Emerald Accent',
  'Set of 3 rings · Available US sizes 6–8 (fit guidance via WhatsApp)',
  7800,
  NULL,
  18,
  '/images/products/everyday-hand-rings.webp',
  'Set of three delicate 18k gold everyday hand rings with pearl and emerald accents resting on travertine stone',
  '["/images/products/everyday-hand-rings.webp"]',
  1,
  1,
  3
);

-- Refresh brand_content copy for the 3 focused collections (Handbags, Hijab, Everyday Jewelry)
UPDATE brand_content
SET
  hero_description = 'A considered collection of women’s handbags, modest hijabs, and everyday jewelry—shaped by quiet confidence, enduring design, and the artistry of Bangladesh.',
  collection_description = 'Explore our three signature collections—handcrafted leather handbags, modest hijabs, and everyday bracelets, payels & hand rings backed by complimentary lifetime care.',
  story_body = 'MANZOOR is a Dhaka luxury house rooted in Gulshan and devoted to permanence: full-grain Italian and Tuscan leather handbags, breathable Jamdani silk and cashmere hijabs, and delicate everyday gold-vermeil bracelets, leg payels, and hand rings crafted for Bangladeshi women. Every numbered piece is priced transparently for enduring value and accompanied by complimentary lifetime care.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE key = 'home';
