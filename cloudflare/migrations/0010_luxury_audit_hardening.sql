-- Security hardening for customer chat sessions + update live brand email & announcement bar

-- 1. Scope public customer chat history to a per-browser session token (prevents unauthenticated PII lookup by phone)
ALTER TABLE customer_messages ADD COLUMN session_token TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_customer_messages_phone_session
  ON customer_messages (phone, session_token, created_at ASC);

-- 2. Update brand contact email to hello@manzoorbd.com and refresh luxury announcement bar
UPDATE brand_content
SET
  contact_email = 'hello@manzoorbd.com',
  announcement = 'Complimentary White-Glove Delivery in Bangladesh · Worldwide Shipping · Lifetime Atelier Care',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE key = 'home';
