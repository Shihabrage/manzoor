-- Use pure still-life textile photography (no AI human portraits) for Hijab & Scarves category, products, and Brand Story

UPDATE categories
SET
  image = '/images/products/scarf-jamdani-silk.webp',
  image_alt = 'Handwoven deep crimson and antique-gold Jamdani silk hijab and scarf resting on travertine stone'
WHERE slug = 'scarves';

UPDATE products
SET
  image = '/images/products/scarf-jamdani-silk.webp',
  image_alt = 'Handwoven crimson and antique-gold Jamdani silk hijab and scarf',
  gallery_json = '["/images/products/scarf-jamdani-silk.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'crimson-jamdani-silk-scarf';

UPDATE products
SET
  image = '/images/products/scarf-emerald-shawl.webp',
  image_alt = 'Deep emerald Grade-A cashmere hijab and shawl with champagne selvedge',
  gallery_json = '["/images/products/scarf-emerald-shawl.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'sylhet-emerald-cashmere-shawl';

UPDATE products
SET
  image = '/images/products/scarf-champagne-stole.webp',
  image_alt = 'Luminous champagne-ivory heavyweight mulberry silk hijab and evening stole',
  gallery_json = '["/images/products/scarf-champagne-stole.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'champagne-mulberry-evening-stole';

UPDATE brand_content
SET
  story_image = '/images/products/scarf-jamdani-silk.webp',
  story_image_alt = 'Handwoven deep wine and antique-gold Jamdani silk hijab and scarf',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE key = 'home';
