-- Luxury value pricing tier (৳8,500–৳34,500), removal of discount slash-outs,
-- and heirloom material & lifetime atelier care positioning.

-- Clear all compare_at_price slash-outs across the entire catalog
UPDATE products
SET
  compare_at_price = NULL,
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE compare_at_price IS NOT NULL;

-- Handbags (৳22,500 – ৳34,500)
UPDATE products
SET
  price = 34500,
  compare_at_price = NULL,
  subtitle = 'Heirloom Full-Grain Calfskin · Atelier Flagship',
  material = 'LWG Gold-rated full-grain Italian calfskin · Solid brushed brass clasp · Lambskin-suede lining',
  description = 'Our flagship architectural tote, hand-cut in small batches from supple full-grain Italian calfskin in MANZOOR''s signature deep emerald. Finished with hand-burnished edge paint, suede-lined interior pockets, solid brushed-brass hardware, and a detachable shoulder strap. Presented in a numbered dust bag with complimentary lifetime atelier conditioning and hardware care.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'dhaka-emerald-atelier-tote';

UPDATE products
SET
  price = 31500,
  compare_at_price = NULL,
  subtitle = 'Vegetable-Tanned Heirloom Carryall',
  material = 'Full-grain vegetable-tanned Tuscan calfskin · Heavyweight organic twill lining · Solid brass feet',
  description = 'Crafted from rich vegetable-tanned cognac calfskin chosen for the warm honey patina it develops over decades of carry. Structured to accommodate a 13-inch laptop without losing its clean architectural stance, reinforced with saddle-stitched handles and backed by complimentary lifetime MANZOOR atelier leather care.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'gulshan-cognac-everyday-tote';

UPDATE products
SET
  price = 28500,
  compare_at_price = NULL,
  subtitle = 'Smooth Ivory Calfskin · Heirloom Turn-Lock',
  material = 'Full-grain smooth ivory calfskin · Satin-brushed solid brass turn-lock · Kidskin-lined interior',
  description = 'A serene warm-ivory satchel balanced with a custom satin-brushed brass turn-lock clasp and a removable crossbody strap for formal occasions and private gatherings. Hand-finished along every seam and accompanied by a breathable archival cotton dust bag and complimentary lifetime atelier care.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'shonar-ivory-top-handle-satchel';

UPDATE products
SET
  price = 22500,
  compare_at_price = NULL,
  subtitle = 'Hand-Woven Intrecciato Evening Frame Clutch',
  material = 'Hand-plaited full-grain espresso calfskin · Brushed solid brass frame · Champagne silk-satin lining',
  description = 'Individually hand-woven strips of supple deep-espresso calfskin set into an architectural brushed-brass frame clasp. Lined in champagne silk satin to safeguard evening essentials, delivered in an archival keepsake box with complimentary lifetime atelier restoration.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'dhanmondi-espresso-woven-clutch';

-- Jewelry (৳12,500 – ৳15,500)
UPDATE products
SET
  price = 15500,
  compare_at_price = NULL,
  subtitle = 'Heirloom Baroque Pearl · Heavy 18K Gold Vermeil',
  material = '2.5-micron 18k antique-gold vermeil over recycled 925 sterling silver · Natural baroque freshwater pearl',
  description = 'Every organic baroque freshwater pearl is hand-selected at our Dhaka atelier for deep nacre and warm iridescence, suspended from a finely beaded heavy 18k gold vermeil chain over solid sterling silver. Arrives in a suede-lined jewel case with complimentary lifetime re-polishing and clasp care.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'padma-baroque-pearl-pendant';

UPDATE products
SET
  price = 12500,
  compare_at_price = NULL,
  subtitle = 'Hand-Forged Bengal Metalwork Cuff',
  material = 'Hand-hammered 2.5-micron 18k antique-gold vermeil over 925 sterling silver · Hypoallergenic finish',
  description = 'Inspired by historic Sonargaon goldsmithing, each open cuff is individually hand-hammered by master artisans so every facet catches soft ambient light. Weighted for heirloom longevity and supported by complimentary lifetime MANZOOR atelier re-polishing and care.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'sonargaon-hammered-gold-cuff';

UPDATE products
SET
  price = 14000,
  compare_at_price = NULL,
  subtitle = 'Sculpted Heritage Drops · 18K Vermeil & Pearl',
  material = '2.5-micron 18k antique-gold vermeil over 925 sterling silver · Matched teardrop freshwater pearls',
  description = 'A refined contemporary study of classic Bengal crescent earrings, pairing hand-sculpted antique gold vermeil with luminous matched teardrop pearls. Balanced for effortless all-evening wear and protected by complimentary lifetime atelier cleaning and finish care.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'chandbali-pearl-drop-earrings';

-- Silk & Scarves (৳15,000 – ৳24,500)
UPDATE products
SET
  price = 18500,
  compare_at_price = NULL,
  subtitle = 'Master-Loom Narayanganj Jamdani · Mulberry Silk',
  material = '100% handwoven Narayanganj mulberry silk · Tested antique zari inlay · Hand-twisted fringe',
  description = 'Woven over multiple weeks on traditional pit looms in Narayanganj by third-generation Jamdani masters, interlacing deep wine mulberry silk with luminous antique zari motifs. Each scarf is a collectible heirloom textile presented in an archival keepsake box with lifetime preservation care guidance.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'crimson-jamdani-silk-scarf';

UPDATE products
SET
  price = 24500,
  compare_at_price = NULL,
  subtitle = 'Grade-A Cashmere & Mulberry Silk Heirloom Shawl',
  material = '70% Grade-A cashmere · 30% pure mulberry silk · Hand-knotted champagne fringe',
  description = 'Woven to feather-light warmth in MANZOOR''s signature deep emerald with a luminous champagne selvedge and hand-knotted tassels. Designed to be worn across generations and delivered with a breathable archival storage pouch and lifetime atelier care guidance.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'sylhet-emerald-cashmere-shawl';

UPDATE products
SET
  price = 15000,
  compare_at_price = NULL,
  subtitle = 'Heavyweight 22-Momme Pure Mulberry Silk',
  material = '100% Grade-6A 22-momme pure mulberry silk · Hand-rolled antique-gold selvedge',
  description = 'A fluid champagne-ivory evening stole woven from lustrous Grade-6A heavyweight mulberry silk and finished with hand-rolled edges and a quiet antique-gold border. Crafted to drape effortlessly across seasons, complete with an archival storage sleeve and lifetime atelier care guidance.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'champagne-mulberry-evening-stole';

-- Finer Accessories (৳8,500 – ৳9,800)
UPDATE products
SET
  price = 9800,
  compare_at_price = NULL,
  subtitle = 'Full-Grain Chestnut Calfskin · Hand-Painted Edges',
  material = 'Full-grain Italian chestnut calfskin · Six-coat hand-painted edges · Solid brushed brass snap',
  description = 'Six precision-skived card slots and a folded-note compartment stitched in rich full-grain chestnut calfskin that develops a distinguished patina with age. Finished with hand-burnished edges and covered by complimentary lifetime MANZOOR atelier conditioning and stitch care.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'atelier-chestnut-card-wallet';

UPDATE products
SET
  price = 8500,
  compare_at_price = NULL,
  subtitle = 'Structured Calfskin & Microsuede Archival Case',
  material = 'Full-grain olive-emerald pebbled calfskin · Champagne microsuede lining · Solid brass stud',
  description = 'Architectural protection for opticals and statement eyewear, shaped from supple full-grain pebbled calfskin over a resilient molded core and lined in scratch-free champagne microsuede. Backed by complimentary lifetime MANZOOR atelier leather conditioning.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'emerald-leather-eyewear-case';

-- Align editorial brand & category copy with heirloom craft & lifetime care
UPDATE brand_content
SET
  collection_description = 'Explore our four signature houses—crafted in small batches from heirloom materials and backed by complimentary lifetime atelier care.',
  story_body = 'MANZOOR is a Dhaka luxury house devoted to permanence: full-grain Italian and Tuscan leathers, heavy 18k gold vermeil over sterling silver, and Narayanganj pit-loom Jamdani silk. We never discount our craft; every numbered piece is priced transparently for enduring value and accompanied by complimentary lifetime atelier care.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE key = 'home';

UPDATE categories
SET
  note = 'Heirloom Full-Grain Calfskin · Lifetime Care',
  description = 'Architectural small-batch silhouettes cut from LWG Gold-rated calfskin with solid brushed-brass hardware and complimentary lifetime atelier conditioning.'
WHERE slug = 'handbags';

UPDATE categories
SET
  note = 'Heavy 18K Gold Vermeil & Baroque Pearls',
  description = 'Hand-forged ornaments in 2.5-micron 18k antique-gold vermeil over sterling silver and luminous natural freshwater pearls, backed by lifetime atelier polishing.'
WHERE slug = 'jewelry';

UPDATE categories
SET
  note = 'Master-Loom Jamdani Silk & Grade-A Cashmere',
  description = 'Collectible textiles honoring Narayanganj pit-loom weaving heritage and Grade-A cashmere blends, delivered in archival keepsake boxes.'
WHERE slug = 'scarves';

UPDATE categories
SET
  note = 'Small Leather Heirloom Goods · Lifetime Care',
  description = 'Precision-skived card wallets and structured calfskin eyewear cases finished with multi-coat hand-painted edges and lifetime leather conditioning.'
WHERE slug = 'accessories';
