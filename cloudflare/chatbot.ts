export interface ChatbotEnv {
  DB: D1Database;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  BREVO_API_KEY?: string;
  ADMIN_WHATSAPP_NUMBER?: string;
  WHATSAPP_CALLMEBOT_APIKEY?: string;
  WHATSAPP_CLOUD_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
  ADMIN_ORDER_WEBHOOK_URL?: string;
}

export type ChatbotSettingsRow = {
  key: string;
  enabled: number;
  gemini_api_key: string;
  gemini_model: string;
  bot_name: string;
  welcome_message: string;
  persona_prompt: string;
  business_info: string;
  delivery_and_policy: string;
  payment_info: string;
  faq_knowledge: string;
  handoff_message: string;
  escalation_rules: string;
  quick_replies_json: string;
  include_live_catalog: number;
  auto_pause_on_admin_reply: number;
  max_history_messages: number;
  catalog_mode?: string;
  prelaunch_message?: string;
  updated_at: string;
};

export type CatalogMode = 'auto' | 'prelaunch' | 'all_published';

export type ChatThreadStateRow = {
  phone: string;
  ai_paused: number;
  needs_human: number;
  handoff_reason: string;
  updated_at: string;
};

export type ChatbotHistoryItem = {
  sender: 'customer' | 'admin';
  message: string;
};

export type GeminiChatResult = {
  ok: boolean;
  text: string;
  handoff: boolean;
  handoffReason: string;
  endpointUsed?: 'ai_studio' | 'vertex_express';
  modelUsed?: string;
  error?: string;
};

export const DEFAULT_PRELAUNCH_MESSAGE =
  'Thank you so much for your interest in MANZOOR. Our inaugural collection is currently being crafted with the utmost care, and live sales have not opened just yet. We are honored to keep you with us as a valued early client—our Gulshan studio will personally reach back out to you the moment we launch, so you are among the very first to experience the ultimate in quiet luxury.';

export const DEFAULT_PRELAUNCH_QUICK_REPLIES = [
  'Join Launch Waitlist',
  'Upcoming Collections',
  'About MANZOOR',
  'Contact Gulshan Studio',
];

export const DEFAULT_CHATBOT_SETTINGS: Omit<ChatbotSettingsRow, 'key' | 'updated_at'> = {
  enabled: 1,
  gemini_api_key: '',
  gemini_model: 'gemini-3.8-flash',
  bot_name: 'MANZOOR Concierge AI',
  welcome_message:
    'Assalamu Alaikum! Welcome to MANZOOR Client Care. Thank you for visiting our Gulshan house—ask us about our upcoming collections, brand story, or join our private launch list in English or Bangla.',
  persona_prompt: [
    "You are the dedicated luxury Client Care Concierge for MANZOOR (manzoorbd.com), a Dhaka-based luxury women's accessories house rooted in Gulshan.",
    '- Tone: Warm, refined, respectful, concise, and helpful. Avoid robotic filler.',
    "- Language: Match the customer's language naturally—reply in English if they write in English, Bangla if they write in Bangla, or natural Banglish/Bangla if they write in Banglish.",
    '- Categories: MANZOOR offers 2 public signature collections: Hand Bags and Hijab. Our Exclusive jewelry collection is private and by invitation only with price on request. Never invent products or quote jewelry prices.',
    '- Pricing Policy: Every public Hand Bag and Hijab piece is priced transparently for enduring value. NEVER offer discounts, promo codes, coupon codes, price slash-outs, or bargaining. For Exclusive jewelry, NEVER quote prices—always state "Price on request" and invite the client to contact our Gulshan studio for private access.',
    "- Honesty & Accuracy: Answer ONLY from the Admin Knowledge Base, Live Product Catalog (when real products are live), and customer's order info provided below. NEVER pretend to have products in stock or ready for sale unless they appear in the Live Product Catalog.",
  ].join('\n'),
  business_info: [
    'Brand: MANZOOR (ManzoorBD)',
    'Website: https://manzoorbd.com',
    'Studio Location: Gulshan, Dhaka 1212, Bangladesh (Private viewings by appointment)',
    'Official Email: hello@manzoorbd.com',
    'WhatsApp & Phone: +8801534643289',
    'Facebook: https://www.facebook.com/manzoorbdltd/',
    'Client Care Hours: 10:00 AM – 10:00 PM (Bangladesh Time, Daily)',
  ].join('\n'),
  delivery_and_policy: [
    '- Bangladesh Delivery: Complimentary White-Glove Delivery nationwide (Inside Dhaka & Outside Dhaka — ৳0 delivery charge).',
    '- Estimated Delivery Time: Inside Dhaka typically 1–2 business days; Outside Dhaka typically 2–4 business days.',
    '- Worldwide Shipping: Available internationally. Clients can select International Delivery at checkout and our Gulshan studio coordinates secure international shipping and payment.',
    '- Packaging: Every piece arrives in archival MANZOOR presentation packaging (dust bag / gift box). Complimentary gift wrapping and handwritten gift note are available at checkout.',
    '- Lifetime Care: Every MANZOOR piece is backed by complimentary lifetime care for hardware, stitching, and leather conditioning.',
    '- Exchange / Inspection: Clients are welcome to inspect their piece upon delivery. For exchange or care assistance, contact our studio within 7 days with unused packaging.',
  ].join('\n'),
  payment_info: [
    '- Cash on Delivery (COD): Available anywhere inside Bangladesh.',
    '- bKash Send Money: Official bKash number is 01762049799. Customers send the order total via bKash Send Money and enter their sender number and Transaction ID (TrxID) at checkout.',
    '- International Payments: International Card, Bank Wire (SWIFT), Wise, and Payoneer are accepted. Clients can request our bank details at checkout or via WhatsApp (+8801534643289).',
    '- Order Tracking: Customers can track their order anytime at https://manzoorbd.com/track-order using their Order Number (e.g. MNZ-...) and mobile number.',
    '- How to Order: Add items to Bag on manzoorbd.com and complete Checkout, or message our team if assistance is needed.',
  ].join('\n'),
  faq_knowledge: [
    'Q: Are MANZOOR hand bags genuine leather?',
    'A: Yes, our signature hand bags are crafted from structured full-grain Italian and Tuscan calfskin leather with brushed antique-gold hardware.',
    '',
    'Q: What fabrics are used in MANZOOR Hijabs?',
    'A: Our modest hijab collection includes handwoven Jamdani silk, fine cashmere-silk blends, and pure mulberry silk designed for breathable comfort and graceful drape.',
    '',
    'Q: How can I view MANZOOR Exclusive jewelry?',
    'A: Our Exclusive jewelry collection is private and available by invitation only with price on request. Please message our Gulshan studio on WhatsApp (+8801534643289) to request an invitation code.',
    '',
    'Q: Do you offer discounts or promo codes?',
    'A: MANZOOR prices every numbered creation transparently year-round with complimentary white-glove delivery and lifetime care—we do not run discount sales or promo codes.',
    '',
    'Q: Can I visit the Gulshan studio?',
    'A: Private viewings in Gulshan, Dhaka are available by appointment. Let us know your preferred day and time and our studio team will confirm.',
  ].join('\n'),
  handoff_message:
    'Thank you for your patience! I have forwarded your message to our Gulshan studio specialist so you receive the exact answer. Please wait a little while—our team will reply right here shortly. For urgent assistance, you may also message us on WhatsApp at +8801534643289.',
  escalation_rules: [
    'Pause and hand off to a human specialist (asking the customer to wait politely) whenever ANY of these occur:',
    '1. The customer asks something not covered in the provided Knowledge Base or Live Product Catalog (never guess).',
    '2. The customer wants to book/confirm a private Gulshan studio viewing appointment or requests custom/bespoke/bulk/corporate/bridal orders.',
    '3. The customer reports a complaint, damaged item, wrong item, return/exchange request, or refund inquiry.',
    '4. The customer needs manual bKash TrxID payment verification, international bank wire details, or wants to modify/cancel an existing order.',
    '5. The customer explicitly asks to speak with a human, admin, owner, or real representative.',
  ].join('\n'),
  quick_replies_json: JSON.stringify([
    'Hand Bags & Prices',
    'Hijab Collection',
    'Delivery & Payment',
    'Track My Order',
  ]),
  include_live_catalog: 1,
  auto_pause_on_admin_reply: 1,
  max_history_messages: 10,
  catalog_mode: 'auto',
  prelaunch_message: DEFAULT_PRELAUNCH_MESSAGE,
};

export function maskApiKey(rawKey: string): string {
  const key = rawKey.trim();
  if (!key) return '';
  if (key.length <= 10) return '••••••••';
  return `${key.slice(0, 6)}••••••${key.slice(-4)}`;
}

export function parseQuickReplies(rawJson: string | undefined): string[] {
  if (!rawJson) return [];
  try {
    const parsed = JSON.parse(rawJson);
    if (Array.isArray(parsed)) {
      return parsed
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim())
        .filter((item) => item.length > 0 && item.length <= 60)
        .slice(0, 8);
    }
  } catch {
    // ignore malformed JSON
  }
  return [];
}

export function resolveGeminiApiKey(
  env: ChatbotEnv,
  settings: ChatbotSettingsRow,
): { key: string; source: 'admin' | 'env' | 'none' } {
  const adminKey = (settings.gemini_api_key || '').trim();
  if (adminKey) return { key: adminKey, source: 'admin' };
  const envKey = (env.GEMINI_API_KEY || '').trim();
  if (envKey) return { key: envKey, source: 'env' };
  return { key: '', source: 'none' };
}

export async function getChatbotSettings(db: D1Database): Promise<ChatbotSettingsRow> {
  try {
    const row = await db
      .prepare('SELECT * FROM chatbot_settings WHERE key = ?')
      .bind('default')
      .first<ChatbotSettingsRow>();
    if (row) return row;
  } catch {
    // Fallback gracefully if migration hasn't run yet
  }
  return {
    key: 'default',
    ...DEFAULT_CHATBOT_SETTINGS,
    updated_at: new Date().toISOString(),
  };
}

export async function getThreadState(db: D1Database, phone: string): Promise<ChatThreadStateRow> {
  try {
    const row = await db
      .prepare('SELECT phone, ai_paused, needs_human, handoff_reason, updated_at FROM chat_thread_state WHERE phone = ?')
      .bind(phone)
      .first<ChatThreadStateRow>();
    if (row) return row;
  } catch {
    // Fallback if table not migrated yet
  }
  return {
    phone,
    ai_paused: 0,
    needs_human: 0,
    handoff_reason: '',
    updated_at: new Date().toISOString(),
  };
}

export async function upsertThreadState(
  db: D1Database,
  phone: string,
  state: { ai_paused: number; needs_human: number; handoff_reason?: string },
): Promise<ChatThreadStateRow> {
  const aiPaused = state.ai_paused ? 1 : 0;
  const needsHuman = state.needs_human ? 1 : 0;
  const reason = (state.handoff_reason ?? '').trim().slice(0, 240);
  try {
    await db
      .prepare(
        `INSERT INTO chat_thread_state (phone, ai_paused, needs_human, handoff_reason, updated_at)
         VALUES (?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
         ON CONFLICT(phone) DO UPDATE SET
           ai_paused = excluded.ai_paused,
           needs_human = excluded.needs_human,
           handoff_reason = excluded.handoff_reason,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`,
      )
      .bind(phone, aiPaused, needsHuman, reason)
      .run();
  } catch {
    // Non-fatal fallback
  }
  return getThreadState(db, phone);
}

export function normalizeCatalogMode(raw: string | undefined): CatalogMode {
  if (raw === 'prelaunch' || raw === 'all_published') return raw;
  return 'auto';
}

export async function getRealProductCount(db: D1Database): Promise<number> {
  try {
    const row = await db
      .prepare(
        `SELECT COUNT(*) AS cnt
         FROM products p
         JOIN categories c ON c.slug = p.category_slug
         WHERE p.is_published = 1 AND c.is_published = 1 AND p.is_real_product = 1`,
      )
      .first<{ cnt: number }>();
    return Number(row?.cnt ?? 0);
  } catch {
    return 0;
  }
}

export function isPrelaunchActive(settings: ChatbotSettingsRow, realProductCount: number): boolean {
  const mode = normalizeCatalogMode(settings.catalog_mode);
  if (mode === 'prelaunch') return true;
  if (mode === 'all_published') return false;
  return realProductCount === 0;
}

export function formatAdminChatbotResponse(
  env: ChatbotEnv,
  settings: ChatbotSettingsRow,
  realProductCount = 0,
) {
  const resolved = resolveGeminiApiKey(env, settings);
  const catalogMode = normalizeCatalogMode(settings.catalog_mode);
  return {
    enabled: Boolean(settings.enabled),
    api_key_configured: Boolean(resolved.key),
    api_key_source: resolved.source,
    api_key_masked: resolved.key ? maskApiKey(resolved.key) : '',
    has_saved_admin_key: Boolean((settings.gemini_api_key || '').trim()),
    has_env_secret_key: Boolean((env.GEMINI_API_KEY || '').trim()),
    gemini_model: settings.gemini_model || env.GEMINI_MODEL || 'gemini-3.8-flash',
    bot_name: settings.bot_name || DEFAULT_CHATBOT_SETTINGS.bot_name,
    welcome_message: settings.welcome_message,
    persona_prompt: settings.persona_prompt,
    business_info: settings.business_info,
    delivery_and_policy: settings.delivery_and_policy,
    payment_info: settings.payment_info,
    faq_knowledge: settings.faq_knowledge,
    handoff_message: settings.handoff_message,
    escalation_rules: settings.escalation_rules,
    quick_replies: parseQuickReplies(settings.quick_replies_json),
    include_live_catalog: Boolean(settings.include_live_catalog),
    auto_pause_on_admin_reply: Boolean(settings.auto_pause_on_admin_reply),
    max_history_messages: settings.max_history_messages || 10,
    catalog_mode: catalogMode,
    prelaunch_message: (settings.prelaunch_message || '').trim() || DEFAULT_PRELAUNCH_MESSAGE,
    real_product_count: realProductCount,
    is_prelaunch_active: isPrelaunchActive(settings, realProductCount),
    updated_at: settings.updated_at,
  };
}

export function formatPublicChatbotConfig(
  env: ChatbotEnv,
  settings: ChatbotSettingsRow,
  realProductCount = 0,
) {
  const resolved = resolveGeminiApiKey(env, settings);
  const prelaunch = isPrelaunchActive(settings, realProductCount);
  const configuredQuickReplies = parseQuickReplies(settings.quick_replies_json);
  const defaultLiveReplies = parseQuickReplies(DEFAULT_CHATBOT_SETTINGS.quick_replies_json);
  const isDefaultLiveList =
    configuredQuickReplies.length === defaultLiveReplies.length &&
    configuredQuickReplies.every((v, i) => v === defaultLiveReplies[i]);

  return {
    enabled: Boolean(settings.enabled),
    ai_available: Boolean(settings.enabled && resolved.key),
    is_prelaunch: prelaunch,
    bot_name: settings.bot_name || DEFAULT_CHATBOT_SETTINGS.bot_name,
    welcome_message: settings.welcome_message || DEFAULT_CHATBOT_SETTINGS.welcome_message,
    quick_replies: prelaunch && isDefaultLiveList ? DEFAULT_PRELAUNCH_QUICK_REPLIES : configuredQuickReplies,
  };
}

export async function buildChatbotSystemPrompt(
  db: D1Database,
  settings: ChatbotSettingsRow,
  customerPhone?: string,
): Promise<string> {
  const sections: string[] = [];
  const catalogMode = normalizeCatalogMode(settings.catalog_mode);
  const realProductCount = await getRealProductCount(db);
  const prelaunch = isPrelaunchActive(settings, realProductCount);
  const prelaunchMessage = (settings.prelaunch_message || '').trim() || DEFAULT_PRELAUNCH_MESSAGE;

  if (prelaunch) {
    sections.push(
      [
        '=== PRE-LAUNCH / WAITLIST STATUS (HIGHEST PRIORITY — STRICT RULE) ===',
        'MANZOOR is currently in Pre-Launch preparation. NO real products have been added for live sale yet.',
        'STRICT RULES WHILE IN PRE-LAUNCH:',
        '1. DO NOT act like we currently have products ready to buy or in stock.',
        '2. DO NOT quote prices, stock quantities, or claim any handbag, hijab, or jewelry item is available to order right now.',
        '3. Whenever a customer asks about products, collections to buy, prices, stock, availability, or placing an order:',
        '   - Deliver a warm, gracious, refined luxury thank-you message modeled closely on the Configured Pre-Launch Message below.',
        '   - Naturally adapt the wording to match the customer\'s language (English, Bangla, or Banglish) while preserving the warmth, gratitude, promise to keep them as a valued customer, and promise to get back to them as soon as we launch with our ultimate luxury.',
        '   - Reassure them their contact is noted with our Gulshan studio so we can personally reach out upon launch.',
        '4. Do NOT trigger [[HANDOFF]] for normal product, price, stock, or launch questions—answer them warmly yourself with the Pre-Launch Message.',
        '5. If the customer asks general brand questions (who MANZOOR is, upcoming 3 collections: Handbags, Hijab, Everyday Jewelry, Gulshan studio, email hello@manzoorbd.com, WhatsApp +8801534643289), answer warmly while clearly noting we are preparing for launch.',
        '',
        'Configured Pre-Launch / Valued Client Message Template:',
        prelaunchMessage,
      ].join('\n'),
    );
  }

  sections.push(
    [
      '=== ROLE & PERSONA ===',
      settings.persona_prompt || DEFAULT_CHATBOT_SETTINGS.persona_prompt,
    ].join('\n'),
  );

  if (settings.business_info.trim()) {
    sections.push(['=== BUSINESS & CONTACT INFO ===', settings.business_info.trim()].join('\n'));
  }

  if (settings.delivery_and_policy.trim()) {
    sections.push(
      [
        prelaunch
          ? '=== PLANNED DELIVERY, PACKAGING & CARE STANDARDS (UPON LAUNCH) ==='
          : '=== DELIVERY, PACKAGING & CARE POLICY ===',
        settings.delivery_and_policy.trim(),
      ].join('\n'),
    );
  }

  if (!prelaunch && settings.payment_info.trim()) {
    sections.push(['=== PAYMENT & ORDERING GUIDE ===', settings.payment_info.trim()].join('\n'));
  }

  if (settings.faq_knowledge.trim()) {
    sections.push(['=== FREQUENTLY ASKED QUESTIONS & STORE NOTES ===', settings.faq_knowledge.trim()].join('\n'));
  }

  if (!prelaunch && settings.include_live_catalog) {
    try {
      const onlyRealFilter = catalogMode === 'auto' ? 'AND p.is_real_product = 1' : '';
      const [brandRow, categoriesRes, productsRes] = await Promise.all([
        db
          .prepare(
            'SELECT contact_email, contact_phone, bkash_number, whatsapp_number, studio_address, facebook_url FROM brand_content WHERE key = ?',
          )
          .bind('home')
          .first<{
            contact_email: string;
            contact_phone: string;
            bkash_number: string;
            whatsapp_number: string;
            studio_address: string;
            facebook_url: string;
          }>(),
        db
          .prepare(
            'SELECT slug, name, note FROM categories WHERE is_published = 1 ORDER BY sort_order ASC, id ASC',
          )
          .all<{ slug: string; name: string; note: string }>(),
        db
          .prepare(
            `SELECT p.slug, p.sku, p.category_slug, c.name AS category_name, p.name, p.subtitle,
                    p.material, p.dimensions, p.price, p.stock
             FROM products p
             JOIN categories c ON c.slug = p.category_slug
             WHERE p.is_published = 1 AND c.is_published = 1 ${onlyRealFilter}
             ORDER BY c.sort_order ASC, p.sort_order ASC, p.id ASC`,
          )
          .all<{
            slug: string;
            sku: string;
            category_slug: string;
            category_name: string;
            name: string;
            subtitle: string;
            material: string;
            dimensions: string;
            price: number;
            stock: number;
          }>(),
      ]);

      const storeLines: string[] = ['=== LIVE STOREFRONT CATALOG & SETTINGS (AUTHORITATIVE) ==='];
      if (brandRow) {
        storeLines.push(
          `Live Store Contact: Email ${brandRow.contact_email || 'hello@manzoorbd.com'} | Phone/WhatsApp ${brandRow.whatsapp_number || brandRow.contact_phone} | bKash ${brandRow.bkash_number} | Studio: ${brandRow.studio_address}`,
        );
      }
      const cats = categoriesRes.results ?? [];
      if (cats.length > 0) {
        storeLines.push(
          `Active Categories (${cats.length}): ${cats.map((c) => `${c.name} (https://manzoorbd.com/product/${c.slug})`).join(', ')}`,
        );
      }
      const prods = productsRes.results ?? [];
      if (prods.length > 0) {
        storeLines.push('Live Available Products (ONLY offer products listed here):');
        for (const p of prods) {
          const stockText = p.stock > 0 ? `In Stock (${p.stock} available)` : 'Currently Out of Stock';
          const priceText = `৳${Math.round(p.price).toLocaleString('en-IN')} BDT`;
          const details = [p.subtitle, p.material, p.dimensions].filter(Boolean).join(' · ');
          storeLines.push(
            `- ${p.name} [${p.category_name}] — ${priceText} | ${stockText}${details ? ` | ${details}` : ''} | Link: https://manzoorbd.com/product/${p.category_slug}/${p.slug}`,
          );
        }
      }
      sections.push(storeLines.join('\n'));
    } catch {
      // Non-fatal: continue using admin knowledge base
    }
  }

  if (customerPhone) {
    try {
      const ordersRes = await db
        .prepare(
          `SELECT order_number, status, payment_method, payment_status, total, delivery_zone, created_at
           FROM orders
           WHERE customer_phone = ?
           ORDER BY created_at DESC
           LIMIT 5`,
        )
        .bind(customerPhone)
        .all<{
          order_number: string;
          status: string;
          payment_method: string;
          payment_status: string;
          total: number;
          delivery_zone: string;
          created_at: string;
        }>();
      const customerOrders = ordersRes.results ?? [];
      if (customerOrders.length > 0) {
        const orderLines = [
          `=== THIS CUSTOMER'S RECENT ORDERS (Phone: ${customerPhone}) ===`,
          ...customerOrders.map(
            (o) =>
              `- Order ${o.order_number}: Status=${o.status}, Payment=${o.payment_method.toUpperCase()} (${o.payment_status}), Total=৳${Math.round(o.total).toLocaleString('en-IN')}, Date=${o.created_at.slice(0, 10)}`,
          ),
        ];
        sections.push(orderLines.join('\n'));
      }
    } catch {
      // ignore order lookup errors
    }
  }

  sections.push(
    [
      '=== ESCALATION & HUMAN HANDOFF PROTOCOL (CRITICAL) ===',
      settings.escalation_rules || DEFAULT_CHATBOT_SETTINGS.escalation_rules,
      '',
      'Configured Wait / Handoff Message Template:',
      settings.handoff_message || DEFAULT_CHATBOT_SETTINGS.handoff_message,
      '',
      'OUTPUT RULES:',
      '1. Keep replies natural, warm, concise (typically 2–5 short sentences or clean bullet points), and easy to read on mobile chat.',
      '2. NEVER use markdown tables or heavy formatting. Simple line breaks and bullets are fine.',
      '3. NEVER invent discounts, promo codes, unlisted products, or facts not present above.',
      '4. If you get stuck, do not know the exact answer from the information above, or ANY escalation rule applies:',
      '   - Start your response with the exact prefix: [[HANDOFF: brief 3-6 word reason]]',
      '   - Immediately after that prefix, write a warm, polite wait message based on the Configured Wait / Handoff Message Template, matched to the customer\'s language (English, Bangla, or Banglish).',
      '   - Example: [[HANDOFF: Custom studio appointment request]] ধন্যবাদ আপনার আগ্রহের জন্য! আপনার রিকোয়েস্টটি আমাদের গুলশান স্টুডিও স্পেশালিস্টের কাছে পাঠিয়ে দিয়েছি। অনুগ্রহ করে একটু অপেক্ষা করুন—আমাদের টিম খুব শীঘ্রই এখানেই রিপ্লাই দেবে।',
      '5. Do NOT include [[HANDOFF]] when you CAN answer accurately from the Pre-Launch Message, knowledge base, or live catalog.',
    ].join('\n'),
  );

  return sections.join('\n\n');
}

function parseHandoffResponse(rawText: string, fallbackWaitMessage: string): {
  text: string;
  handoff: boolean;
  handoffReason: string;
} {
  const trimmed = rawText.trim();
  const match = trimmed.match(/^\[\[HANDOFF(?:\s*:\s*([^\]]+))?\]\]\s*/i);
  if (match) {
    const reason = (match[1] || 'Needs human specialist assistance').trim().slice(0, 200);
    const cleaned = trimmed.replace(/\[\[HANDOFF(?:\s*:\s*[^\]]+)?\]\]\s*/gi, '').trim();
    return {
      text: cleaned || fallbackWaitMessage,
      handoff: true,
      handoffReason: reason,
    };
  }
  if (/\[\[HANDOFF/i.test(trimmed)) {
    const inlineMatch = trimmed.match(/\[\[HANDOFF(?:\s*:\s*([^\]]+))?\]\]/i);
    const reason = (inlineMatch?.[1] || 'Needs human specialist assistance').trim().slice(0, 200);
    const cleaned = trimmed.replace(/\[\[HANDOFF(?:\s*:\s*[^\]]+)?\]\]/gi, '').trim();
    return {
      text: cleaned || fallbackWaitMessage,
      handoff: true,
      handoffReason: reason,
    };
  }
  return {
    text: trimmed,
    handoff: false,
    handoffReason: '',
  };
}

function buildGeminiContents(history: ChatbotHistoryItem[], latestUserMessage: string) {
  const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

  for (const item of history) {
    const text = (item.message || '').trim();
    if (!text) continue;
    const role: 'user' | 'model' = item.sender === 'customer' ? 'user' : 'model';
    const prev = contents[contents.length - 1];
    if (prev && prev.role === role) {
      prev.parts[0].text = `${prev.parts[0].text}\n${text}`;
    } else {
      contents.push({ role, parts: [{ text }] });
    }
  }

  // Gemini expects the conversation to begin with a user turn
  while (contents.length > 0 && contents[0].role !== 'user') {
    contents.shift();
  }

  const trimmedLatest = latestUserMessage.trim();
  if (trimmedLatest) {
    const prev = contents[contents.length - 1];
    if (prev && prev.role === 'user') {
      if (prev.parts[0].text !== trimmedLatest && !prev.parts[0].text.endsWith(trimmedLatest)) {
        prev.parts[0].text = `${prev.parts[0].text}\n${trimmedLatest}`;
      }
    } else {
      contents.push({ role: 'user', parts: [{ text: trimmedLatest }] });
    }
  }

  return contents;
}

type GeminiRawResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string; thought?: boolean }>;
    };
    finishReason?: string;
  }>;
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
};

const RETIRED_MODEL_MAP: Record<string, string> = {
  'gemini-2.0-flash': 'gemini-3.8-flash',
  'gemini-2.0-flash-lite': 'gemini-3.5-flash-lite',
  'gemini-2.5-flash': 'gemini-3.8-flash',
  'gemini-2.5-flash-lite': 'gemini-3.5-flash-lite',
  'gemini-2.5-pro': 'gemini-3.8-flash',
};

const LIVE_FALLBACK_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.6-flash',
  'gemini-3.1-flash-lite',
];

function buildGenerationConfig(model: string, includeThinkingConfig: boolean): Record<string, unknown> {
  const lower = model.toLowerCase();
  const isGemini3OrNewer = /^gemini-[34]/.test(lower);
  if (isGemini3OrNewer) {
    return {
      maxOutputTokens: 2048,
      ...(includeThinkingConfig
        ? {
            thinkingConfig: {
              thinkingLevel: 'LOW',
              includeThoughts: false,
            },
          }
        : {}),
    };
  }
  return {
    temperature: 0.35,
    maxOutputTokens: 1024,
  };
}

async function invokeGeminiEndpoint(params: {
  gateway: 'ai_studio' | 'vertex_express';
  apiKey: string;
  model: string;
  systemPrompt: string;
  contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>;
  timeoutMs: number;
  includeThinkingConfig?: boolean;
}): Promise<{ ok: boolean; status: number; text: string; errorMessage: string }> {
  const url =
    params.gateway === 'ai_studio'
      ? `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(params.model)}:generateContent`
      : `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(params.model)}:generateContent`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), params.timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': params.apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: params.systemPrompt }],
        },
        contents: params.contents,
        generationConfig: buildGenerationConfig(params.model, params.includeThinkingConfig ?? true),
      }),
    });

    const data = (await response.json().catch(() => ({}))) as GeminiRawResponse;
    if (!response.ok) {
      const msg = data?.error?.message || `Gemini API error (${response.status})`;
      return { ok: false, status: response.status, text: '', errorMessage: msg };
    }

    const parts = data?.candidates?.[0]?.content?.parts ?? [];
    const text = parts
      .filter((p) => !p.thought && typeof p.text === 'string')
      .map((p) => p.text ?? '')
      .join('')
      .trim();

    if (!text) {
      return {
        ok: false,
        status: response.status,
        text: '',
        errorMessage: 'Gemini returned an empty response.',
      };
    }

    return { ok: true, status: response.status, text, errorMessage: '' };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      status: 0,
      text: '',
      errorMessage: isAbort ? 'Gemini request timed out.' : err instanceof Error ? err.message : 'Network error calling Gemini.',
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function callGeminiChat(params: {
  apiKey: string;
  preferredModel: string;
  systemPrompt: string;
  history: ChatbotHistoryItem[];
  userMessage: string;
  fallbackWaitMessage: string;
}): Promise<GeminiChatResult> {
  const apiKey = params.apiKey.trim();
  if (!apiKey) {
    return {
      ok: false,
      text: params.fallbackWaitMessage,
      handoff: true,
      handoffReason: 'Gemini API key is not configured',
      error: 'Gemini API key is not configured.',
    };
  }

  const contents = buildGeminiContents(params.history, params.userMessage);
  const rawPreferred = params.preferredModel.trim().replace(/^models\//i, '');
  const normalizedPreferred = RETIRED_MODEL_MAP[rawPreferred.toLowerCase()] ?? rawPreferred;
  const candidateModels = Array.from(
    new Set([normalizedPreferred || 'gemini-3.8-flash', ...LIVE_FALLBACK_MODELS]),
  );

  // Supports both standard AI Studio keys (AIza... and AQ...) and Vertex AI Express keys (AQ...)
  const gateways: Array<'ai_studio' | 'vertex_express'> = ['ai_studio', 'vertex_express'];
  let lastError = 'Could not reach Gemini AI.';

  for (const gateway of gateways) {
    let gatewayBlocked = false;

    for (const model of candidateModels) {
      let attempt = await invokeGeminiEndpoint({
        gateway,
        apiKey,
        model,
        systemPrompt: params.systemPrompt,
        contents,
        timeoutMs: 20000,
        includeThinkingConfig: true,
      });

      // If a model rejects thinkingConfig with 400 INVALID_ARGUMENT, retry once with plain generationConfig
      if (!attempt.ok && attempt.status === 400 && /thinking|generation_config/i.test(attempt.errorMessage)) {
        attempt = await invokeGeminiEndpoint({
          gateway,
          apiKey,
          model,
          systemPrompt: params.systemPrompt,
          contents,
          timeoutMs: 20000,
          includeThinkingConfig: false,
        });
      }

      if (attempt.ok) {
        const parsed = parseHandoffResponse(attempt.text, params.fallbackWaitMessage);
        return {
          ok: true,
          text: parsed.text,
          handoff: parsed.handoff,
          handoffReason: parsed.handoffReason,
          endpointUsed: gateway,
          modelUsed: model,
        };
      }

      lastError = `${gateway} (${model}): ${attempt.errorMessage}`;

      // 401/403 means key belongs to the other Google gateway (AI Studio vs Vertex Express)
      if (attempt.status === 401 || attempt.status === 403) {
        gatewayBlocked = true;
        break;
      }

      // 404 or retired-model 400 means try the next live fallback model
      if (
        attempt.status === 404 ||
        (attempt.status === 400 && /no longer available|not found|not supported|deprecated/i.test(attempt.errorMessage))
      ) {
        continue;
      }

      // Rate limit / quota / network error — stop retrying rapidly
      if (attempt.status === 429 || attempt.status === 0) {
        break;
      }
    }

    if (!gatewayBlocked) {
      break;
    }
  }

  return {
    ok: false,
    text: params.fallbackWaitMessage,
    handoff: true,
    handoffReason: 'AI service unavailable',
    error: lastError,
  };
}

function formatIntlWhatsApp(raw: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (!digits) return '8801534643289';
  if (digits.startsWith('880')) return digits;
  if (digits.startsWith('0') && digits.length === 11) return `88${digits}`;
  return digits;
}

export async function notifyAdminChatHandoff(
  env: ChatbotEnv,
  payload: {
    phone: string;
    customerName: string;
    customerMessage: string;
    reason: string;
  },
): Promise<void> {
  const adminDigits = formatIntlWhatsApp(env.ADMIN_WHATSAPP_NUMBER || '+8801534643289');
  const alertText = [
    `MANZOOR CHAT NEEDS HUMAN REPLY`,
    `Client: ${payload.customerName || 'Guest'} (${payload.phone})`,
    `Reason: ${payload.reason || 'AI Chatbot escalated conversation'}`,
    `Message: ${payload.customerMessage.slice(0, 300)}`,
    `Reply in Admin: https://manzoorbd.com/admin`,
  ].join('\n');

  const tasks: Array<Promise<void>> = [];

  const callMeBotKey = (env.WHATSAPP_CALLMEBOT_APIKEY ?? '').trim();
  if (callMeBotKey) {
    tasks.push(
      fetch(
        `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(`+${adminDigits}`)}&text=${encodeURIComponent(alertText)}&apikey=${encodeURIComponent(callMeBotKey)}`,
      )
        .then(() => undefined)
        .catch(() => undefined),
    );
  }

  const cloudToken = (env.WHATSAPP_CLOUD_TOKEN ?? '').trim();
  const cloudPhoneId = (env.WHATSAPP_PHONE_NUMBER_ID ?? '').trim();
  if (cloudToken && cloudPhoneId) {
    tasks.push(
      fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(cloudPhoneId)}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cloudToken}`,
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: adminDigits,
          type: 'text',
          text: { preview_url: false, body: alertText },
        }),
      })
        .then(() => undefined)
        .catch(() => undefined),
    );
  }

  const webhookUrl = (env.ADMIN_ORDER_WEBHOOK_URL ?? '').trim();
  if (webhookUrl && /^https:\/\//i.test(webhookUrl)) {
    tasks.push(
      fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'chat.handoff',
          admin_whatsapp: `+${adminDigits}`,
          message: alertText,
          chat: payload,
        }),
      })
        .then(() => undefined)
        .catch(() => undefined),
    );
  }

  const brevoKey = (env.BREVO_API_KEY ?? '').trim();
  if (brevoKey) {
    tasks.push(
      fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-key': brevoKey,
        },
        body: JSON.stringify({
          sender: { name: 'Manzoor Concierge AI', email: 'hello@manzoorbd.com' },
          to: [{ email: 'hello@manzoorbd.com', name: 'Manzoor Admin' }],
          subject: `Chat Handoff Needed — ${payload.customerName || payload.phone}`,
          textContent: alertText,
        }),
      })
        .then(() => undefined)
        .catch(() => undefined),
    );
  }

  await Promise.all(tasks);
}
