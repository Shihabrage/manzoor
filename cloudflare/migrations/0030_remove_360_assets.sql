-- Clear 360° frame sequences, perspective angle maps, and restore standard gallery photo
-- for Gulshan Ivory Top-Handle Satchel now that the storefront uses zoom-only inspection.
UPDATE products
SET
  frames_360_json = '[]',
  perspective_images_json = '{}',
  model_3d_url = '',
  gallery_json = '["/images/products/bag-ivory-satchel.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'gulshan-ivory-top-handle-satchel';
