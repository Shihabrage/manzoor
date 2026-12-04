-- Rename category display name to "Hijab" (keeping slug 'scarves' intact for URL stability)
UPDATE categories
SET
  name = 'Hijab'
WHERE slug = 'scarves';
