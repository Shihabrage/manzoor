-- Remove "ঢাকা, বাংলাদেশ" prefix from bangla_tagline on the storefront
UPDATE brand_content
SET
  bangla_tagline = 'যত্নে গড়া আভিজাত্য',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE key = 'home';
