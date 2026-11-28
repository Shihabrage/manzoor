-- Add International Delivery zone and International Payment option to orders and brand_content

ALTER TABLE brand_content ADD COLUMN international_payment_info TEXT NOT NULL DEFAULT 'International Card, Bank Wire (SWIFT), Wise & Payoneer accepted. Place your order below and our concierge will send your secure payment link via WhatsApp (+8801762049799) or email—or enter your transfer reference if already paid.';

PRAGMA foreign_keys = OFF;

CREATE TABLE orders_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_number TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT NOT NULL DEFAULT '',
  delivery_zone TEXT NOT NULL DEFAULT 'inside_dhaka' CHECK (delivery_zone IN ('inside_dhaka', 'outside_dhaka', 'international')),
  country TEXT NOT NULL DEFAULT 'Bangladesh',
  shipping_address TEXT NOT NULL,
  order_note TEXT NOT NULL DEFAULT '',
  payment_method TEXT NOT NULL CHECK (payment_method IN ('cod', 'bkash', 'international')),
  bkash_sender TEXT NOT NULL DEFAULT '',
  bkash_trx_id TEXT NOT NULL DEFAULT '',
  payment_reference TEXT NOT NULL DEFAULT '',
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'pending_verification', 'verified', 'refunded')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
  delivery_charge INTEGER NOT NULL DEFAULT 0 CHECK (delivery_charge >= 0),
  total INTEGER NOT NULL CHECK (total >= 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

INSERT INTO orders_new (
  id, order_number, customer_name, customer_phone, customer_email,
  delivery_zone, country, shipping_address, order_note, payment_method,
  bkash_sender, bkash_trx_id, payment_reference, payment_status, status,
  subtotal, delivery_charge, total, created_at, updated_at
)
SELECT
  id, order_number, customer_name, customer_phone, customer_email,
  delivery_zone, 'Bangladesh', shipping_address, order_note, payment_method,
  bkash_sender, bkash_trx_id, '', payment_status, status,
  subtotal, delivery_charge, total, created_at, updated_at
FROM orders;

DROP TABLE orders;
ALTER TABLE orders_new RENAME TO orders;

CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status);
CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders (customer_phone);

PRAGMA foreign_keys = ON;
