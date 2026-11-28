-- Refine brand story editorial copy for quiet-luxury positioning without discount language
UPDATE brand_content
SET
  story_body = 'MANZOOR is a Dhaka luxury house devoted to permanence: full-grain Italian and Tuscan leathers, heavy 18k gold vermeil over sterling silver, and Narayanganj pit-loom Jamdani silk. Every numbered piece is priced transparently for enduring value and accompanied by complimentary lifetime atelier care.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE key = 'home';
