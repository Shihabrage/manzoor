-- Replace Korean pearl hair clip with K-drama-inspired Seoul Frosted Shark Claw Clip (৳7,200)

UPDATE products
SET
  name = 'Seoul Frosted Shark Claw Clip',
  subtitle = 'K-Drama Inspired Matte Acetate · Brushed Gold Spring',
  description = 'An iconic Seoul K-drama inspired sculpted shark claw clip crafted from velvety frosted matte cellulose acetate in a soft translucent champagne-to-emerald mist tone with a durable brushed antique-gold tension spring. Rounded interlocking teeth hold thick or fine hair securely in effortless French twists and loose updos without creasing or pulling, arriving in a signature velvet drawstring pouch.',
  material = 'Premium Matte Frosted Cellulose Acetate, Brushed Antique-Gold Solid Metal Tension Spring',
  dimensions = '11 cm × 5 cm · Non-slip contoured hold for medium to thick hair',
  price = 7200,
  compare_at_price = NULL,
  image = '/images/products/jewelry-kdrama-shark-claw.webp',
  image_alt = 'K-drama inspired velvety frosted matte champagne-and-emerald shark claw hair clip with brushed gold spring on travertine stone',
  gallery_json = '["/images/products/jewelry-kdrama-shark-claw.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'cheongdam-korean-pearl-hair-clip';

UPDATE categories
SET
  note = 'Loose Hand Bracelets, Finger Rings, Frosted Shark Claw Clips & Vermeil',
  description = 'Delicate K-drama-inspired loose hand bracelets, stackable finger rings, frosted shark claw hair clips, and 18k gold vermeil jewelry—crafted for effortless everyday poise and festive elegance.'
WHERE slug = 'jewelry';
