-- Unified Customer Database (deduplicated by phone number, keeping name & contact details when available)

CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phone TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'order' CHECK (source IN ('order', 'checkout_lead', 'chat', 'inquiry', 'manual')),
  notes TEXT NOT NULL DEFAULT '',
  first_seen_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  last_seen_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers (phone);
CREATE INDEX IF NOT EXISTS idx_customers_name ON customers (name);
CREATE INDEX IF NOT EXISTS idx_customers_source ON customers (source);
CREATE INDEX IF NOT EXISTS idx_customers_last_seen ON customers (last_seen_at DESC);

-- Backfill existing customers from historical orders
INSERT INTO customers (phone, name, email, address, source, first_seen_at, last_seen_at, created_at, updated_at)
SELECT
  TRIM(customer_phone) AS phone,
  TRIM(customer_name) AS name,
  TRIM(customer_email) AS email,
  TRIM(shipping_address) AS address,
  'order' AS source,
  created_at,
  created_at,
  created_at,
  updated_at
FROM orders
WHERE TRIM(customer_phone) != ''
ORDER BY id ASC
ON CONFLICT(phone) DO UPDATE SET
  name = CASE WHEN excluded.name != '' THEN excluded.name ELSE customers.name END,
  email = CASE WHEN excluded.email != '' THEN excluded.email ELSE customers.email END,
  address = CASE WHEN excluded.address != '' THEN excluded.address ELSE customers.address END,
  source = 'order',
  last_seen_at = CASE WHEN excluded.last_seen_at > customers.last_seen_at THEN excluded.last_seen_at ELSE customers.last_seen_at END,
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now');

-- Backfill existing customers from abandoned checkout leads
INSERT INTO customers (phone, name, email, address, source, first_seen_at, last_seen_at, created_at, updated_at)
SELECT
  REPLACE(REPLACE(REPLACE(TRIM(customer_phone), ' ', ''), '-', ''), '+880', '0') AS phone,
  TRIM(customer_name) AS name,
  TRIM(customer_email) AS email,
  TRIM(shipping_address) AS address,
  'checkout_lead' AS source,
  created_at,
  updated_at,
  created_at,
  updated_at
FROM abandoned_leads
WHERE LENGTH(REPLACE(REPLACE(TRIM(customer_phone), ' ', ''), '-', '')) >= 7
ORDER BY id ASC
ON CONFLICT(phone) DO UPDATE SET
  name = CASE WHEN customers.name = '' AND excluded.name != '' THEN excluded.name ELSE customers.name END,
  email = CASE WHEN customers.email = '' AND excluded.email != '' THEN excluded.email ELSE customers.email END,
  address = CASE WHEN customers.address = '' AND excluded.address != '' THEN excluded.address ELSE customers.address END,
  last_seen_at = CASE WHEN excluded.last_seen_at > customers.last_seen_at THEN excluded.last_seen_at ELSE customers.last_seen_at END,
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now');

-- Backfill existing customers from live chat messages
INSERT INTO customers (phone, name, source, first_seen_at, last_seen_at, created_at, updated_at)
SELECT
  TRIM(phone) AS phone,
  TRIM(customer_name) AS name,
  'chat' AS source,
  created_at,
  created_at,
  created_at,
  created_at
FROM customer_messages
WHERE sender = 'customer' AND TRIM(phone) != ''
ORDER BY id ASC
ON CONFLICT(phone) DO UPDATE SET
  name = CASE WHEN customers.name = '' AND excluded.name != '' THEN excluded.name ELSE customers.name END,
  last_seen_at = CASE WHEN excluded.last_seen_at > customers.last_seen_at THEN excluded.last_seen_at ELSE customers.last_seen_at END,
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now');

-- Backfill existing customers from contact inquiries that provided a phone number
INSERT INTO customers (phone, name, email, source, first_seen_at, last_seen_at, created_at, updated_at)
SELECT
  REPLACE(REPLACE(REPLACE(TRIM(phone), ' ', ''), '-', ''), '+880', '0') AS phone,
  TRIM(name) AS name,
  TRIM(email) AS email,
  'inquiry' AS source,
  created_at,
  created_at,
  created_at,
  created_at
FROM contact_inquiries
WHERE LENGTH(REPLACE(REPLACE(TRIM(phone), ' ', ''), '-', '')) >= 7
ORDER BY id ASC
ON CONFLICT(phone) DO UPDATE SET
  name = CASE WHEN customers.name = '' AND excluded.name != '' THEN excluded.name ELSE customers.name END,
  email = CASE WHEN customers.email = '' AND excluded.email != '' THEN excluded.email ELSE customers.email END,
  last_seen_at = CASE WHEN excluded.last_seen_at > customers.last_seen_at THEN excluded.last_seen_at ELSE customers.last_seen_at END,
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now');
