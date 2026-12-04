-- Rename category display name to "Scarf & Hijab" (keeping slug 'scarves' intact for URL stability)
UPDATE categories
SET
  name = 'Scarf & Hijab'
WHERE slug = 'scarves';
