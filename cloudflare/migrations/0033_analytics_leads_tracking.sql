-- Lean Startup Data Analytics, Abandoned Checkout Lead Capture & Server-Side Tracking Settings

CREATE TABLE IF NOT EXISTS analytics_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (
    event_type IN ('page_view', 'view_content', 'dwell', 'add_to_cart', 'initiate_checkout', 'purchase', 'whatsapp_click')
  ),
  event_id TEXT NOT NULL DEFAULT '',
  product_id INTEGER,
  product_slug TEXT NOT NULL DEFAULT '',
  product_name TEXT NOT NULL DEFAULT '',
  path TEXT NOT NULL DEFAULT '/',
  dwell_seconds INTEGER NOT NULL DEFAULT 0 CHECK (dwell_seconds >= 0),
  value INTEGER NOT NULL DEFAULT 0 CHECK (value >= 0),
  utm_source TEXT NOT NULL DEFAULT 'direct',
  utm_medium TEXT NOT NULL DEFAULT 'direct',
  utm_campaign TEXT NOT NULL DEFAULT '',
  device_type TEXT NOT NULL DEFAULT 'desktop' CHECK (device_type IN ('mobile', 'desktop')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_analytics_events_created_at ON analytics_events (created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_events_product_id ON analytics_events (product_id, event_type, created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_events_type_created ON analytics_events (event_type, created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_events_session ON analytics_events (session_id, created_at);

CREATE TABLE IF NOT EXISTS abandoned_leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL DEFAULT '',
  customer_name TEXT NOT NULL DEFAULT '',
  customer_phone TEXT NOT NULL DEFAULT '',
  customer_email TEXT NOT NULL DEFAULT '',
  shipping_address TEXT NOT NULL DEFAULT '',
  cart_items_json TEXT NOT NULL DEFAULT '[]',
  cart_value INTEGER NOT NULL DEFAULT 0 CHECK (cart_value >= 0),
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Contacted', 'Converted')),
  order_number TEXT NOT NULL DEFAULT '',
  utm_source TEXT NOT NULL DEFAULT 'direct',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_abandoned_leads_created_at ON abandoned_leads (created_at);
CREATE INDEX IF NOT EXISTS idx_abandoned_leads_status ON abandoned_leads (status, updated_at);
CREATE INDEX IF NOT EXISTS idx_abandoned_leads_phone ON abandoned_leads (customer_phone);
CREATE INDEX IF NOT EXISTS idx_abandoned_leads_session ON abandoned_leads (session_id);

CREATE TABLE IF NOT EXISTS tracking_settings (
  key TEXT PRIMARY KEY,
  meta_enabled INTEGER NOT NULL DEFAULT 0 CHECK (meta_enabled IN (0, 1)),
  meta_pixel_id TEXT NOT NULL DEFAULT '',
  meta_capi_token TEXT NOT NULL DEFAULT '',
  ga4_enabled INTEGER NOT NULL DEFAULT 0 CHECK (ga4_enabled IN (0, 1)),
  ga4_measurement_id TEXT NOT NULL DEFAULT '',
  ga4_api_secret TEXT NOT NULL DEFAULT '',
  gtm_enabled INTEGER NOT NULL DEFAULT 0 CHECK (gtm_enabled IN (0, 1)),
  gtm_container_id TEXT NOT NULL DEFAULT '',
  clarity_enabled INTEGER NOT NULL DEFAULT 0 CHECK (clarity_enabled IN (0, 1)),
  clarity_project_id TEXT NOT NULL DEFAULT '',
  custom_head_script TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

INSERT OR IGNORE INTO tracking_settings (key) VALUES ('default');
