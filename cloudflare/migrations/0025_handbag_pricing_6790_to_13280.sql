-- Update Handbags pricing to ৳6,790 – ৳13,280 (compare_at_price remains NULL)

UPDATE products
SET
  price = 13280,
  compare_at_price = NULL,
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'dhaka-emerald-atelier-tote';

UPDATE products
SET
  price = 6790,
  compare_at_price = NULL,
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'dhanmondi-espresso-woven-clutch';
