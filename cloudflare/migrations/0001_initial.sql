-- Initial schema and seed data for MANZOOR on Cloudflare D1

CREATE TABLE IF NOT EXISTS brand_content (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL UNIQUE DEFAULT 'home',
  announcement TEXT NOT NULL DEFAULT 'Thoughtfully selected in Bangladesh',
  hero_eyebrow TEXT NOT NULL DEFAULT 'The MANZOOR collection · Dhaka',
  hero_title TEXT NOT NULL DEFAULT 'The art of carrying',
  hero_accent TEXT NOT NULL DEFAULT 'beautifully.',
  hero_description TEXT NOT NULL DEFAULT 'A considered collection of women’s accessories, shaped by quiet confidence, enduring design and the artistry of Bangladesh.',
  hero_image TEXT NOT NULL DEFAULT '/images/product-leather-crossbody.svg',
  hero_image_alt TEXT NOT NULL DEFAULT 'Illustration of a sculptural leather handbag',
  collection_eyebrow TEXT NOT NULL DEFAULT 'An expression of considered style',
  collection_heading TEXT NOT NULL DEFAULT 'The collection',
  collection_description TEXT NOT NULL DEFAULT 'Three facets of personal style. United by a love of form, material and detail.',
  story_eyebrow TEXT NOT NULL DEFAULT 'Our point of view',
  story_heading TEXT NOT NULL DEFAULT 'Beautifully made. Unmistakably yours.',
  story_body TEXT NOT NULL DEFAULT 'MANZOOR is a study in considered design: expressive forms, tactile materials and the small details that make a piece feel personal. Rooted in Bangladesh and open to the world, our point of view is simple—choose with care, and keep what you love.',
  contact_heading TEXT NOT NULL DEFAULT 'The finest details speak softly.',
  contact_description TEXT NOT NULL DEFAULT 'For press, partnerships or a note to our team, we’d be delighted to hear from you.',
  contact_email TEXT NOT NULL DEFAULT '',
  contact_phone TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS collection_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  number TEXT NOT NULL,
  name TEXT NOT NULL,
  note TEXT NOT NULL,
  image TEXT NOT NULL,
  image_alt TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  is_published INTEGER NOT NULL DEFAULT 1 CHECK (is_published IN (0, 1))
);

CREATE INDEX IF NOT EXISTS idx_collection_entries_published_order
  ON collection_entries (is_published, sort_order, id);

CREATE TABLE IF NOT EXISTS contact_inquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  subject TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'resolved')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_contact_inquiries_status ON contact_inquiries (status);
CREATE INDEX IF NOT EXISTS idx_contact_inquiries_created_at ON contact_inquiries (created_at DESC);

CREATE TABLE IF NOT EXISTS inquiry_rate_limits (
  ip_hash TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (ip_hash, window_start)
);

-- Seed default MANZOOR editorial content
INSERT OR IGNORE INTO brand_content (key) VALUES ('home');

INSERT OR IGNORE INTO collection_entries (slug, number, name, note, image, image_alt, sort_order, is_published)
VALUES
  (
    'the-carry-collection',
    '01',
    'The carry collection',
    'Handbags · Everyday silhouettes',
    '/images/product-leather-crossbody.svg',
    'Illustrated structured handbag in a warm leather tone',
    1,
    1
  ),
  (
    'objects-of-adornment',
    '02',
    'Objects of adornment',
    'Jewelry · A considered finishing touch',
    '/images/product-jewelry.svg',
    'Illustrated pearl and gold necklace',
    2,
    1
  ),
  (
    'the-finer-details',
    '03',
    'The finer details',
    'Accessories · Made to be kept',
    '/images/product-textile.svg',
    'Illustrated patterned textile in deep wine and antique gold',
    3,
    1
  );
