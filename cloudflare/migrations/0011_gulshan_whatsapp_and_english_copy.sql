-- Brand refinement: Gulshan location, WhatsApp +8801534643289, remove Instagram, remove French wording ("atelier"), and fix cross-product gallery photos

-- 1. Update brand_content to Gulshan, WhatsApp +8801534643289, no Instagram, zero French wording, complimentary delivery = 0
UPDATE brand_content
SET
  announcement = 'Complimentary White-Glove Delivery in Bangladesh · Worldwide Shipping · Lifetime Care',
  collection_description = 'Explore our three signature collections—crafted in small batches from heirloom materials and backed by complimentary lifetime care.',
  story_body = 'MANZOOR is a Dhaka luxury house rooted in Gulshan and devoted to permanence: full-grain Italian and Tuscan leathers, heavy 18k gold vermeil over sterling silver, and Narayanganj pit-loom Jamdani silk. Every numbered piece is priced transparently for enduring value and accompanied by complimentary lifetime care.',
  contact_description = 'For private viewings in Gulshan, bespoke inquiries, or personal assistance with your order, our Dhaka studio team is here for you.',
  contact_phone = '+8801534643289',
  whatsapp_number = '+8801534643289',
  instagram_url = '',
  studio_address = 'Gulshan, Dhaka 1212, Bangladesh',
  delivery_inside_dhaka = 0,
  delivery_outside_dhaka = 0,
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE key = 'home';

-- 2. Remove French "atelier" wording from categories
UPDATE categories
SET
  description = 'Architectural small-batch silhouettes cut from LWG Gold-rated calfskin with solid brushed-brass hardware and complimentary lifetime leather conditioning.'
WHERE slug = 'handbags';

UPDATE categories
SET
  description = 'Hand-forged 2.5-micron 18k antique-gold vermeil jewelry, luminous freshwater pearls, and precision-skived full-grain leather accessories backed by complimentary lifetime care.'
WHERE slug = 'jewelry';

-- 3. Remove French "atelier" wording from product display names, subtitles, and descriptions (keeping slugs intact for SEO/bookmarks)
UPDATE products
SET
  name = 'Dhaka Emerald Signature Tote',
  subtitle = 'Heirloom Full-Grain Calfskin · Signature Flagship',
  description = 'Our flagship architectural tote, hand-cut in small batches from supple full-grain Italian calfskin in MANZOOR''s signature deep emerald. Finished with hand-burnished edge paint, suede-lined interior pockets, solid brushed-brass hardware, and a detachable shoulder strap. Presented in a numbered dust bag with complimentary lifetime leather conditioning and hardware care.'
WHERE slug = 'dhaka-emerald-atelier-tote';

UPDATE products
SET
  name = 'Signature Chestnut Card Wallet',
  description = 'Six precision-skived card slots and a folded-note compartment stitched in rich full-grain chestnut calfskin that develops a distinguished patina with age. Finished with hand-burnished edges and covered by complimentary lifetime MANZOOR conditioning and stitch care.'
WHERE slug = 'atelier-chestnut-card-wallet';

UPDATE products
SET
  description = REPLACE(
    REPLACE(
      REPLACE(
        REPLACE(
          REPLACE(
            REPLACE(description, 'at our Dhaka atelier', 'at our Gulshan studio'),
            'complimentary lifetime MANZOOR atelier', 'complimentary lifetime MANZOOR'
          ),
          'complimentary lifetime atelier', 'complimentary lifetime'
        ),
        'lifetime atelier care', 'lifetime care'
      ),
      'Atelier', 'Studio'
    ),
    'atelier', 'studio'
  ),
  subtitle = REPLACE(REPLACE(subtitle, 'Atelier', 'Signature'), 'atelier', 'studio'),
  -- Clean mismatched cross-product gallery photos so each SKU shows only its own verified image until dedicated multi-angle shots are uploaded
  gallery_json = json_array(image),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE is_published = 1;
