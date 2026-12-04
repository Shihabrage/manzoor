-- First-party multi-channel traffic & campaign attribution on orders
-- Tracks Facebook, Instagram, TikTok, Google Search, AI Search (ChatGPT/Perplexity/Gemini),
-- WhatsApp/referral traffic, and short Ref tags for hybrid attribution.
ALTER TABLE orders ADD COLUMN utm_source TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN utm_medium TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN utm_campaign TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN utm_content TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN landing_page TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN referrer TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN attribution_ref TEXT NOT NULL DEFAULT '';
