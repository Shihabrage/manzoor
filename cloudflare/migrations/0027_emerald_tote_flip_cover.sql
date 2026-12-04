-- Upgrade Dhaka Emerald Signature Tote with tailored front leather flip cover & brushed antique-gold turnlock

UPDATE products
SET
  description = 'Our flagship architectural tote, hand-cut in small batches from supple full-grain Italian calfskin in MANZOOR''s signature deep emerald. Designed with a tailored fold-over front leather flip cover and solid brushed antique-gold turnlock clasp for effortless security, finished with hand-burnished edge paint, suede-lined interior pockets, and a detachable shoulder strap. Presented in a numbered dust bag with complimentary lifetime leather conditioning and hardware care.',
  image = '/images/products/bag-emerald-flap-tote.webp',
  image_alt = 'Deep emerald structured calfskin leather handbag with tailored front flip cover and brushed antique-gold turnlock resting on travertine stone',
  gallery_json = '["/images/products/bag-emerald-flap-tote.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'dhaka-emerald-atelier-tote';

UPDATE categories
SET
  image = '/images/products/bag-emerald-flap-tote.webp',
  image_alt = 'Deep emerald structured calfskin leather handbag with front flip cover resting on travertine stone'
WHERE slug = 'handbags';

UPDATE brand_content
SET
  hero_image = '/images/products/bag-emerald-flap-tote.webp',
  hero_image_alt = 'Deep emerald structured calfskin leather handbag with tailored front flip cover and antique-gold turnlock on travertine stone',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE key = 'home';
