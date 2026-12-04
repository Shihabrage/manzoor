-- Align all product prices strictly within the ৳7,000 – ৳13,000 BDT tier (compare_at_price remains NULL)

UPDATE products SET price = 13000, compare_at_price = NULL WHERE slug = 'dhaka-emerald-atelier-tote';
UPDATE products SET price = 10500, compare_at_price = NULL WHERE slug = 'dhanmondi-espresso-woven-clutch';

UPDATE products SET price = 11500, compare_at_price = NULL WHERE slug = 'sylhet-emerald-cashmere-shawl';
UPDATE products SET price = 9500,  compare_at_price = NULL WHERE slug = 'crimson-jamdani-silk-scarf';
UPDATE products SET price = 8500,  compare_at_price = NULL WHERE slug = 'champagne-mulberry-evening-stole';

UPDATE products SET price = 9800,  compare_at_price = NULL WHERE slug = 'padma-baroque-pearl-pendant';
UPDATE products SET price = 8900,  compare_at_price = NULL WHERE slug = 'chandbali-pearl-drop-earrings';
UPDATE products SET price = 8500,  compare_at_price = NULL WHERE slug = 'sonargaon-hammered-gold-cuff';
UPDATE products SET price = 7500,  compare_at_price = NULL WHERE slug = 'atelier-chestnut-card-wallet';
UPDATE products SET price = 7000,  compare_at_price = NULL WHERE slug = 'emerald-leather-eyewear-case';

-- Ensure every product row (including any unpublished/custom entries) stays strictly within 7,000 – 13,000 and has no slash-out price
UPDATE products
SET
  price = CASE
    WHEN price < 7000 THEN 7000
    WHEN price > 13000 THEN 13000
    ELSE price
  END,
  compare_at_price = NULL,
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now');
