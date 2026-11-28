-- Strict category isolation: normalize slugs, pin seeded products to their canonical categories,
-- backfill order item categories, add exact category+slug index, and enforce category integrity triggers.

-- 1. Normalize existing category and product category slugs
UPDATE categories
SET slug = LOWER(TRIM(slug))
WHERE slug != LOWER(TRIM(slug));

UPDATE products
SET
  category_slug = LOWER(TRIM(category_slug)),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE category_slug != LOWER(TRIM(category_slug));

-- 2. Guarantee canonical seeded products remain strictly within their designated category
UPDATE products
SET category_slug = 'handbags', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug IN (
  'dhaka-emerald-atelier-tote',
  'gulshan-cognac-everyday-tote',
  'shonar-ivory-top-handle-satchel',
  'dhanmondi-espresso-woven-clutch'
) AND category_slug != 'handbags';

UPDATE products
SET category_slug = 'jewelry', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug IN (
  'padma-baroque-pearl-pendant',
  'sonargaon-hammered-gold-cuff',
  'chandbali-pearl-drop-earrings'
) AND category_slug != 'jewelry';

UPDATE products
SET category_slug = 'scarves', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug IN (
  'crimson-jamdani-silk-scarf',
  'sylhet-emerald-cashmere-shawl',
  'champagne-mulberry-evening-stole'
) AND category_slug != 'scarves';

UPDATE products
SET category_slug = 'accessories', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug IN (
  'atelier-chestnut-card-wallet',
  'emerald-leather-eyewear-case'
) AND category_slug != 'accessories';

-- 3. Backfill empty category_slug on historical order_items where possible
UPDATE order_items
SET category_slug = (
  SELECT p.category_slug
  FROM products p
  WHERE p.slug = order_items.product_slug
)
WHERE category_slug = ''
  AND EXISTS (SELECT 1 FROM products p WHERE p.slug = order_items.product_slug);

-- 4. Exact composite index for strict category-scoped product lookups
CREATE INDEX IF NOT EXISTS idx_products_category_slug_exact
  ON products (category_slug, slug, is_published);

-- 5. Enforce valid, non-reserved category slugs at the database level
CREATE TRIGGER IF NOT EXISTS trg_categories_validate_insert
BEFORE INSERT ON categories
FOR EACH ROW
WHEN TRIM(NEW.slug) = '' OR LOWER(TRIM(NEW.slug)) != NEW.slug OR NEW.slug = 'all'
BEGIN
  SELECT RAISE(ABORT, 'Invalid or reserved category slug');
END;

CREATE TRIGGER IF NOT EXISTS trg_categories_validate_update
BEFORE UPDATE OF slug ON categories
FOR EACH ROW
WHEN TRIM(NEW.slug) = '' OR LOWER(TRIM(NEW.slug)) != NEW.slug OR NEW.slug = 'all'
BEGIN
  SELECT RAISE(ABORT, 'Invalid or reserved category slug');
END;

-- 6. Enforce that every product belongs strictly to an existing, valid category
CREATE TRIGGER IF NOT EXISTS trg_products_validate_category_insert
BEFORE INSERT ON products
FOR EACH ROW
WHEN TRIM(NEW.category_slug) = ''
  OR LOWER(TRIM(NEW.category_slug)) != NEW.category_slug
  OR NEW.category_slug = 'all'
  OR NOT EXISTS (SELECT 1 FROM categories WHERE slug = NEW.category_slug)
BEGIN
  SELECT RAISE(ABORT, 'Product must belong to an existing valid category');
END;

CREATE TRIGGER IF NOT EXISTS trg_products_validate_category_update
BEFORE UPDATE OF category_slug ON products
FOR EACH ROW
WHEN TRIM(NEW.category_slug) = ''
  OR LOWER(TRIM(NEW.category_slug)) != NEW.category_slug
  OR NEW.category_slug = 'all'
  OR NOT EXISTS (SELECT 1 FROM categories WHERE slug = NEW.category_slug)
BEGIN
  SELECT RAISE(ABORT, 'Product must belong to an existing valid category');
END;
