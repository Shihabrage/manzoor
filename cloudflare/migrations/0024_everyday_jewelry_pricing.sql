-- Set Everyday Jewelry pricing cleanly within ৳3,840 – ৳4,580 (compare_at_price remains NULL)

UPDATE products
SET
  price = 4580,
  compare_at_price = NULL,
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'gangnam-clover-loose-hand-bracelet';

UPDATE products
SET
  price = 4250,
  compare_at_price = NULL,
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'gulshan-delicate-gold-payel';

UPDATE products
SET
  price = 3840,
  compare_at_price = NULL,
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'hannam-pearl-gold-hand-ring-set';
