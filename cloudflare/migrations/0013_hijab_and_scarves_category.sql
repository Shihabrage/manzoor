-- Replace "Silk & Scarves" category with "Hijab & Scarves" featuring Bangladeshi women editorial hijab photography

-- 1. Update category display name, copy, and editorial Bangladeshi hijab portrait (keep slug 'scarves' intact for URL stability)
UPDATE categories
SET
  name = 'Hijab & Scarves',
  note = 'Modest Luxury · Jamdani Silk & Cashmere Hijabs',
  description = 'Graceful hijabs and modest scarves crafted for Bangladeshi women—effortless drape in breathable Narayanganj Jamdani silk, heavyweight mulberry silk, and Grade-A cashmere for everyday elegance and festive dawats.',
  image = '/images/products/scarf-hijab-emerald.webp',
  image_alt = 'Graceful Bangladeshi woman wearing a deep emerald MANZOOR silk hijab with antique-gold woven border'
WHERE slug = 'scarves';

-- 2. Update the 3 Hijab & Scarves creations with matching on-model portraits + textile detail second-angle gallery shots
UPDATE products
SET
  name = 'Crimson Jamdani Silk Hijab & Scarf',
  subtitle = 'Master-Loom Narayanganj Jamdani · Modest Silk Hijab',
  description = 'Woven over multiple weeks on traditional pit looms in Narayanganj by third-generation Jamdani masters, interlacing deep wine mulberry silk with luminous antique zari motifs. Generously proportioned for effortless modest hijab draping and festive dawats, presented in an archival keepsake box with lifetime preservation care guidance.',
  image = '/images/products/scarf-hijab-crimson.webp',
  image_alt = 'Bangladeshi woman wearing MANZOOR crimson Jamdani silk hijab with antique-gold woven motifs',
  gallery_json = '["/images/products/scarf-hijab-crimson.webp","/images/products/scarf-jamdani-silk.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'crimson-jamdani-silk-scarf';

UPDATE products
SET
  name = 'Sylhet Emerald Cashmere Hijab & Shawl',
  subtitle = 'Grade-A Cashmere & Silk · Modest Hijab Drape',
  description = 'Woven to feather-light breathable warmth in MANZOOR''s signature deep emerald with a subtle antique-gold woven border. Styled to drape gracefully as a modest hijab or winter evening shawl for Bangladeshi women, delivered with a breathable archival storage pouch and lifetime care guidance.',
  image = '/images/products/scarf-hijab-emerald.webp',
  image_alt = 'Bangladeshi woman wearing MANZOOR deep emerald cashmere hijab and shawl with gold border',
  gallery_json = '["/images/products/scarf-hijab-emerald.webp","/images/products/scarf-emerald-shawl.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'sylhet-emerald-cashmere-shawl';

UPDATE products
SET
  name = 'Champagne Mulberry Silk Hijab & Stole',
  subtitle = 'Heavyweight 22-Momme Mulberry Silk · Evening Hijab',
  description = 'A fluid champagne-ivory hijab and evening stole woven from lustrous Grade-6A heavyweight mulberry silk with a quiet antique-gold edge border. Breathable, non-slip drape designed for effortless modest elegance across receptions and seasons, complete with an archival storage sleeve and lifetime care guidance.',
  image = '/images/products/scarf-hijab-champagne.webp',
  image_alt = 'Bangladeshi woman wearing MANZOOR luminous champagne mulberry silk hijab and evening stole',
  gallery_json = '["/images/products/scarf-hijab-champagne.webp","/images/products/scarf-champagne-stole.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'champagne-mulberry-evening-stole';

-- 3. Update homepage Brand Story visual and copy to celebrate Bangladeshi modest hijab & scarf craft
UPDATE brand_content
SET
  story_image = '/images/products/scarf-hijab-crimson.webp',
  story_image_alt = 'Bangladeshi woman wearing handwoven crimson and antique-gold Jamdani silk hijab',
  story_body = 'MANZOOR is a Dhaka luxury house rooted in Gulshan and devoted to permanence: full-grain Italian and Tuscan leathers, heavy 18k gold vermeil over sterling silver, and breathable Jamdani silk and cashmere hijabs and scarves crafted for Bangladeshi women. Every numbered piece is priced transparently for enduring value and accompanied by complimentary lifetime care.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE key = 'home';
