-- Fashion Director revision of Everyday Jewelry: replace generic clover bracelet with
-- authentic Seoul K-drama asymmetrical molten-crescent & dangling-pearl loose hand bracelet,
-- and refine editorial fashion styling copy across all 3 pieces.

UPDATE categories
SET
  note = 'Seoul Loose-Drape Bracelets · Fine Leg Payel · Stackable Hand Rings',
  description = 'Sculpted Seoul-inspired quiet luxury designed for Bangladeshi women—asymmetrical loose-drape hand bracelets, whisper-fine gold leg payels, and stackable everyday hand rings crafted in 18k champagne-gold vermeil.',
  image = '/images/products/everyday-seoul-bracelet-v2.webp',
  image_alt = 'Seoul K-drama inspired asymmetrical 18k champagne-gold loose hand bracelet with curved molten bar, paperclip links, and dangling freshwater pearl on travertine stone'
WHERE slug = 'everyday-jewelry';

UPDATE products
SET
  name = 'Seoul Crescent & Pearl Loose Hand Bracelet',
  subtitle = 'Asymmetrical K-Drama Loose Drape · 18K Champagne Gold',
  description = 'Designed in the spirit of iconic Seoul fine jewelry, this whisper-light asymmetrical loose hand bracelet balances a sleek hand-curved molten-gold bar with elongated paperclip links, a single micro-bezel crystal station, and a fluid dangling teardrop pearl tail that catches soft light with every hand movement. Effortless worn solo over tailored cuffs or stacked lightly for evening dawats.',
  material = '2.5-Micron 18K Pale Champagne Gold Vermeil over 925 Sterling Silver, Natural Teardrop Freshwater Pearl, Micro-Bezel Crystal',
  dimensions = '16 cm wrist arc + 4.5 cm fluid pearl-drop loose extension tail',
  price = 8600,
  compare_at_price = NULL,
  image = '/images/products/everyday-seoul-bracelet-v2.webp',
  image_alt = 'Seoul K-drama inspired asymmetrical 18k champagne-gold loose hand bracelet with curved molten bar, paperclip links, and dangling freshwater pearl on travertine stone',
  gallery_json = '["/images/products/everyday-seoul-bracelet-v2.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'gangnam-clover-loose-hand-bracelet';

UPDATE products
SET
  subtitle = 'Whisper-Fine Everyday Leg Payel (Pair) · 18K Champagne Gold',
  description = 'Where Seoul minimalism meets Bengal heritage—an ultra-slender everyday leg payel pair woven in fine 18k champagne-gold links punctuated by miniature gold bead drops and luminous seed pearls. Engineered to sit feather-light and silent along the ankle bone, pairing seamlessly with tailored trousers, loafers, and festive sarees.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'gulshan-delicate-gold-payel';

UPDATE products
SET
  subtitle = 'Seoul Minimalist Stackable Hand Rings (Set of 3) · 18K Gold',
  description = 'A balanced three-ring styling wardrobe inspired by K-drama editorial minimalism: a fine textured gold band, a luminous solitaire freshwater pearl ring, and a signature emerald-accent solitaire. Proportioned for airy knuckle-to-base stacking or worn individually across fingers for understated daily polish.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'hannam-pearl-gold-hand-ring-set';
