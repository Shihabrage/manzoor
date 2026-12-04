-- Rename "Jewelry & Accessories" -> "Jewelry Accessories", remove Signature Chestnut Card Wallet,
-- and add K-drama-inspired loose hand bracelet, stackable finger rings, Korean hair clip, and layered ribbon-pearl necklace (৳7,000–৳13,000 tier)

-- 1. Rename category and refresh luxury description
UPDATE categories
SET
  name = 'Jewelry Accessories',
  note = 'Loose Hand Bracelets, Finger Rings, Korean Hair Clips & Vermeil',
  description = 'Delicate K-drama-inspired loose hand bracelets, stackable finger rings, Korean pearl hair clips, and 18k gold vermeil jewelry—crafted for effortless everyday poise and festive elegance.'
WHERE slug = 'jewelry';

-- 2. Remove Signature Chestnut Card Wallet completely from storefront
DELETE FROM products WHERE slug = 'atelier-chestnut-card-wallet';

-- 3. Insert 4 K-drama-inspired Jewelry Accessories (pure still-life photography, ৳7,000–৳13,000 tier, compare_at_price NULL)
INSERT OR REPLACE INTO products (
  slug, sku, category_slug, name, subtitle, description, material, dimensions,
  price, compare_at_price, stock, image, image_alt, gallery_json, is_featured, is_published, sort_order
) VALUES
(
  'seoul-chain-pearl-hand-bracelet',
  'MZ-JWL-201',
  'jewelry',
  'Seoul Pearl & Chain Hand Bracelet',
  'Delicate Loose-Drape Bracelet · 18K Gold Vermeil',
  'Inspired by modern Seoul elegance, this feather-light loose-drape hand bracelet pairs a fine champagne-gold link chain with hand-knotted luminous freshwater pearls and a delicate drop charm. Designed to move softly with every gesture from office hours to evening dinners, accompanied by complimentary lifetime finish care.',
  '2.5-Micron 18K Champagne Gold Vermeil over 925 Sterling Silver, Natural Freshwater Pearls',
  '16 cm + 3.5 cm adjustable extension chain',
  8200,
  NULL,
  14,
  '/images/products/jewelry-kdrama-bracelet.webp',
  'Delicate loose-drape 18k champagne-gold hand bracelet with freshwater pearls resting on travertine stone',
  '["/images/products/jewelry-kdrama-bracelet.webp"]',
  1,
  1,
  3
),
(
  'hannam-pearl-gold-ring-set',
  'MZ-JWL-202',
  'jewelry',
  'Hannam Pearl & Gold Finger Ring Set',
  'Stackable K-Drama Inspired Trio · 18K Gold Vermeil',
  'A refined three-piece finger ring suite inspired by K-drama quiet luxury: a slender twisted gold rope band, a luminous solitaire freshwater pearl ring, and a signature emerald-accent solitaire. Wear stacked together or separately across fingers for understated polish, presented in a suede-lined keepsake box.',
  '18K Antique Gold Vermeil over 925 Sterling Silver, Natural Freshwater Pearl, Lab Emerald Accent',
  'Set of 3 rings · Available US sizes 6–8 (adjustable fit guidance via WhatsApp)',
  7800,
  NULL,
  16,
  '/images/products/jewelry-kdrama-rings.webp',
  'Trio of delicate K-drama inspired 18k gold stackable finger rings with pearl and emerald accents on travertine stone',
  '["/images/products/jewelry-kdrama-rings.webp"]',
  1,
  1,
  4
),
(
  'cheongdam-korean-pearl-hair-clip',
  'MZ-JWL-203',
  'jewelry',
  'Cheongdam Pearl & Gold Hair Clip',
  'Korean-Inspired Sculpted Barrette · 18K Gold & Pearl',
  'An heirloom-grade Korean-inspired luxury hair clip finished in brushed antique gold filigree with graduated luminous freshwater pearls and deep emerald enamel ribbon detailing. Fitted with a smooth snag-free French clasp that holds half-up hairstyles, low buns, and sleek evening waves effortlessly.',
  '18K Gold-Plated Solid Brass Filigree, Natural Freshwater Pearls, Emerald Enamel, Snag-Free Clasp',
  '8.5 cm × 1.8 cm · Lightweight balanced hold',
  7400,
  NULL,
  18,
  '/images/products/jewelry-korean-hairclip.webp',
  'Korean-inspired sculpted 18k antique-gold luxury hair clip inlaid with graduated pearls and emerald enamel on travertine stone',
  '["/images/products/jewelry-korean-hairclip.webp"]',
  1,
  1,
  5
),
(
  'seoul-ribbon-pearl-layered-necklace',
  'MZ-JWL-204',
  'jewelry',
  'Seoul Ribbon-Pearl Layered Necklace',
  'K-Drama Inspired Double Chain · 18K Gold Vermeil',
  'A romantic, razor-clean double-strand necklace inspired by iconic Seoul drama styling—pairing a sculpted petite gold bow ribbon on the upper chain with a single luminous baroque pearl suspended softly below. Lightweight for all-day layering over silk collars, kamiz necklines, or evening wear.',
  '2.5-Micron 18K Gold Vermeil over 925 Sterling Silver, Natural Baroque Freshwater Pearl',
  'Inner strand 40 cm · Outer strand 46 cm + 5 cm adjuster',
  9200,
  NULL,
  12,
  '/images/products/jewelry-kdrama-necklace.webp',
  'K-drama inspired double-layered 18k gold chain necklace with sculpted ribbon charm and luminous pearl drop on travertine stone',
  '["/images/products/jewelry-kdrama-necklace.webp"]',
  1,
  1,
  6
);
