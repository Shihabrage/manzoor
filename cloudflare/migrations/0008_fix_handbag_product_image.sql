-- Repair handbag products that accidentally received a jewelry or other cross-category stock image

UPDATE products
SET
  image = '/images/products/hero-emerald-tote.webp',
  image_alt = 'Deep emerald structured calfskin leather handbag on travertine plinth',
  gallery_json = '["/images/products/hero-emerald-tote.webp","/images/products/bag-cognac-tote.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'dhaka-emerald-atelier-tote'
  AND (
    image LIKE '/images/products/jewelry-%'
    OR image LIKE '/images/products/scarf-%'
    OR image LIKE '/images/products/acc-%'
    OR gallery_json LIKE '%/images/products/jewelry-%'
    OR gallery_json LIKE '%/images/products/scarf-%'
    OR gallery_json LIKE '%/images/products/acc-%'
  );

UPDATE products
SET
  image = '/images/products/bag-cognac-tote.webp',
  image_alt = 'Cognac tan structured calfskin leather everyday tote bag',
  gallery_json = '["/images/products/bag-cognac-tote.webp","/images/products/hero-emerald-tote.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'gulshan-cognac-everyday-tote'
  AND (
    image LIKE '/images/products/jewelry-%'
    OR image LIKE '/images/products/scarf-%'
    OR image LIKE '/images/products/acc-%'
  );

UPDATE products
SET
  image = '/images/products/bag-ivory-satchel.webp',
  image_alt = 'Warm ivory cream leather top-handle satchel handbag',
  gallery_json = '["/images/products/bag-ivory-satchel.webp","/images/products/bag-espresso-clutch.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'shonar-ivory-top-handle-satchel'
  AND (
    image LIKE '/images/products/jewelry-%'
    OR image LIKE '/images/products/scarf-%'
    OR image LIKE '/images/products/acc-%'
  );

UPDATE products
SET
  image = '/images/products/bag-espresso-clutch.webp',
  image_alt = 'Deep espresso woven calfskin leather evening clutch with gold clasp',
  gallery_json = '["/images/products/bag-espresso-clutch.webp","/images/products/bag-ivory-satchel.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'dhanmondi-espresso-woven-clutch'
  AND (
    image LIKE '/images/products/jewelry-%'
    OR image LIKE '/images/products/scarf-%'
    OR image LIKE '/images/products/acc-%'
  );
