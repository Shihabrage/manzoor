-- Unified Contacts Database for Customers, Manufacturers, and Fashion Designers
-- Includes soft-delete support (deleted_at), role-specific attributes, query indexes, and backfill from customers

CREATE TABLE IF NOT EXISTS contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contact_type TEXT NOT NULL DEFAULT 'Customer' CHECK (contact_type IN ('Customer', 'Manufacturer', 'Fashion Designer')),
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  country_city TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Pending')),
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('order', 'checkout_lead', 'chat', 'inquiry', 'manual')),
  -- Customer-specific fields
  customer_tier TEXT NOT NULL DEFAULT 'Standard',
  shipping_address TEXT NOT NULL DEFAULT '',
  -- Manufacturer-specific fields
  company_name TEXT NOT NULL DEFAULT '',
  production_category TEXT NOT NULL DEFAULT '',
  moq TEXT NOT NULL DEFAULT '',
  -- Fashion Designer-specific fields
  brand_or_studio_name TEXT NOT NULL DEFAULT '',
  specialization TEXT NOT NULL DEFAULT '',
  portfolio_url TEXT NOT NULL DEFAULT '',
  -- Shared notes & timestamps
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  deleted_at TEXT DEFAULT NULL
);

-- Recommended & composite indexes for fast filtering, sorting, and live counts
CREATE INDEX IF NOT EXISTS idx_contacts_type_deleted_created ON contacts (contact_type, deleted_at, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contacts_email ON contacts (email);
CREATE INDEX IF NOT EXISTS idx_contacts_phone ON contacts (phone);
CREATE INDEX IF NOT EXISTS idx_contacts_status_deleted ON contacts (status, deleted_at);
CREATE INDEX IF NOT EXISTS idx_contacts_created_at ON contacts (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contacts_country_city ON contacts (country_city);
CREATE UNIQUE INDEX IF NOT EXISTS idx_contacts_customer_phone_active
  ON contacts (phone)
  WHERE contact_type = 'Customer' AND phone != '' AND deleted_at IS NULL;

-- Backfill existing customers into unified contacts table as Customer records
INSERT OR IGNORE INTO contacts (
  contact_type,
  full_name,
  email,
  phone,
  country_city,
  status,
  source,
  customer_tier,
  shipping_address,
  notes,
  created_at,
  updated_at
)
SELECT
  'Customer',
  name,
  email,
  phone,
  CASE
    WHEN LOWER(address) LIKE '%dhaka%' THEN 'Dhaka, Bangladesh'
    WHEN LOWER(address) LIKE '%chittagong%' OR LOWER(address) LIKE '%chattogram%' THEN 'Chattogram, Bangladesh'
    WHEN LOWER(address) LIKE '%sylhet%' THEN 'Sylhet, Bangladesh'
    WHEN address != '' THEN 'Bangladesh'
    ELSE ''
  END,
  CASE WHEN source = 'checkout_lead' THEN 'Pending' ELSE 'Active' END,
  source,
  CASE WHEN source = 'order' THEN 'Standard' ELSE 'Prospect' END,
  address,
  notes,
  created_at,
  updated_at
FROM customers
WHERE phone != '';
