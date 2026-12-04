-- Remove Sonargaon Hammered Gold Cuff and replace with K-drama-inspired loose double-strand clover bracelet (৳8,600)

DELETE FROM products WHERE slug = 'sonargaon-hammered-gold-cuff';

INSERT OR REPLACE INTO products (
  slug, sku, category_slug, name, subtitle, description, material, dimensions,
  price, compare_at_price, stock, image, image_alt, gallery_json, is_featured, is_published, sort_order
) VALUES (
  'gangnam-clover-loose-bracelet',
  'MZ-JWL-205',
  'jewelry',
  'Gangnam Clover Loose-Drape Bracelet',
  'Double-Strand K-Drama Loose Chain · 18K Gold & Mother-of-Pearl',
  'An airy, fluid double-strand loose bracelet inspired by contemporary Seoul drama styling—pairing delicate 18k champagne-gold chains with luminous white mother-of-pearl four-leaf clover stations and floating bezel-set crystal drops. Designed to drape softly across the wrist with effortless sparkle from daytime meetings to evening gatherings, backed by complimentary lifetime finish care.',
  '2.5-Micron 18K Champagne Gold Vermeil over 925 Sterling Silver, Natural Mother-of-Pearl, Faceted Crystal Accents',
  '16.5 cm + 4 cm loose-drape extension chain',
  8600,
  NULL,
  15,
  '/images/products/jewelry-kdrama-loose-bracelet.webp',
  'K-drama inspired loose double-strand 18k champagne-gold bracelet with mother-of-pearl clover charms and sparkling drops on travertine stone',
  '["/images/products/jewelry-kdrama-loose-bracelet.webp"]',
  1,
  1,
  4
);
