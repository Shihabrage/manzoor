-- Pre-launch honest chatbot mode: distinguish real admin-added products from seeded preview items

ALTER TABLE products ADD COLUMN is_real_product INTEGER NOT NULL DEFAULT 0;

ALTER TABLE chatbot_settings ADD COLUMN catalog_mode TEXT NOT NULL DEFAULT 'auto';
ALTER TABLE chatbot_settings ADD COLUMN prelaunch_message TEXT NOT NULL DEFAULT 'Thank you so much for your interest in MANZOOR. Our inaugural collection is currently being crafted with the utmost care, and live sales have not opened just yet. We are honored to keep you with us as a valued early client—our Gulshan studio will personally reach back out to you the moment we launch, so you are among the very first to experience the ultimate in quiet luxury.';

UPDATE chatbot_settings
SET
  catalog_mode = 'auto',
  prelaunch_message = 'Thank you so much for your interest in MANZOOR. Our inaugural collection is currently being crafted with the utmost care, and live sales have not opened just yet. We are honored to keep you with us as a valued early client—our Gulshan studio will personally reach back out to you the moment we launch, so you are among the very first to experience the ultimate in quiet luxury.',
  welcome_message = 'Assalamu Alaikum! Welcome to MANZOOR Client Care. Thank you for visiting our Gulshan house—ask us about our upcoming collections, brand story, or join our private launch list in English or Bangla.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE key = 'default';
