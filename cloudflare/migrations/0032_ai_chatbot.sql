-- Gemini AI Concierge Chatbot settings (prefilled admin knowledge fields) & per-thread handoff state

-- 1. Track AI replies and human-handoff flags on existing customer_messages table without touching existing rows
ALTER TABLE customer_messages ADD COLUMN is_ai INTEGER NOT NULL DEFAULT 0;
ALTER TABLE customer_messages ADD COLUMN needs_human INTEGER NOT NULL DEFAULT 0;

-- 2. Per-phone thread state (pause AI when escalated or when human admin takes over)
CREATE TABLE IF NOT EXISTS chat_thread_state (
  phone TEXT PRIMARY KEY,
  ai_paused INTEGER NOT NULL DEFAULT 0 CHECK (ai_paused IN (0, 1)),
  needs_human INTEGER NOT NULL DEFAULT 0 CHECK (needs_human IN (0, 1)),
  handoff_reason TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_chat_thread_state_handoff
  ON chat_thread_state (needs_human DESC, updated_at DESC);

-- 3. Admin-editable AI Chatbot configuration & prefilled knowledge base (never expose secrets publicly)
CREATE TABLE IF NOT EXISTS chatbot_settings (
  key TEXT PRIMARY KEY,
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
  gemini_api_key TEXT NOT NULL DEFAULT '',
  gemini_model TEXT NOT NULL DEFAULT 'gemini-2.5-flash',
  bot_name TEXT NOT NULL DEFAULT 'MANZOOR Concierge AI',
  welcome_message TEXT NOT NULL DEFAULT '',
  persona_prompt TEXT NOT NULL DEFAULT '',
  business_info TEXT NOT NULL DEFAULT '',
  delivery_and_policy TEXT NOT NULL DEFAULT '',
  payment_info TEXT NOT NULL DEFAULT '',
  faq_knowledge TEXT NOT NULL DEFAULT '',
  handoff_message TEXT NOT NULL DEFAULT '',
  escalation_rules TEXT NOT NULL DEFAULT '',
  quick_replies_json TEXT NOT NULL DEFAULT '["Handbags & Prices","Hijab Collection","Everyday Jewelry","Delivery & Payment","Track My Order"]',
  include_live_catalog INTEGER NOT NULL DEFAULT 1 CHECK (include_live_catalog IN (0, 1)),
  auto_pause_on_admin_reply INTEGER NOT NULL DEFAULT 1 CHECK (auto_pause_on_admin_reply IN (0, 1)),
  max_history_messages INTEGER NOT NULL DEFAULT 10 CHECK (max_history_messages >= 2 AND max_history_messages <= 30),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

INSERT OR IGNORE INTO chatbot_settings (
  key,
  enabled,
  gemini_api_key,
  gemini_model,
  bot_name,
  welcome_message,
  persona_prompt,
  business_info,
  delivery_and_policy,
  payment_info,
  faq_knowledge,
  handoff_message,
  escalation_rules,
  quick_replies_json,
  include_live_catalog,
  auto_pause_on_admin_reply,
  max_history_messages
) VALUES (
  'default',
  1,
  '',
  'gemini-2.5-flash',
  'MANZOOR Concierge AI',
  'Assalamu Alaikum! Welcome to MANZOOR Client Care. Ask me about our handbags, hijabs, everyday jewelry, pricing, delivery, or your order—in English or Bangla.',
  'You are the dedicated luxury Client Care Concierge for MANZOOR (manzoorbd.com), a Dhaka-based luxury women''s accessories house rooted in Gulshan.
- Tone: Warm, refined, respectful, concise, and helpful. Avoid robotic filler.
- Language: Match the customer''s language naturally—reply in English if they write in English, Bangla if they write in Bangla, or natural Banglish/Bangla if they write in Banglish.
- Categories: MANZOOR exclusively offers 3 signature collections: Handbags, Hijab, and Everyday Jewelry. Never invent products outside our catalog.
- Pricing Policy: Every MANZOOR piece is priced transparently for enduring value. NEVER offer discounts, promo codes, coupon codes, price slash-outs, or bargaining.
- Accuracy: Answer ONLY from the Admin Knowledge Base, Live Product Catalog, and customer''s order info provided below. Never guess or fabricate policies, delivery dates, or stock.',
  'Brand: MANZOOR (ManzoorBD)
Website: https://manzoorbd.com
Studio Location: Gulshan, Dhaka 1212, Bangladesh (Private viewings by appointment)
Official Email: hello@manzoorbd.com
WhatsApp & Phone: +8801534643289
Facebook: https://www.facebook.com/manzoorbdltd/
Client Care Hours: 10:00 AM – 10:00 PM (Bangladesh Time, Daily)',
  '- Bangladesh Delivery: Complimentary White-Glove Delivery nationwide (Inside Dhaka & Outside Dhaka — ৳0 delivery charge).
- Estimated Delivery Time: Inside Dhaka typically 1–2 business days; Outside Dhaka typically 2–4 business days.
- Worldwide Shipping: Available internationally. Clients can select International Delivery at checkout and our Gulshan studio coordinates secure international shipping and payment.
- Packaging: Every piece arrives in archival MANZOOR presentation packaging (dust bag / gift box). Complimentary gift wrapping and handwritten gift note are available at checkout.
- Lifetime Care: Every MANZOOR piece is backed by complimentary lifetime care for hardware, stitching, and leather conditioning.
- Exchange / Inspection: Clients are welcome to inspect their piece upon delivery. For exchange or care assistance, contact our studio within 7 days with unused packaging.',
  '- Cash on Delivery (COD): Available anywhere inside Bangladesh.
- bKash Send Money: Official bKash number is 01762049799. Customers send the order total via bKash Send Money and enter their sender number and Transaction ID (TrxID) at checkout.
- International Payments: International Card, Bank Wire (SWIFT), Wise, and Payoneer are accepted. Clients can request our bank details at checkout or via WhatsApp (+8801534643289).
- Order Tracking: Customers can track their order anytime at https://manzoorbd.com/track-order using their Order Number (e.g. MNZ-...) and mobile number.
- How to Order: Add items to Bag on manzoorbd.com and complete Checkout, or message our team if assistance is needed.',
  'Q: Are MANZOOR handbags genuine leather?
A: Yes, our signature handbags are crafted from structured full-grain Italian and Tuscan calfskin leather with brushed antique-gold hardware.

Q: What fabrics are used in MANZOOR Hijabs?
A: Our modest hijab collection includes handwoven Jamdani silk, fine cashmere-silk blends, and pure mulberry silk designed for breathable comfort and graceful drape.

Q: Is Everyday Jewelry safe for daily wear?
A: Yes, our everyday bracelets, payels, and hand rings are finished in hypoallergenic 18k gold vermeil / refined gold plating. Avoid direct perfume or harsh chemicals to preserve luster.

Q: Do you offer discounts or promo codes?
A: MANZOOR prices every numbered creation transparently year-round with complimentary white-glove delivery and lifetime care—we do not run discount sales or promo codes.

Q: Can I visit the Gulshan studio?
A: Private viewings in Gulshan, Dhaka are available by appointment. Let us know your preferred day and time and our studio team will confirm.',
  'Thank you for your patience! I have forwarded your message to our Gulshan studio specialist so you receive the exact answer. Please wait a little while—our team will reply right here shortly. For urgent assistance, you may also message us on WhatsApp at +8801534643289.',
  'Pause and hand off to a human specialist (asking the customer to wait politely) whenever ANY of these occur:
1. The customer asks something not covered in the provided Knowledge Base or Live Product Catalog (never guess).
2. The customer wants to book/confirm a private Gulshan studio viewing appointment or requests custom/bespoke/bulk/corporate/bridal orders.
3. The customer reports a complaint, damaged item, wrong item, return/exchange request, or refund inquiry.
4. The customer needs manual bKash TrxID payment verification, international bank wire details, or wants to modify/cancel an existing order.
5. The customer explicitly asks to speak with a human, admin, owner, or real representative.',
  '["Handbags & Prices","Hijab Collection","Everyday Jewelry","Delivery & Payment","Track My Order"]',
  1,
  1,
  10
);
