import {
  buildChatbotSystemPrompt,
  callGeminiChat,
  DEFAULT_CHATBOT_SETTINGS,
  formatAdminChatbotResponse,
  formatPublicChatbotConfig,
  getChatbotSettings,
  getRealProductCount,
  getThreadState,
  normalizeCatalogMode,
  notifyAdminChatHandoff,
  resolveGeminiApiKey,
  upsertThreadState,
  type ChatbotHistoryItem,
} from './chatbot';

export interface Env {
  DB: D1Database;
  MEDIA_BUCKET?: R2Bucket;
  ASSETS?: Fetcher;
  R2_PUBLIC_URL?: string;
  ALLOWED_ORIGINS?: string;
  R2_FREE_TIER_BYTES?: string;
  ADMIN_API_TOKEN?: string;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  BREVO_API_KEY?: string;
  ADMIN_WHATSAPP_NUMBER?: string;
  WHATSAPP_CALLMEBOT_APIKEY?: string;
  WHATSAPP_CLOUD_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
  ADMIN_ORDER_WEBHOOK_URL?: string;
  META_PIXEL_ID?: string;
  META_CAPI_TOKEN?: string;
  EXCLUSIVE_ACCESS_CODE?: string;
}

type BrandContentRow = {
  key: string;
  announcement: string;
  bangla_tagline: string;
  hero_eyebrow: string;
  hero_title: string;
  hero_accent: string;
  hero_description: string;
  hero_image: string;
  hero_image_alt: string;
  collection_eyebrow: string;
  collection_heading: string;
  collection_description: string;
  story_eyebrow: string;
  story_heading: string;
  story_body: string;
  story_image: string;
  story_image_alt: string;
  contact_heading: string;
  contact_description: string;
  contact_email: string;
  contact_phone: string;
  bkash_number: string;
  whatsapp_number: string;
  delivery_inside_dhaka: number;
  delivery_outside_dhaka: number;
  instagram_url: string;
  facebook_url: string;
  studio_address: string;
  international_payment_info: string;
  updated_at: string;
};

type CategoryRow = {
  id: number;
  slug: string;
  number: string;
  name: string;
  note: string;
  description: string;
  image: string;
  image_alt: string;
  sort_order: number;
  is_published: number;
  is_exclusive?: number;
  product_count?: number;
};

type ProductRow = {
  id: number;
  slug: string;
  sku: string;
  category_slug: string;
  category_name?: string;
  name: string;
  subtitle: string;
  description: string;
  material: string;
  dimensions: string;
  price: number;
  compare_at_price: number | null;
  stock: number;
  image: string;
  image_alt: string;
  gallery_json: string;
  frames_360_json?: string;
  perspective_images_json?: string;
  model_3d_url?: string;
  is_featured: number;
  is_published: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

type OrderRow = {
  id: number;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  delivery_zone: 'inside_dhaka' | 'outside_dhaka' | 'international';
  country: string;
  shipping_address: string;
  order_note: string;
  payment_method: 'cod' | 'bkash' | 'international';
  bkash_sender: string;
  bkash_trx_id: string;
  payment_reference: string;
  payment_status: 'unpaid' | 'pending_verification' | 'verified' | 'refunded';
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  subtotal: number;
  delivery_charge: number;
  total: number;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  landing_page?: string;
  referrer?: string;
  attribution_ref?: string;
  created_at: string;
  updated_at: string;
};

type OrderItemRow = {
  id: number;
  order_id: number;
  product_id: number | null;
  product_slug: string;
  product_name: string;
  product_image: string;
  category_slug: string;
  unit_price: number;
  quantity: number;
  line_total: number;
};

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const DEFAULT_R2_FREE_TIER_BYTES = 10 * 1024 * 1024 * 1024;
const INQUIRY_LIMIT_PER_HOUR = 5;
const MESSAGE_LIMIT_PER_HOUR = 40;
const ORDER_LIMIT_PER_HOUR = 15;

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/svg+xml',
  'image/gif',
]);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ORDER_STATUSES = new Set(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']);
const PAYMENT_STATUSES = new Set(['unpaid', 'pending_verification', 'verified', 'refunded']);

const SECURITY_HEADERS: Record<string, string> = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

const INTERNAL_SESSION_TOKEN = 'internal-order';
const SESSION_TOKEN_RE = /^[a-zA-Z0-9_-]{16,80}$/;

function sanitizeSessionToken(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!SESSION_TOKEN_RE.test(trimmed) || trimmed === INTERNAL_SESSION_TOKEN) return '';
  return trimmed;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sendOrderConfirmationEmail(
  env: Env,
  params: {
    toEmail: string;
    customerName: string;
    orderNumber: string;
    total: number;
    paymentMethod: string;
    items: Array<{ name: string; quantity: number; lineTotal: number }>;
  },
): Promise<void> {
  const apiKey = (env.BREVO_API_KEY ?? '').trim();
  if (!apiKey || !EMAIL_RE.test(params.toEmail)) return;

  const itemsHtml = params.items
    .map(
      (it) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #e5e0d4;">${escapeHtml(it.name)} × ${it.quantity}</td><td style="padding:8px 0;border-bottom:1px solid #e5e0d4;text-align:right;font-weight:600;">৳${it.lineTotal.toLocaleString('en-IN')}</td></tr>`,
    )
    .join('');

  const itemsPlain = params.items
    .map((it) => `- ${it.name} x${it.quantity}: BDT ${it.lineTotal.toLocaleString('en-IN')}`)
    .join('\n');

  const textContent = [
    `MANZOOR — Dhaka`,
    ``,
    `Dear ${params.customerName},`,
    ``,
    `Thank you for your order ${params.orderNumber}. Our Gulshan studio team has received it and will confirm dispatch and white-glove delivery shortly.`,
    ``,
    `Order Summary:`,
    itemsPlain,
    `Total (${params.paymentMethod.toUpperCase()}): BDT ${params.total.toLocaleString('en-IN')}`,
    ``,
    `Every MANZOOR piece arrives in archival presentation packaging with complimentary lifetime care.`,
    `Track your order anytime at: https://manzoorbd.com/track-order`,
    ``,
    `Questions? Reply directly to this email or message our WhatsApp support at +8801534643289.`,
    ``,
    `Manzoor | Quietly yours.`,
    `Gulshan, Dhaka 1212, Bangladesh`,
    `https://manzoorbd.com`,
  ].join('\n');

  const htmlContent = `
    <div style="font-family:Georgia,serif;background:#f8f6ee;color:#062a22;padding:32px 20px;">
      <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #d8cfb8;padding:32px;">
        <p style="font-family:sans-serif;font-size:11px;letter-spacing:0.22em;text-transform:uppercase;color:#9b7a37;margin:0;">MANZOOR · Gulshan, Dhaka</p>
        <h1 style="font-size:28px;font-weight:500;margin:12px 0 8px;">Thank you, ${escapeHtml(params.customerName)}.</h1>
        <p style="font-family:sans-serif;font-size:13px;line-height:1.7;color:#3d4d46;">
          Your order <strong>${escapeHtml(params.orderNumber)}</strong> has been received by our Gulshan studio. Our client care team will confirm dispatch and white-glove delivery shortly.
        </p>
        <table style="width:100%;border-collapse:collapse;font-family:sans-serif;font-size:13px;margin:20px 0;">
          ${itemsHtml}
          <tr>
            <td style="padding:12px 0 0;font-weight:700;">Total (${escapeHtml(params.paymentMethod.toUpperCase())})</td>
            <td style="padding:12px 0 0;text-align:right;font-weight:700;color:#062a22;">৳${params.total.toLocaleString('en-IN')}</td>
          </tr>
        </table>
        <p style="font-family:sans-serif;font-size:12px;line-height:1.7;color:#55635d;border-top:1px solid #e5e0d4;padding-top:16px;margin-top:20px;">
          Every MANZOOR creation arrives in archival presentation packaging with complimentary lifetime care.<br/>
          Questions? Reply directly to this email, write to <a href="mailto:hello@manzoorbd.com" style="color:#062a22;">hello@manzoorbd.com</a>, or WhatsApp <a href="https://wa.me/8801534643289" style="color:#062a22;">+8801534643289</a>.
        </p>
        <p style="font-size:13px;font-style:italic;color:#9b7a37;margin:16px 0 4px;">Manzoor | Quietly yours.</p>
        <p style="font-family:sans-serif;font-size:11px;color:#7a8580;margin:0;">Gulshan, Dhaka 1212, Bangladesh · manzoorbd.com</p>
      </div>
    </div>
  `;

  try {
    await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': apiKey,
      },
      body: JSON.stringify({
        sender: { name: 'Manzoor', email: 'hello@manzoorbd.com' },
        replyTo: { name: 'Manzoor Client Care', email: 'hello@manzoorbd.com' },
        to: [{ email: params.toEmail, name: params.customerName }],
        subject: `Order Confirmed — ${params.orderNumber} | MANZOOR`,
        textContent,
        htmlContent,
      }),
    });
  } catch {
    // Non-blocking: order is already committed in D1
  }
}

const DEFAULT_ADMIN_WHATSAPP = '+8801534643289';

function formatWhatsAppIntlDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '8801534643289';
  if (digits.startsWith('880')) return digits;
  if (digits.startsWith('0') && digits.length === 11) return `88${digits}`;
  return digits;
}

type AdminOrderAlertPayload = {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deliveryZone: string;
  country: string;
  shippingAddress: string;
  paymentMethod: string;
  bkashTrxId?: string;
  paymentReference?: string;
  orderNote?: string;
  total: number;
  items: Array<{ name: string; quantity: number; lineTotal: number }>;
  adminWhatsappNumber?: string;
};

async function notifyAdminNewOrder(
  env: Env,
  payload: AdminOrderAlertPayload,
): Promise<{ whatsapp_callmebot: boolean; whatsapp_cloud: boolean; webhook: boolean; email: boolean }> {
  const result = { whatsapp_callmebot: false, whatsapp_cloud: false, webhook: false, email: false };
  const adminDigits = formatWhatsAppIntlDigits(
    env.ADMIN_WHATSAPP_NUMBER || payload.adminWhatsappNumber || DEFAULT_ADMIN_WHATSAPP,
  );
  const itemsText = payload.items
    .map((it) => `• ${it.name} × ${it.quantity} (৳${it.lineTotal.toLocaleString('en-IN')})`)
    .join('\n');
  const zoneLabel =
    payload.deliveryZone === 'inside_dhaka'
      ? 'Inside Dhaka'
      : payload.deliveryZone === 'outside_dhaka'
        ? 'Outside Dhaka'
        : `International (${payload.country})`;
  const paymentDetail =
    payload.paymentMethod === 'bkash' && payload.bkashTrxId
      ? `bKash (TrxID: ${payload.bkashTrxId})`
      : payload.paymentMethod === 'international'
        ? `International${payload.paymentReference ? ` (Ref: ${payload.paymentReference})` : ''}`
        : 'Cash on Delivery';

  const whatsappText = [
    `NEW MANZOOR ORDER: ${payload.orderNumber}`,
    `Client: ${payload.customerName} (${payload.customerPhone})`,
    `Delivery: ${zoneLabel}`,
    `Address: ${payload.shippingAddress}`,
    `Items:\n${itemsText}`,
    `Total: ৳${payload.total.toLocaleString('en-IN')} · ${paymentDetail}`,
    payload.orderNote ? `Note: ${payload.orderNote}` : null,
    `Admin: https://manzoorbd.com/admin`,
  ]
    .filter(Boolean)
    .join('\n');

  const tasks: Array<Promise<void>> = [];

  // 1. Free Instant WhatsApp Alert via CallMeBot (https://www.callmebot.com/blog/free-api-whatsapp-messages/)
  const callMeBotKey = (env.WHATSAPP_CALLMEBOT_APIKEY ?? '').trim();
  if (callMeBotKey) {
    tasks.push(
      (async () => {
        try {
          const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(`+${adminDigits}`)}&text=${encodeURIComponent(whatsappText)}&apikey=${encodeURIComponent(callMeBotKey)}`;
          const res = await fetch(url, { method: 'GET' });
          result.whatsapp_callmebot = res.ok;
        } catch {
          result.whatsapp_callmebot = false;
        }
      })(),
    );
  }

  // 2. Official Meta WhatsApp Cloud API (if configured)
  const cloudToken = (env.WHATSAPP_CLOUD_TOKEN ?? '').trim();
  const cloudPhoneId = (env.WHATSAPP_PHONE_NUMBER_ID ?? '').trim();
  if (cloudToken && cloudPhoneId) {
    tasks.push(
      (async () => {
        try {
          const res = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(cloudPhoneId)}/messages`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${cloudToken}`,
            },
            body: JSON.stringify({
              messaging_product: 'whatsapp',
              to: adminDigits,
              type: 'text',
              text: { preview_url: false, body: whatsappText },
            }),
          });
          result.whatsapp_cloud = res.ok;
        } catch {
          result.whatsapp_cloud = false;
        }
      })(),
    );
  }

  // 3. Optional Custom Webhook (Make / Zapier / n8n / Telegram bridge)
  const webhookUrl = (env.ADMIN_ORDER_WEBHOOK_URL ?? '').trim();
  if (webhookUrl && /^https:\/\//i.test(webhookUrl)) {
    tasks.push(
      (async () => {
        try {
          const res = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              event: 'order.created',
              admin_whatsapp: `+${adminDigits}`,
              message: whatsappText,
              order: payload,
            }),
          });
          result.webhook = res.ok;
        } catch {
          result.webhook = false;
        }
      })(),
    );
  }

  // 4. Instant Admin Inbox Alert via Brevo (if BREVO_API_KEY configured)
  const brevoKey = (env.BREVO_API_KEY ?? '').trim();
  if (brevoKey) {
    tasks.push(
      (async () => {
        try {
          const customerWa = `https://wa.me/${formatWhatsAppIntlDigits(payload.customerPhone)}`;
          const res = await fetch('https://api.brevo.com/v3/smtp/email', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'api-key': brevoKey,
            },
            body: JSON.stringify({
              sender: { name: 'Manzoor Orders', email: 'hello@manzoorbd.com' },
              replyTo: payload.customerEmail
                ? { email: payload.customerEmail, name: payload.customerName }
                : { email: 'hello@manzoorbd.com', name: 'Manzoor' },
              to: [{ email: 'hello@manzoorbd.com', name: 'Manzoor Admin' }],
              subject: `New Order ${payload.orderNumber} — ৳${payload.total.toLocaleString('en-IN')} (${payload.customerName})`,
              textContent: whatsappText,
              htmlContent: `<div style="font-family:sans-serif;max-width:560px;padding:24px;border:1px solid #d8cfb8;background:#ffffff;color:#062a22;"><h2 style="margin:0 0 12px;">New Order: ${escapeHtml(payload.orderNumber)}</h2><pre style="white-space:pre-wrap;font-family:sans-serif;font-size:13px;line-height:1.6;">${escapeHtml(whatsappText)}</pre><p style="margin-top:16px;"><a href="${escapeHtml(customerWa)}" style="display:inline-block;background:#062a22;color:#f3eddf;padding:10px 16px;text-decoration:none;font-size:12px;">Message Client on WhatsApp</a> &nbsp; <a href="https://manzoorbd.com/admin" style="color:#062a22;font-size:12px;">Open Admin Dashboard</a></p></div>`,
            }),
          });
          result.email = res.ok;
        } catch {
          result.email = false;
        }
      })(),
    );
  }

  await Promise.all(tasks);
  return result;
}

function corsHeaders(request: Request, env: Env): Record<string, string> {
  const configured = (env.ALLOWED_ORIGINS ?? '*').trim();
  const origin = request.headers.get('Origin');
  let allowOrigin = '';

  if (configured === '*') {
    allowOrigin = '*';
  } else if (origin) {
    const allowedList = configured
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    if (allowedList.includes(origin)) {
      allowOrigin = origin;
    }
  }

  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, Accept',
    'Access-Control-Max-Age': '86400',
  };
  if (allowOrigin) {
    headers['Access-Control-Allow-Origin'] = allowOrigin;
    if (allowOrigin !== '*') {
      headers['Vary'] = 'Origin';
    }
  }
  return headers;
}

function jsonResponse(
  data: unknown,
  status: number,
  request: Request,
  env: Env,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...SECURITY_HEADERS,
      ...corsHeaders(request, env),
      ...extraHeaders,
    },
  });
}

function isValidImageReference(value: string): boolean {
  if (!value || value.length > 500 || value.startsWith('//')) return false;
  return (
    value.startsWith('/images/') ||
    value.startsWith('/360/') ||
    value.startsWith('/media/') ||
    value.startsWith('https://')
  );
}

function sanitizeMediaKey(rawKey: string): string | null {
  const cleaned = rawKey
    .replace(/^\/+/, '')
    .replace(/\\/g, '/')
    .replace(/\.\.+/g, '')
    .trim();

  if (!cleaned || cleaned.length > 240) return null;
  if (!/^[a-zA-Z0-9/_\-.]+$/.test(cleaned)) return null;
  if (cleaned.startsWith('/') || cleaned.endsWith('/') || cleaned.includes('//')) return null;
  return cleaned;
}

function normalizePhone(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, '').trim();
  if (digits.startsWith('+880') && digits.length === 14) {
    return `0${digits.slice(4)}`;
  }
  if (digits.startsWith('880') && digits.length === 13) {
    return `0${digits.slice(3)}`;
  }
  return digits.replace(/\+/g, '');
}

function isValidPhone(normalized: string): boolean {
  return /^\d{10,15}$/.test(normalized);
}

function buildPublicMediaUrl(key: string, env: Env): string {
  const publicBase = (env.R2_PUBLIC_URL ?? '').trim().replace(/\/+$/, '');
  if (publicBase) return `${publicBase}/${key}`;
  return `/media/${key}`;
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function requireAdmin(request: Request, env: Env): Response | null {
  const expected = (env.ADMIN_API_TOKEN ?? '').trim();
  if (!expected) {
    return jsonResponse(
      { detail: 'Admin API is disabled. Set the ADMIN_API_TOKEN Worker secret to enable it.' },
      503,
      request,
      env,
    );
  }
  const authHeader = request.headers.get('Authorization') ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token || !timingSafeEqual(token, expected)) {
    return jsonResponse({ detail: 'Invalid admin token.' }, 401, request, env);
  }
  return null;
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function checkRateLimit(request: Request, env: Env, bucket: string, limit: number): Promise<boolean> {
  const clientIp =
    request.headers.get('CF-Connecting-IP') ??
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ??
    'local-dev';
  const ipHash = await sha256Hex(`${bucket}:${clientIp}`);
  const windowStart = Math.floor(Date.now() / 3_600_000) * 3_600_000;

  await env.DB.prepare('DELETE FROM inquiry_rate_limits WHERE window_start < ?')
    .bind(windowStart - 7_200_000)
    .run();

  const row = await env.DB.prepare(
    `INSERT INTO inquiry_rate_limits (ip_hash, window_start, request_count)
     VALUES (?, ?, 1)
     ON CONFLICT(ip_hash, window_start)
     DO UPDATE SET request_count = request_count + 1
     RETURNING request_count`,
  )
    .bind(ipHash, windowStart)
    .first<{ request_count: number }>();

  return (row?.request_count ?? 1) <= limit;
}

function parseGallery(raw: string, fallback: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const valid = parsed.filter((item): item is string => typeof item === 'string' && isValidImageReference(item));
      if (valid.length) return valid;
    }
  } catch {
    // fallback below
  }
  return fallback ? [fallback] : [];
}

const PERSPECTIVE_KEYS = ['front', 'back', 'left', 'right', 'three_quarter', 'top', 'bottom'] as const;

function parseFrames360(raw?: string): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed
        .filter((item): item is string => typeof item === 'string' && isValidImageReference(item))
        .slice(0, 120);
    }
  } catch {
    // fallback to empty
  }
  return [];
}

function parsePerspectiveImages(raw?: string): Record<string, string> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const out: Record<string, string> = {};
      for (const key of PERSPECTIVE_KEYS) {
        const value = (parsed as Record<string, unknown>)[key];
        if (typeof value === 'string' && isValidImageReference(value)) {
          out[key] = value.trim();
        }
      }
      return out;
    }
  } catch {
    // fallback to empty
  }
  return {};
}

function isValidModel3dReference(raw: string): boolean {
  const value = raw.trim();
  if (!value) return true;
  if (value.length > 500) return false;
  if (!(value.startsWith('/') || /^https?:\/\//i.test(value))) return false;
  return /\.(glb|gltf)(\?.*)?$/i.test(value);
}

function stockImageCategory(imageUrl: string): string | null {
  if (!imageUrl.startsWith('/images/products/')) return null;
  const filename = imageUrl.slice('/images/products/'.length).toLowerCase();
  if (filename.startsWith('bag-') || filename === 'hero-emerald-tote.webp') return 'handbags';
  if (filename.startsWith('everyday-')) return 'everyday-jewelry';
  if (filename.startsWith('jewelry-') || filename.startsWith('acc-')) return 'jewelry';
  if (filename.startsWith('scarf-') || filename.startsWith('hijab-')) return 'scarves';
  return null;
}

function validateCategoryImages(categorySlug: string, images: string[]): string | null {
  const normalizedCategory = categorySlug.trim().toLowerCase();
  for (const img of images) {
    const owner = stockImageCategory(img);
    if (owner && owner !== normalizedCategory) {
      return `Stock image "${img}" belongs to "${owner}" and cannot be assigned to a "${normalizedCategory}" product.`;
    }
  }
  return null;
}

function formatProduct(row: ProductRow) {
  const normalizedCategory = row.category_slug.trim().toLowerCase();
  const parsedGallery = parseGallery(row.gallery_json, row.image);
  const safeGallery = parsedGallery.filter((img) => {
    const owner = stockImageCategory(img);
    return !owner || owner === normalizedCategory;
  });
  const primaryOwner = stockImageCategory(row.image);
  const safeImage =
    primaryOwner && primaryOwner !== normalizedCategory
      ? (safeGallery[0] ?? row.image)
      : row.image;

  const frames360 = parseFrames360(row.frames_360_json);
  const perspectiveImages = parsePerspectiveImages(row.perspective_images_json);
  const model3dUrl = row.model_3d_url && isValidModel3dReference(row.model_3d_url) ? row.model_3d_url.trim() : null;

  return {
    id: row.id,
    slug: row.slug,
    sku: row.sku,
    category_slug: row.category_slug,
    category_name: row.category_name ?? row.category_slug,
    name: row.name,
    subtitle: row.subtitle,
    description: row.description,
    material: row.material,
    dimensions: row.dimensions,
    price: row.price,
    compare_at_price: null,
    stock: row.stock,
    image: safeImage,
    image_alt: row.image_alt,
    gallery: safeGallery.length ? safeGallery : safeImage ? [safeImage] : [],
    frames_360: frames360,
    perspective_images: perspectiveImages,
    model_3d_url: model3dUrl || null,
    is_featured: Boolean(row.is_featured),
    is_published: Boolean(row.is_published),
    sort_order: row.sort_order,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function formatCategory(row: CategoryRow) {
  return {
    id: row.id,
    slug: row.slug,
    number: row.number,
    name: row.name,
    note: row.note,
    description: row.description,
    image: row.image,
    image_alt: row.image_alt,
    sort_order: row.sort_order,
    is_published: Boolean(row.is_published),
    product_count: row.product_count ?? 0,
  };
}

function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const bytes = new Uint8Array(3);
  crypto.getRandomValues(bytes);
  const suffix = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()
    .slice(0, 5);
  return `MNZ-${y}${m}${d}-${suffix}`;
}

function inferContentType(key: string): string {
  const lower = key.toLowerCase();
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.avif')) return 'image/avif';
  if (lower.endsWith('.gif')) return 'image/gif';
  return 'application/octet-stream';
}

function isUniqueConstraintError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return msg.includes('UNIQUE constraint failed') || msg.includes('SQLITE_CONSTRAINT');
}

// ---------- Public Handlers ----------

async function handleHealth(request: Request, env: Env): Promise<Response> {
  try {
    await env.DB.prepare('SELECT 1 AS ok').first();
    let storage = 'static-assets';
    if (env.MEDIA_BUCKET) {
      await env.MEDIA_BUCKET.list({ limit: 1 });
      storage = 'r2';
    }
    return jsonResponse({ status: 'ok', database: 'd1', storage }, 200, request, env);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Service unavailable';
    return jsonResponse({ status: 'unavailable', detail: message }, 503, request, env);
  }
}

async function handleGetBrand(request: Request, env: Env, includePrivate = false): Promise<Response> {
  const row = await env.DB.prepare(
    `SELECT key, announcement, bangla_tagline, hero_eyebrow, hero_title, hero_accent,
            hero_description, hero_image, hero_image_alt, collection_eyebrow,
            collection_heading, collection_description, story_eyebrow, story_heading,
            story_body, story_image, story_image_alt, contact_heading, contact_description,
            contact_email, contact_phone, bkash_number, whatsapp_number,
            delivery_inside_dhaka, delivery_outside_dhaka, instagram_url, facebook_url,
            studio_address, international_payment_info, updated_at
     FROM brand_content
     WHERE key = 'home'`,
  ).first<BrandContentRow>();

  if (!row) {
    return jsonResponse({ detail: 'Brand content not found.' }, 404, request, env);
  }
  const payload = includePrivate ? row : { ...row, international_payment_info: undefined };
  return jsonResponse(payload, 200, request, env, {
    'Cache-Control': includePrivate ? 'no-store' : 'public, max-age=30, stale-while-revalidate=120',
  });
}

async function handleGetCategories(request: Request, env: Env): Promise<Response> {
  const result = await env.DB.prepare(
    `SELECT c.id, c.slug, c.number, c.name, c.note, c.description, c.image, c.image_alt,
            c.sort_order, c.is_published,
            COUNT(CASE WHEN p.is_published = 1 THEN 1 END) AS product_count
     FROM categories c
     LEFT JOIN products p ON p.category_slug = c.slug
     WHERE c.is_published = 1 AND COALESCE(c.is_exclusive, 0) = 0
     GROUP BY c.id
     ORDER BY c.sort_order ASC, c.id ASC`,
  ).all<CategoryRow>();

  return jsonResponse((result.results ?? []).map(formatCategory), 200, request, env, {
    'Cache-Control': 'public, max-age=30, stale-while-revalidate=120',
  });
}

async function handleGetProducts(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const category = (url.searchParams.get('category') ?? '').trim().toLowerCase();
  const featured = url.searchParams.get('featured');
  const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
  const sort = (url.searchParams.get('sort') ?? 'featured').trim();

  const where: string[] = ['p.is_published = 1', 'c.is_published = 1', 'COALESCE(c.is_exclusive, 0) = 0'];
  const binds: unknown[] = [];

  if (category && category !== 'all') {
    where.push('p.category_slug = ?');
    binds.push(category);
  }
  if (featured === '1' || featured === 'true') {
    where.push('p.is_featured = 1');
  }
  if (search) {
    where.push('(LOWER(p.name) LIKE ? OR LOWER(p.subtitle) LIKE ? OR LOWER(p.description) LIKE ? OR LOWER(c.name) LIKE ?)');
    const like = `%${search}%`;
    binds.push(like, like, like, like);
  }

  let orderBy = 'p.is_featured DESC, p.sort_order ASC, p.id ASC';
  if (sort === 'price_asc') orderBy = 'p.price ASC, p.id ASC';
  else if (sort === 'price_desc') orderBy = 'p.price DESC, p.id ASC';
  else if (sort === 'newest') orderBy = 'p.created_at DESC, p.id DESC';

  const result = await env.DB.prepare(
    `SELECT p.*, c.name AS category_name
     FROM products p
     JOIN categories c ON c.slug = p.category_slug
     WHERE ${where.join(' AND ')}
     ORDER BY ${orderBy}`,
  )
    .bind(...binds)
    .all<ProductRow>();

  return jsonResponse((result.results ?? []).map(formatProduct), 200, request, env, {
    'Cache-Control': 'public, max-age=20, stale-while-revalidate=90',
  });
}

async function handleGetProductDetail(request: Request, env: Env, slug: string): Promise<Response> {
  const url = new URL(request.url);
  const requestedCategory = (url.searchParams.get('category') ?? '').trim().toLowerCase();

  const where = ['p.slug = ?', 'p.is_published = 1', 'c.is_published = 1', 'COALESCE(c.is_exclusive, 0) = 0'];
  const binds: unknown[] = [slug];
  if (requestedCategory && requestedCategory !== 'all') {
    where.push('p.category_slug = ?');
    binds.push(requestedCategory);
  }

  const row = await env.DB.prepare(
    `SELECT p.*, c.name AS category_name
     FROM products p
     JOIN categories c ON c.slug = p.category_slug
     WHERE ${where.join(' AND ')}`,
  )
    .bind(...binds)
    .first<ProductRow>();

  if (!row) {
    const detail =
      requestedCategory && requestedCategory !== 'all'
        ? 'Product not found in this category.'
        : 'Product not found.';
    return jsonResponse({ detail }, 404, request, env);
  }

  const category = await env.DB.prepare('SELECT * FROM categories WHERE slug = ? AND COALESCE(is_exclusive, 0) = 0')
    .bind(row.category_slug)
    .first<CategoryRow>();

  const related = await env.DB.prepare(
    `SELECT p.*, c.name AS category_name
     FROM products p
     JOIN categories c ON c.slug = p.category_slug
     WHERE p.category_slug = ? AND p.slug != ? AND p.is_published = 1 AND c.is_published = 1 AND COALESCE(c.is_exclusive, 0) = 0
     ORDER BY p.is_featured DESC, p.sort_order ASC, p.id ASC
     LIMIT 4`,
  )
    .bind(row.category_slug, row.slug)
    .all<ProductRow>();

  const relatedRows = related.results ?? [];

  return jsonResponse(
    {
      product: formatProduct(row),
      category: category ? formatCategory(category) : null,
      related_products: relatedRows.map(formatProduct),
    },
    200,
    request,
    env,
    { 'Cache-Control': 'public, max-age=20, stale-while-revalidate=90' },
  );
}

async function handleCreateOrder(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const allowed = await checkRateLimit(request, env, 'order', ORDER_LIMIT_PER_HOUR);
  if (!allowed) {
    return jsonResponse({ detail: 'Too many order attempts. Please try again later.' }, 429, request, env);
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ detail: 'Invalid JSON body.' }, 400, request, env);
  }

  const customerName = typeof payload.customer_name === 'string' ? payload.customer_name.trim() : '';
  const customerPhone = normalizePhone(typeof payload.customer_phone === 'string' ? payload.customer_phone : '');
  const customerEmail = typeof payload.customer_email === 'string' ? payload.customer_email.trim() : '';
  const deliveryZone: OrderRow['delivery_zone'] =
    payload.delivery_zone === 'international'
      ? 'international'
      : payload.delivery_zone === 'outside_dhaka'
        ? 'outside_dhaka'
        : 'inside_dhaka';
  const country =
    deliveryZone === 'international'
      ? (typeof payload.country === 'string' ? payload.country.trim().slice(0, 80) : '')
      : 'Bangladesh';
  const shippingAddress = typeof payload.shipping_address === 'string' ? payload.shipping_address.trim() : '';
  const orderNote = typeof payload.order_note === 'string' ? payload.order_note.trim().slice(0, 500) : '';
  const paymentMethod: OrderRow['payment_method'] | '' =
    payload.payment_method === 'international'
      ? 'international'
      : payload.payment_method === 'bkash'
        ? 'bkash'
        : payload.payment_method === 'cod'
          ? 'cod'
          : '';
  const bkashSender = normalizePhone(typeof payload.bkash_sender === 'string' ? payload.bkash_sender : '');
  const bkashTrxId = typeof payload.bkash_trx_id === 'string' ? payload.bkash_trx_id.trim().toUpperCase() : '';
  const paymentReference = typeof payload.payment_reference === 'string' ? payload.payment_reference.trim().slice(0, 120) : '';
  const rawItems = Array.isArray(payload.items) ? payload.items : [];

  const errors: Record<string, string[]> = {};
  if (!customerName || customerName.length > 100) errors.customer_name = ['Please enter your full name.'];
  if (!isValidPhone(customerPhone)) errors.customer_phone = ['Please enter a valid phone / WhatsApp number (10–15 digits).'];
  if (deliveryZone === 'international' && !country) {
    errors.country = ['Please enter your destination country for international delivery.'];
  }
  if (deliveryZone === 'international' && paymentMethod === 'cod') {
    errors.payment_method = ['Cash on Delivery is only available inside Bangladesh. Please select International Payment or bKash.'];
  }
  if (customerEmail && (!EMAIL_RE.test(customerEmail) || customerEmail.length > 254)) {
    errors.customer_email = ['Please enter a valid email address.'];
  }
  if (shippingAddress.length < 8 || shippingAddress.length > 500) {
    errors.shipping_address = ['Please enter your complete delivery address.'];
  }
  if (!paymentMethod) {
    errors.payment_method = ['Choose Cash on Delivery, bKash Send Money, or International Payment.'];
  }
  if (paymentMethod === 'bkash') {
    if (!isValidPhone(bkashSender)) {
      errors.bkash_sender = ['Enter the bKash number you sent money from.'];
    }
    if (!/^[A-Z0-9]{6,20}$/.test(bkashTrxId)) {
      errors.bkash_trx_id = ['Enter a valid bKash Transaction ID (TrxID, 6–20 letters/numbers).'];
    }
  }
  if (rawItems.length === 0 || rawItems.length > 30) {
    errors.items = ['Your cart is empty.'];
  }

  if (Object.keys(errors).length > 0) {
    return jsonResponse(errors, 400, request, env);
  }

  // Merge duplicate slugs and fetch authoritative product prices & stock
  const qtyBySlug = new Map<string, number>();
  for (const raw of rawItems) {
    if (typeof raw !== 'object' || raw === null) continue;
    const item = raw as Record<string, unknown>;
    const slug = typeof item.slug === 'string' ? item.slug.trim() : '';
    const quantity = typeof item.quantity === 'number' ? Math.floor(item.quantity) : 0;
    if (!slug || quantity < 1 || quantity > 20) {
      return jsonResponse({ detail: 'Invalid cart item or quantity.' }, 400, request, env);
    }
    qtyBySlug.set(slug, (qtyBySlug.get(slug) ?? 0) + quantity);
  }

  const brand = await env.DB.prepare(
    'SELECT bkash_number, whatsapp_number, delivery_inside_dhaka, delivery_outside_dhaka FROM brand_content WHERE key = ?',
  )
    .bind('home')
    .first<{
      bkash_number: string;
      whatsapp_number: string;
      delivery_inside_dhaka: number;
      delivery_outside_dhaka: number;
    }>();

  const resolvedItems: Array<{
    product: ProductRow;
    quantity: number;
    line_total: number;
  }> = [];

  for (const [slug, quantity] of qtyBySlug.entries()) {
    const product = await env.DB.prepare(
      `SELECT p.*
       FROM products p
       JOIN categories c ON c.slug = p.category_slug
       WHERE p.slug = ? AND p.is_published = 1 AND c.is_published = 1 AND COALESCE(c.is_exclusive, 0) = 0`,
    )
      .bind(slug)
      .first<ProductRow>();

    if (!product) {
      return jsonResponse({ detail: `Product "${slug}" is not available for direct checkout.` }, 400, request, env);
    }
    if (product.stock < quantity) {
      return jsonResponse(
        { detail: `Only ${product.stock} left in stock for "${product.name}".` },
        400,
        request,
        env,
      );
    }
    resolvedItems.push({ product, quantity, line_total: product.price * quantity });
  }

  const subtotal = resolvedItems.reduce((sum, entry) => sum + entry.line_total, 0);
  const deliveryCharge = 0;
  const total = subtotal;
  const orderNumber = generateOrderNumber();
  const paymentStatus =
    paymentMethod === 'bkash' || (paymentMethod === 'international' && paymentReference)
      ? 'pending_verification'
      : 'unpaid';

  const utmSource = typeof payload.utm_source === 'string' ? payload.utm_source.trim().toLowerCase().slice(0, 64) : '';
  const utmMedium = typeof payload.utm_medium === 'string' ? payload.utm_medium.trim().toLowerCase().slice(0, 64) : '';
  const utmCampaign = typeof payload.utm_campaign === 'string' ? payload.utm_campaign.trim().slice(0, 120) : '';
  const utmContent = typeof payload.utm_content === 'string' ? payload.utm_content.trim().slice(0, 120) : '';
  const landingPage = typeof payload.landing_page === 'string' ? payload.landing_page.trim().slice(0, 200) : '';
  const referrer = typeof payload.referrer === 'string' ? payload.referrer.trim().slice(0, 300) : '';
  const attributionRef = typeof payload.attribution_ref === 'string' ? payload.attribution_ref.trim().slice(0, 64) : '';
  const eventId = typeof payload.event_id === 'string' ? payload.event_id.trim().slice(0, 80) : `order_${orderNumber}`;
  const metaFbp = typeof payload.fbp === 'string' ? payload.fbp.trim().slice(0, 120) : '';
  const metaFbc = typeof payload.fbc === 'string' ? payload.fbc.trim().slice(0, 160) : '';

  const orderInsert = await env.DB.prepare(
    `INSERT INTO orders (
      order_number, customer_name, customer_phone, customer_email,
      delivery_zone, country, shipping_address, order_note, payment_method,
      bkash_sender, bkash_trx_id, payment_reference, payment_status, status,
      subtotal, delivery_charge, total,
      utm_source, utm_medium, utm_campaign, utm_content, landing_page, referrer, attribution_ref
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      orderNumber,
      customerName,
      customerPhone,
      customerEmail,
      deliveryZone,
      country,
      shippingAddress,
      orderNote,
      paymentMethod,
      paymentMethod === 'bkash' ? bkashSender : '',
      paymentMethod === 'bkash' ? bkashTrxId : '',
      paymentMethod === 'international' ? paymentReference : '',
      paymentStatus,
      subtotal,
      deliveryCharge,
      total,
      utmSource || 'direct',
      utmMedium || 'direct',
      utmCampaign,
      utmContent,
      landingPage,
      referrer,
      attributionRef || 'DIRECT',
    )
    .run();

  const orderId = orderInsert.meta.last_row_id;

  const batchStatements: D1PreparedStatement[] = [];
  for (const entry of resolvedItems) {
    batchStatements.push(
      env.DB.prepare(
        `INSERT INTO order_items (
          order_id, product_id, product_slug, product_name, product_image,
          category_slug, unit_price, quantity, line_total
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(
        orderId,
        entry.product.id,
        entry.product.slug,
        entry.product.name,
        entry.product.image,
        entry.product.category_slug,
        entry.product.price,
        entry.quantity,
        entry.line_total,
      ),
    );
    batchStatements.push(
      env.DB.prepare('UPDATE products SET stock = MAX(0, stock - ?), updated_at = strftime(\'%Y-%m-%dT%H:%M:%fZ\', \'now\') WHERE id = ?')
        .bind(entry.quantity, entry.product.id),
    );
  }
  if (paymentMethod === 'international') {
    const itemsSummary = resolvedItems
      .map((entry) => `${entry.product.name} x${entry.quantity} (৳${entry.line_total.toLocaleString('en-IN')})`)
      .join(', ');
    const autoMsg = [
      `[INTERNATIONAL BANK ACCOUNT REQUEST · Order ${orderNumber}]`,
      `Client: ${customerName}`,
      `WhatsApp/Phone: ${customerPhone}`,
      customerEmail ? `Email: ${customerEmail}` : null,
      `Country: ${country}`,
      `Items: ${itemsSummary}`,
      `Total: ৳${total.toLocaleString('en-IN')}`,
      paymentReference
        ? `Transfer Reference Provided: ${paymentReference}`
        : 'Client requested bank account details via WhatsApp / Email.',
    ]
      .filter(Boolean)
      .join('\n');

    batchStatements.push(
      env.DB.prepare(
        `INSERT INTO customer_messages (phone, customer_name, sender, message, is_read_by_admin, session_token)
         VALUES (?, ?, 'customer', ?, 0, ?)`,
      ).bind(customerPhone, customerName, autoMsg, INTERNAL_SESSION_TOKEN),
    );
  }
  const sessionId = typeof payload.session_id === 'string' ? payload.session_id.trim().slice(0, 80) : '';
  const uaHeader = request.headers.get('User-Agent') || '';
  const deviceType: 'mobile' | 'desktop' =
    payload.device_type === 'mobile' || payload.device_type === 'desktop'
      ? payload.device_type
      : /Mobile|Android|iPhone|iPad|iPod/i.test(uaHeader)
        ? 'mobile'
        : 'desktop';
  const normalizedPhoneDigits = formatWhatsAppIntlDigits(customerPhone);
  const leadConditions: string[] = [];
  const leadBinds: unknown[] = [];
  if (sessionId) {
    leadConditions.push('session_id = ?');
    leadBinds.push(sessionId);
  }
  if (customerPhone) {
    leadConditions.push('customer_phone = ?');
    leadBinds.push(customerPhone);
  }
  if (normalizedPhoneDigits && normalizedPhoneDigits !== customerPhone) {
    leadConditions.push('customer_phone = ?');
    leadBinds.push(normalizedPhoneDigits);
  }
  if (customerEmail) {
    leadConditions.push('LOWER(customer_email) = LOWER(?)');
    leadBinds.push(customerEmail);
  }
  if (leadConditions.length > 0) {
    batchStatements.push(
      env.DB.prepare(
        `UPDATE abandoned_leads
         SET status = 'Converted', order_number = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE status != 'Converted' AND (${leadConditions.join(' OR ')})`,
      ).bind(orderNumber, ...leadBinds),
    );
  }

  const firstEntry = resolvedItems[0];
  batchStatements.push(
    env.DB.prepare(
      `INSERT INTO analytics_events (
        session_id, event_type, event_id, product_id, product_slug, product_name,
        path, dwell_seconds, value, utm_source, utm_medium, utm_campaign, device_type
      ) VALUES (?, 'purchase', ?, ?, ?, ?, '/checkout', 0, ?, ?, ?, ?, ?)`,
    ).bind(
      sessionId || `order_${orderNumber}`,
      eventId,
      firstEntry?.product.id ?? null,
      firstEntry?.product.slug ?? '',
      firstEntry?.product.name ?? '',
      total,
      utmSource || 'direct',
      utmMedium || 'direct',
      utmCampaign,
      deviceType,
    ),
  );

  await env.DB.batch(batchStatements);

  await upsertCustomerRecord(env, {
    phone: customerPhone,
    name: customerName,
    email: customerEmail,
    address: shippingAddress,
    source: 'order',
  });

  if (customerEmail && env.BREVO_API_KEY) {
    ctx.waitUntil(
      sendOrderConfirmationEmail(env, {
        toEmail: customerEmail,
        customerName,
        orderNumber,
        total,
        paymentMethod,
        items: resolvedItems.map((entry) => ({
          name: entry.product.name,
          quantity: entry.quantity,
          lineTotal: entry.line_total,
        })),
      }),
    );
  }

  ctx.waitUntil(
    dispatchServerSideEvent(env, request, {
      eventName: 'Purchase',
      eventId,
      sessionId: sessionId || `order_${orderNumber}`,
      orderNumber,
      value: total,
      customerPhone,
      customerEmail,
      fbp: metaFbp,
      fbc: metaFbc,
      sourceUrl: 'https://manzoorbd.com/checkout',
      contentIds: resolvedItems.map((entry) => entry.product.slug),
      contentName: firstEntry?.product.name || orderNumber,
    }),
  );

  ctx.waitUntil(
    notifyAdminNewOrder(env, {
      orderNumber,
      customerName,
      customerPhone,
      customerEmail,
      deliveryZone,
      country,
      shippingAddress,
      paymentMethod,
      bkashTrxId: paymentMethod === 'bkash' ? bkashTrxId : '',
      paymentReference: paymentMethod === 'international' ? paymentReference : '',
      orderNote: [orderNote, attributionRef ? `[Source: ${attributionRef}]` : ''].filter(Boolean).join(' '),
      total,
      items: resolvedItems.map((entry) => ({
        name: entry.product.name,
        quantity: entry.quantity,
        lineTotal: entry.line_total,
      })),
      adminWhatsappNumber: brand?.whatsapp_number || DEFAULT_ADMIN_WHATSAPP,
    }),
  );

  return jsonResponse(
    {
      id: orderId,
      order_number: orderNumber,
      customer_name: customerName,
      customer_phone: customerPhone,
      delivery_zone: deliveryZone,
      country,
      shipping_address: shippingAddress,
      payment_method: paymentMethod,
      bkash_number: brand?.bkash_number ?? '01762049799',
      bkash_sender: paymentMethod === 'bkash' ? bkashSender : '',
      bkash_trx_id: paymentMethod === 'bkash' ? bkashTrxId : '',
      payment_reference: paymentMethod === 'international' ? paymentReference : '',
      payment_status: paymentStatus,
      status: 'pending',
      subtotal,
      delivery_charge: deliveryCharge,
      total,
      items: resolvedItems.map((entry) => ({
        product_slug: entry.product.slug,
        product_name: entry.product.name,
        product_image: entry.product.image,
        unit_price: entry.product.price,
        quantity: entry.quantity,
        line_total: entry.line_total,
      })),
    },
    201,
    request,
    env,
  );
}

async function handleTrackOrder(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const rawOrderNumber = (url.searchParams.get('order_number') ?? '').trim().toUpperCase();
  const normalizedPhone = normalizePhone(url.searchParams.get('phone') ?? '');

  if (!rawOrderNumber || rawOrderNumber.length < 6 || !isValidPhone(normalizedPhone)) {
    return jsonResponse(
      { detail: 'Please enter both your Order Number (e.g. MZ-...) and the phone number used at checkout.' },
      400,
      request,
      env,
      { 'Cache-Control': 'no-store' },
    );
  }

  const order = await env.DB.prepare('SELECT * FROM orders WHERE UPPER(order_number) = ? LIMIT 1')
    .bind(rawOrderNumber)
    .first<OrderRow>();

  if (!order || normalizePhone(order.customer_phone) !== normalizedPhone) {
    return jsonResponse(
      { detail: 'No matching order found for that Order Number and phone number.' },
      404,
      request,
      env,
      { 'Cache-Control': 'no-store' },
    );
  }

  const itemsRes = await env.DB.prepare(
    'SELECT product_slug, product_name, product_image, unit_price, quantity, line_total FROM order_items WHERE order_id = ? ORDER BY id ASC',
  )
    .bind(order.id)
    .all<{
      product_slug: string;
      product_name: string;
      product_image: string;
      unit_price: number;
      quantity: number;
      line_total: number;
    }>();

  return jsonResponse(
    {
      order_number: order.order_number,
      customer_name: order.customer_name,
      delivery_zone: order.delivery_zone,
      country: order.country,
      payment_method: order.payment_method,
      payment_status: order.payment_status,
      status: order.status,
      total: order.total,
      created_at: order.created_at,
      updated_at: order.updated_at,
      items: itemsRes.results ?? [],
    },
    200,
    request,
    env,
    { 'Cache-Control': 'no-store' },
  );
}

async function handleGetPublicChatbotConfig(request: Request, env: Env): Promise<Response> {
  const [settings, realProductCount] = await Promise.all([
    getChatbotSettings(env.DB),
    getRealProductCount(env.DB),
  ]);
  return jsonResponse(formatPublicChatbotConfig(env, settings, realProductCount), 200, request, env, {
    'Cache-Control': 'public, max-age=30, stale-while-revalidate=120',
  });
}

async function handleGetCustomerMessages(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const phone = normalizePhone(url.searchParams.get('phone') ?? '');
  const sessionToken = sanitizeSessionToken(url.searchParams.get('session_token'));
  if (!isValidPhone(phone)) {
    return jsonResponse({ detail: 'Enter a valid phone number to load your messages.' }, 400, request, env);
  }
  if (!sessionToken) {
    return jsonResponse({ detail: 'A valid chat session token is required.' }, 400, request, env);
  }

  const [result, threadState] = await Promise.all([
    env.DB.prepare(
      `SELECT id, phone, customer_name, sender, message, is_ai, needs_human, created_at
       FROM customer_messages
       WHERE phone = ? AND session_token = ?
       ORDER BY created_at ASC, id ASC
       LIMIT 200`,
    )
      .bind(phone, sessionToken)
      .all(),
    getThreadState(env.DB, phone),
  ]);

  return jsonResponse(
    {
      phone,
      messages: result.results ?? [],
      thread_state: {
        ai_paused: Boolean(threadState.ai_paused),
        needs_human: Boolean(threadState.needs_human),
      },
    },
    200,
    request,
    env,
    {
      'Cache-Control': 'no-store',
    },
  );
}

async function handleSendCustomerMessage(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const allowed = await checkRateLimit(request, env, 'chat', MESSAGE_LIMIT_PER_HOUR);
  if (!allowed) {
    return jsonResponse({ detail: 'Too many messages sent. Please wait a bit.' }, 429, request, env);
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ detail: 'Invalid JSON body.' }, 400, request, env);
  }

  const phone = normalizePhone(typeof payload.phone === 'string' ? payload.phone : '');
  const customerName = typeof payload.customer_name === 'string' ? payload.customer_name.trim().slice(0, 80) : '';
  const requestHuman = payload.request_human === true;
  const rawMessage = typeof payload.message === 'string' ? payload.message.trim() : '';
  const message = rawMessage || (requestHuman ? 'I would like to speak with a MANZOOR human team member.' : '');
  const internalOnly = payload.internal_only === true;
  const sessionToken = internalOnly ? INTERNAL_SESSION_TOKEN : sanitizeSessionToken(payload.session_token);

  if (!isValidPhone(phone)) {
    return jsonResponse({ detail: 'Please enter a valid mobile number (e.g. 017XXXXXXXX).' }, 400, request, env);
  }
  if (!sessionToken) {
    return jsonResponse({ detail: 'A valid chat session token is required.' }, 400, request, env);
  }
  if (!message || message.length > 2000) {
    return jsonResponse({ detail: 'Message must be between 1 and 2000 characters.' }, 400, request, env);
  }

  const insert = await env.DB.prepare(
    `INSERT INTO customer_messages (phone, customer_name, sender, message, is_read_by_admin, session_token, is_ai, needs_human)
     VALUES (?, ?, 'customer', ?, 0, ?, 0, ?)`,
  )
    .bind(phone, customerName, message, sessionToken, requestHuman ? 1 : 0)
    .run();

  const saved = await env.DB.prepare(
    'SELECT id, phone, customer_name, sender, message, is_ai, needs_human, created_at FROM customer_messages WHERE id = ?',
  )
    .bind(insert.meta.last_row_id)
    .first<Record<string, unknown>>();

  await upsertCustomerRecord(env, {
    phone,
    name: customerName,
    source: 'chat',
  });

  if (internalOnly) {
    return jsonResponse(saved, 201, request, env, { 'Cache-Control': 'no-store' });
  }

  const settings = await getChatbotSettings(env.DB);
  const botDisplayName = (settings.bot_name || DEFAULT_CHATBOT_SETTINGS.bot_name).trim().slice(0, 80);
  const waitMessage = (settings.handoff_message || DEFAULT_CHATBOT_SETTINGS.handoff_message).trim();

  // Direct customer request for a human specialist
  if (requestHuman) {
    await upsertThreadState(env.DB, phone, {
      ai_paused: 1,
      needs_human: 1,
      handoff_reason: 'Customer requested human support',
    });

    const botInsert = await env.DB.prepare(
      `INSERT INTO customer_messages (phone, customer_name, sender, message, is_read_by_admin, session_token, is_ai, needs_human)
       VALUES (?, ?, 'admin', ?, 1, ?, 1, 1)`,
    )
      .bind(phone, botDisplayName, waitMessage, sessionToken)
      .run();

    const botReply = await env.DB.prepare(
      'SELECT id, phone, customer_name, sender, message, is_ai, needs_human, created_at FROM customer_messages WHERE id = ?',
    )
      .bind(botInsert.meta.last_row_id)
      .first<Record<string, unknown>>();

    ctx.waitUntil(
      notifyAdminChatHandoff(env, {
        phone,
        customerName,
        customerMessage: message,
        reason: 'Customer requested human support',
      }),
    );

    return jsonResponse(
      { ...saved, reply: botReply ?? null, handoff: true, ai_paused: true },
      201,
      request,
      env,
      { 'Cache-Control': 'no-store' },
    );
  }

  const threadState = await getThreadState(env.DB, phone);
  const resolvedKey = resolveGeminiApiKey(env, settings);

  // Skip AI auto-reply if disabled, no API key set, or human already took over / waiting for human
  if (!settings.enabled || !resolvedKey.key || threadState.ai_paused) {
    return jsonResponse(
      {
        ...saved,
        reply: null,
        handoff: false,
        ai_paused: Boolean(threadState.ai_paused),
      },
      201,
      request,
      env,
      { 'Cache-Control': 'no-store' },
    );
  }

  const historyLimit = Math.min(Math.max(settings.max_history_messages || 10, 2), 30);
  const recentRows = await env.DB.prepare(
    `SELECT sender, message
     FROM (
       SELECT id, sender, message, created_at
       FROM customer_messages
       WHERE phone = ? AND session_token = ? AND id != ?
       ORDER BY created_at DESC, id DESC
       LIMIT ?
     )
     ORDER BY created_at ASC, id ASC`,
  )
    .bind(phone, sessionToken, insert.meta.last_row_id, historyLimit)
    .all<ChatbotHistoryItem>();

  const systemPrompt = await buildChatbotSystemPrompt(env.DB, settings, phone);
  const aiResult = await callGeminiChat({
    apiKey: resolvedKey.key,
    preferredModel: settings.gemini_model || env.GEMINI_MODEL || 'gemini-3.8-flash',
    systemPrompt,
    history: recentRows.results ?? [],
    userMessage: message,
    fallbackWaitMessage: waitMessage,
  });

  const replyText = (aiResult.text || waitMessage).trim().slice(0, 2000);
  const isHandoff = aiResult.handoff || !aiResult.ok;
  const handoffReason = isHandoff
    ? aiResult.handoffReason || (aiResult.ok ? 'Needs human specialist assistance' : 'AI service unavailable')
    : '';

  const botInsert = await env.DB.prepare(
    `INSERT INTO customer_messages (phone, customer_name, sender, message, is_read_by_admin, session_token, is_ai, needs_human)
     VALUES (?, ?, 'admin', ?, 1, ?, 1, ?)`,
  )
    .bind(phone, botDisplayName, replyText, sessionToken, isHandoff ? 1 : 0)
    .run();

  const botReply = await env.DB.prepare(
    'SELECT id, phone, customer_name, sender, message, is_ai, needs_human, created_at FROM customer_messages WHERE id = ?',
  )
    .bind(botInsert.meta.last_row_id)
    .first<Record<string, unknown>>();

  if (isHandoff) {
    await Promise.all([
      env.DB.prepare('UPDATE customer_messages SET needs_human = 1 WHERE id = ?')
        .bind(insert.meta.last_row_id)
        .run(),
      upsertThreadState(env.DB, phone, {
        ai_paused: 1,
        needs_human: 1,
        handoff_reason: handoffReason,
      }),
    ]);

    ctx.waitUntil(
      notifyAdminChatHandoff(env, {
        phone,
        customerName,
        customerMessage: message,
        reason: handoffReason,
      }),
    );
  }

  return jsonResponse(
    {
      ...saved,
      reply: botReply ?? null,
      handoff: isHandoff,
      ai_paused: isHandoff,
    },
    201,
    request,
    env,
    { 'Cache-Control': 'no-store' },
  );
}

async function handleCreateInquiry(request: Request, env: Env): Promise<Response> {
  const allowed = await checkRateLimit(request, env, 'inquiry', INQUIRY_LIMIT_PER_HOUR);
  if (!allowed) {
    return jsonResponse(
      { detail: 'Too many requests. Please try again in an hour.' },
      429,
      request,
      env,
    );
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ detail: 'Invalid JSON body.' }, 400, request, env);
  }

  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const email = typeof payload.email === 'string' ? payload.email.trim() : '';
  const phone = typeof payload.phone === 'string' ? payload.phone.trim() : '';
  const subject = typeof payload.subject === 'string' ? payload.subject.trim() : '';
  const message = typeof payload.message === 'string' ? payload.message.trim() : '';
  const website = typeof payload.website === 'string' ? payload.website.trim() : '';

  const errors: Record<string, string[]> = {};
  if (!name) errors.name = ['Please enter your name.'];
  else if (name.length > 100) errors.name = ['Name must be 100 characters or fewer.'];

  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    errors.email = ['Enter a valid email address.'];
  }

  if (phone.length > 32) errors.phone = ['Phone must be 32 characters or fewer.'];
  if (subject.length > 120) errors.subject = ['Subject must be 120 characters or fewer.'];

  if (message.length < 5) errors.message = ['Please enter a message of at least 5 characters.'];
  else if (message.length > 3000) errors.message = ['Message must be 3000 characters or fewer.'];

  if (Object.keys(errors).length > 0) {
    return jsonResponse(errors, 400, request, env);
  }

  if (!website) {
    await env.DB.prepare(
      `INSERT INTO contact_inquiries (name, email, phone, subject, message)
       VALUES (?, ?, ?, ?, ?)`,
    )
      .bind(name, email, phone, subject, message)
      .run();

    if (phone) {
      await upsertCustomerRecord(env, {
        phone,
        name,
        email,
        source: 'inquiry',
      });
    }
  }

  return jsonResponse(
    { detail: 'Thank you for reaching out. Our team will be in touch.' },
    201,
    request,
    env,
  );
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function handleServeMedia(request: Request, env: Env, rawKey: string): Promise<Response> {
  const key = sanitizeMediaKey(decodeURIComponent(rawKey));
  if (!key) {
    return jsonResponse({ detail: 'Invalid media key.' }, 400, request, env);
  }

  // Gate media uploaded for Exclusive jewelry products so logged-out visitors cannot reach images directly
  const mediaPattern = `%${key}%`;
  const exclusiveAsset = await env.DB.prepare(
    `SELECT 1 AS ok
     FROM products p
     JOIN categories c ON c.slug = p.category_slug
     WHERE (COALESCE(c.is_exclusive, 0) = 1 OR c.slug IN ('everyday-jewelry', 'jewelry'))
       AND (p.image LIKE ? OR p.gallery_json LIKE ?)
     LIMIT 1`,
  )
    .bind(mediaPattern, mediaPattern)
    .first<{ ok: number }>();

  if (exclusiveAsset) {
    const unlocked = await isExclusiveUnlocked(request, env);
    if (!unlocked) {
      return jsonResponse({ detail: 'Not found.' }, 404, request, env, {
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex, nofollow',
      });
    }
  }

  // 1. Serve from R2 when configured
  if (env.MEDIA_BUCKET) {
    if (request.method === 'HEAD') {
      const headObj = await env.MEDIA_BUCKET.head(key);
      if (headObj) {
        const headers = new Headers({ ...SECURITY_HEADERS, ...corsHeaders(request, env) });
        headObj.writeHttpMetadata(headers);
        headers.set('ETag', headObj.httpEtag);
        headers.set('Cache-Control', 'public, max-age=31536000, immutable');
        headers.set('Content-Length', String(headObj.size));
        return new Response(null, { status: 200, headers });
      }
    } else {
      const ifNoneMatch = request.headers.get('If-None-Match');
      const object = await env.MEDIA_BUCKET.get(key);
      if (object) {
        if (ifNoneMatch && ifNoneMatch === object.httpEtag) {
          return new Response(null, {
            status: 304,
            headers: {
              ETag: object.httpEtag,
              'Cache-Control': 'public, max-age=31536000, immutable',
              ...SECURITY_HEADERS,
              ...corsHeaders(request, env),
            },
          });
        }
        const headers = new Headers({ ...SECURITY_HEADERS, ...corsHeaders(request, env) });
        object.writeHttpMetadata(headers);
        if (!headers.get('Content-Type')) headers.set('Content-Type', inferContentType(key));
        headers.set('ETag', object.httpEtag);
        headers.set('Cache-Control', 'public, max-age=31536000, immutable');
        return new Response(object.body, { status: 200, headers });
      }
    }
  }

  // 2. Fallback: Serve uploaded media stored in D1 media_files
  const row = await env.DB.prepare(
    'SELECT key, content_type, size, data_base64, created_at FROM media_files WHERE key = ?',
  )
    .bind(key)
    .first<{ key: string; content_type: string; size: number; data_base64: string; created_at: string }>();

  if (!row) {
    return jsonResponse({ detail: 'Media object not found.' }, 404, request, env);
  }

  const etag = `"d1-${row.size}-${row.created_at}"`;
  if (request.headers.get('If-None-Match') === etag) {
    return new Response(null, {
      status: 304,
      headers: {
        ETag: etag,
        'Cache-Control': 'public, max-age=31536000, immutable',
        ...SECURITY_HEADERS,
        ...corsHeaders(request, env),
      },
    });
  }

  const headers = new Headers({
    'Content-Type': row.content_type || inferContentType(key),
    'Content-Length': String(row.size),
    ETag: etag,
    'Cache-Control': 'public, max-age=31536000, immutable',
    ...SECURITY_HEADERS,
    ...corsHeaders(request, env),
  });

  if (request.method === 'HEAD') {
    return new Response(null, { status: 200, headers });
  }

  const bytes = base64ToBytes(row.data_base64);
  return new Response(bytes, { status: 200, headers });
}

// ---------- Admin Handlers ----------

async function handleAdminStats(request: Request, env: Env): Promise<Response> {
  const [
    orderSummary,
    catalogSummary,
    commSummary,
    productSales,
    dailySales,
    recentOrders,
    channelSales,
  ] = await Promise.all([
    env.DB.prepare(
      `SELECT
        COUNT(*) AS total_orders,
        COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total ELSE 0 END), 0) AS total_revenue,
        COALESCE(SUM(CASE WHEN status != 'cancelled' AND (payment_status = 'verified' OR status = 'delivered') THEN total ELSE 0 END), 0) AS confirmed_revenue,
        COALESCE(SUM(CASE WHEN status != 'cancelled' AND payment_status != 'verified' AND status != 'delivered' THEN total ELSE 0 END), 0) AS pending_revenue,
        COALESCE(SUM(CASE WHEN status != 'cancelled' AND payment_method = 'cod' THEN total ELSE 0 END), 0) AS cod_revenue,
        COALESCE(SUM(CASE WHEN status != 'cancelled' AND payment_method = 'bkash' THEN total ELSE 0 END), 0) AS bkash_revenue,
        COALESCE(SUM(CASE WHEN status != 'cancelled' AND payment_method = 'international' THEN total ELSE 0 END), 0) AS international_revenue,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_orders,
        SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) AS confirmed_orders,
        SUM(CASE WHEN status = 'processing' THEN 1 ELSE 0 END) AS processing_orders,
        SUM(CASE WHEN status = 'shipped' THEN 1 ELSE 0 END) AS shipped_orders,
        SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) AS delivered_orders,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_orders,
        SUM(CASE WHEN payment_method = 'bkash' AND payment_status = 'pending_verification' AND status != 'cancelled' THEN 1 ELSE 0 END) AS bkash_pending_verification
       FROM orders`,
    ).first<Record<string, number>>(),
    env.DB.prepare(
      `SELECT
        (SELECT COUNT(*) FROM categories) AS total_categories,
        COUNT(*) AS total_products,
        SUM(CASE WHEN is_published = 1 THEN 1 ELSE 0 END) AS published_products,
        SUM(CASE WHEN stock > 0 AND stock <= 5 THEN 1 ELSE 0 END) AS low_stock_count,
        SUM(CASE WHEN stock = 0 THEN 1 ELSE 0 END) AS out_of_stock_count,
        COALESCE(SUM(stock), 0) AS total_inventory_units
       FROM products`,
    ).first<Record<string, number>>(),
    env.DB.prepare(
      `SELECT
        (SELECT COUNT(*) FROM customer_messages WHERE sender = 'customer' AND is_read_by_admin = 0) AS unread_messages,
        (SELECT COUNT(DISTINCT phone) FROM customer_messages) AS total_conversations,
        (SELECT COUNT(*) FROM chat_thread_state WHERE needs_human = 1) AS handoff_conversations,
        (SELECT COUNT(*) FROM contact_inquiries WHERE status = 'new') AS new_inquiries`,
    ).first<Record<string, number>>(),
    env.DB.prepare(
      `SELECT
        p.slug AS product_slug,
        p.name AS product_name,
        p.category_slug,
        p.price,
        p.stock,
        COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN oi.quantity ELSE 0 END), 0) AS units_sold,
        COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN oi.line_total ELSE 0 END), 0) AS revenue
       FROM products p
       LEFT JOIN order_items oi ON oi.product_slug = p.slug
       LEFT JOIN orders o ON o.id = oi.order_id
       GROUP BY p.id
       ORDER BY revenue DESC, units_sold DESC, p.sort_order ASC`,
    ).all(),
    env.DB.prepare(
      `SELECT
        substr(created_at, 1, 10) AS day,
        COUNT(*) AS orders_count,
        COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total ELSE 0 END), 0) AS revenue
       FROM orders
       GROUP BY substr(created_at, 1, 10)
       ORDER BY day DESC
       LIMIT 14`,
    ).all(),
    env.DB.prepare(
      `SELECT id, order_number, customer_name, customer_phone, payment_method, bkash_trx_id,
              payment_status, status, total, utm_source, attribution_ref, created_at
       FROM orders
       ORDER BY created_at DESC
       LIMIT 8`,
    ).all(),
    env.DB.prepare(
      `SELECT
        COALESCE(NULLIF(utm_source, ''), 'direct') AS channel,
        COALESCE(NULLIF(utm_medium, ''), 'direct') AS medium,
        COUNT(*) AS orders_count,
        COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total ELSE 0 END), 0) AS revenue
       FROM orders
       GROUP BY channel, medium
       ORDER BY revenue DESC, orders_count DESC
       LIMIT 12`,
    ).all(),
  ]);

  const activeOrders = (orderSummary?.total_orders ?? 0) - (orderSummary?.cancelled_orders ?? 0);
  const totalRevenue = orderSummary?.total_revenue ?? 0;

  return jsonResponse(
    {
      revenue: {
        total: totalRevenue,
        confirmed: orderSummary?.confirmed_revenue ?? 0,
        pending: orderSummary?.pending_revenue ?? 0,
        cod: orderSummary?.cod_revenue ?? 0,
        bkash: orderSummary?.bkash_revenue ?? 0,
        international: orderSummary?.international_revenue ?? 0,
        average_order_value: activeOrders > 0 ? Math.round(totalRevenue / activeOrders) : 0,
      },
      orders: {
        total: orderSummary?.total_orders ?? 0,
        pending: orderSummary?.pending_orders ?? 0,
        confirmed: orderSummary?.confirmed_orders ?? 0,
        processing: orderSummary?.processing_orders ?? 0,
        shipped: orderSummary?.shipped_orders ?? 0,
        delivered: orderSummary?.delivered_orders ?? 0,
        cancelled: orderSummary?.cancelled_orders ?? 0,
        bkash_pending_verification: orderSummary?.bkash_pending_verification ?? 0,
      },
      catalog: {
        total_categories: catalogSummary?.total_categories ?? 0,
        total_products: catalogSummary?.total_products ?? 0,
        published_products: catalogSummary?.published_products ?? 0,
        low_stock_count: catalogSummary?.low_stock_count ?? 0,
        out_of_stock_count: catalogSummary?.out_of_stock_count ?? 0,
        total_inventory_units: catalogSummary?.total_inventory_units ?? 0,
      },
      communications: {
        unread_messages: commSummary?.unread_messages ?? 0,
        total_conversations: commSummary?.total_conversations ?? 0,
        handoff_conversations: commSummary?.handoff_conversations ?? 0,
        new_inquiries: commSummary?.new_inquiries ?? 0,
      },
      channel_sales: channelSales.results ?? [],
      product_sales: productSales.results ?? [],
      daily_sales: (dailySales.results ?? []).reverse(),
      recent_orders: recentOrders.results ?? [],
    },
    200,
    request,
    env,
  );
}

async function handleAdminUpdateBrand(request: Request, env: Env): Promise<Response> {
  let payload: Record<string, unknown>;
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ detail: 'Invalid JSON body.' }, 400, request, env);
  }

  const stringFields = [
    'announcement',
    'bangla_tagline',
    'hero_eyebrow',
    'hero_title',
    'hero_accent',
    'hero_description',
    'hero_image',
    'hero_image_alt',
    'collection_eyebrow',
    'collection_heading',
    'collection_description',
    'story_eyebrow',
    'story_heading',
    'story_body',
    'story_image',
    'story_image_alt',
    'contact_heading',
    'contact_description',
    'contact_email',
    'contact_phone',
    'bkash_number',
    'whatsapp_number',
    'instagram_url',
    'facebook_url',
    'studio_address',
    'international_payment_info',
  ] as const;

  const updates: string[] = [];
  const values: unknown[] = [];

  for (const field of stringFields) {
    if (field in payload && typeof payload[field] === 'string') {
      const value = payload[field].trim();
      if ((field === 'hero_image' || field === 'story_image') && !isValidImageReference(value)) {
        return jsonResponse(
          { [field]: ['Use /images/..., /media/..., or a secure https:// image URL.'] },
          400,
          request,
          env,
        );
      }
      if (field === 'contact_email' && value && !EMAIL_RE.test(value)) {
        return jsonResponse({ contact_email: ['Enter a valid email address.'] }, 400, request, env);
      }
      updates.push(`${field} = ?`);
      values.push(value);
    }
  }

  for (const numField of ['delivery_inside_dhaka', 'delivery_outside_dhaka'] as const) {
    if (numField in payload && typeof payload[numField] === 'number' && payload[numField] >= 0) {
      updates.push(`${numField} = ?`);
      values.push(Math.floor(payload[numField]));
    }
  }

  if (updates.length === 0) {
    return jsonResponse({ detail: 'No editable fields provided.' }, 400, request, env);
  }

  updates.push(`updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`);
  await env.DB.prepare(`UPDATE brand_content SET ${updates.join(', ')} WHERE key = 'home'`)
    .bind(...values)
    .run();

  return handleGetBrand(request, env, true);
}

async function handleAdminCategories(request: Request, env: Env, slugParam?: string): Promise<Response> {
  if (request.method === 'GET') {
    const result = await env.DB.prepare(
      `SELECT c.*, COUNT(p.id) AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_slug = c.slug
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.id ASC`,
    ).all<CategoryRow>();
    return jsonResponse((result.results ?? []).map(formatCategory), 200, request, env);
  }

  if (request.method === 'DELETE' && slugParam) {
    const countRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM products WHERE category_slug = ?')
      .bind(slugParam)
      .first<{ cnt: number }>();
    if ((countRow?.cnt ?? 0) > 0) {
      return jsonResponse(
        { detail: 'Move or delete products in this category before deleting it.' },
        409,
        request,
        env,
      );
    }
    await env.DB.prepare('DELETE FROM categories WHERE slug = ?').bind(slugParam).run();
    return jsonResponse({ detail: 'Deleted.', slug: slugParam }, 200, request, env);
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ detail: 'Invalid JSON body.' }, 400, request, env);
  }

  if (request.method === 'POST') {
    const slug = typeof payload.slug === 'string' ? payload.slug.trim().toLowerCase() : '';
    const number = typeof payload.number === 'string' ? payload.number.trim() : '01';
    const name = typeof payload.name === 'string' ? payload.name.trim() : '';
    const note = typeof payload.note === 'string' ? payload.note.trim() : '';
    const description = typeof payload.description === 'string' ? payload.description.trim() : '';
    const image = typeof payload.image === 'string' ? payload.image.trim() : '';
    const imageAlt = typeof payload.image_alt === 'string' ? payload.image_alt.trim() : name;
    const sortOrder = typeof payload.sort_order === 'number' && payload.sort_order >= 0 ? Math.floor(payload.sort_order) : 0;
    const isPublished = payload.is_published === false ? 0 : 1;

    if (!SLUG_RE.test(slug) || slug === 'all' || !name || !isValidImageReference(image)) {
      return jsonResponse(
        { detail: 'Provide valid slug (lowercase letters, numbers, hyphens; "all" is reserved), name, and image path/URL.' },
        400,
        request,
        env,
      );
    }

    try {
      await env.DB.prepare(
        `INSERT INTO categories (slug, number, name, note, description, image, image_alt, sort_order, is_published)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
        .bind(slug, number, name, note, description, image, imageAlt, sortOrder, isPublished)
        .run();
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        return jsonResponse({ detail: `Category slug "${slug}" already exists.` }, 409, request, env);
      }
      throw error;
    }

    const created = await env.DB.prepare('SELECT * FROM categories WHERE slug = ?').bind(slug).first<CategoryRow>();
    return jsonResponse(created ? formatCategory(created) : { slug }, 201, request, env);
  }

  if (request.method === 'PUT' && slugParam) {
    const updates: string[] = [];
    const values: unknown[] = [];

    if (typeof payload.slug === 'string' && payload.slug.trim().toLowerCase() !== slugParam) {
      const nextSlug = payload.slug.trim().toLowerCase();
      if (!SLUG_RE.test(nextSlug) || nextSlug === 'all') {
        return jsonResponse({ detail: 'Invalid or reserved slug format.' }, 400, request, env);
      }
      updates.push('slug = ?');
      values.push(nextSlug);
    }
    for (const field of ['number', 'name', 'note', 'description', 'image', 'image_alt'] as const) {
      if (typeof payload[field] === 'string') {
        const val = payload[field].trim();
        if (field === 'image' && !isValidImageReference(val)) {
          return jsonResponse({ image: ['Invalid image path or URL.'] }, 400, request, env);
        }
        updates.push(`${field} = ?`);
        values.push(val);
      }
    }
    if (typeof payload.sort_order === 'number' && payload.sort_order >= 0) {
      updates.push('sort_order = ?');
      values.push(Math.floor(payload.sort_order));
    }
    if (typeof payload.is_published === 'boolean') {
      updates.push('is_published = ?');
      values.push(payload.is_published ? 1 : 0);
    }

    if (!updates.length) return jsonResponse({ detail: 'No fields to update.' }, 400, request, env);

    values.push(slugParam);
    try {
      await env.DB.prepare(`UPDATE categories SET ${updates.join(', ')} WHERE slug = ?`)
        .bind(...values)
        .run();
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        return jsonResponse({ detail: 'A category with that slug already exists.' }, 409, request, env);
      }
      throw error;
    }

    const lookupSlug = typeof payload.slug === 'string' ? payload.slug.trim().toLowerCase() : slugParam;
    const updated = await env.DB.prepare('SELECT * FROM categories WHERE slug = ?').bind(lookupSlug).first<CategoryRow>();
    if (!updated) return jsonResponse({ detail: 'Category not found.' }, 404, request, env);
    return jsonResponse(formatCategory(updated), 200, request, env);
  }

  return jsonResponse({ detail: 'Method not allowed.' }, 405, request, env);
}

async function handleAdminProducts(request: Request, env: Env, slugParam?: string): Promise<Response> {
  if (request.method === 'GET') {
    const result = await env.DB.prepare(
      `SELECT p.*, c.name AS category_name
       FROM products p
       LEFT JOIN categories c ON c.slug = p.category_slug
       ORDER BY p.sort_order ASC, p.id ASC`,
    ).all<ProductRow>();
    return jsonResponse((result.results ?? []).map(formatProduct), 200, request, env);
  }

  if (request.method === 'DELETE' && slugParam) {
    await env.DB.prepare('DELETE FROM products WHERE slug = ?').bind(slugParam).run();
    return jsonResponse({ detail: 'Deleted.', slug: slugParam }, 200, request, env);
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ detail: 'Invalid JSON body.' }, 400, request, env);
  }

  if (request.method === 'POST') {
    const slug = typeof payload.slug === 'string' ? payload.slug.trim().toLowerCase() : '';
    const sku = typeof payload.sku === 'string' ? payload.sku.trim().toUpperCase() : `MNZ-${Date.now().toString().slice(-6)}`;
    const categorySlug = typeof payload.category_slug === 'string' ? payload.category_slug.trim().toLowerCase() : '';
    const name = typeof payload.name === 'string' ? payload.name.trim() : '';
    const subtitle = typeof payload.subtitle === 'string' ? payload.subtitle.trim() : '';
    const description = typeof payload.description === 'string' ? payload.description.trim() : '';
    const material = typeof payload.material === 'string' ? payload.material.trim() : '';
    const dimensions = typeof payload.dimensions === 'string' ? payload.dimensions.trim() : '';
    const price = typeof payload.price === 'number' && payload.price >= 0 ? Math.floor(payload.price) : -1;
    // Luxury pricing policy: no discount slash-outs
    const compareAtPrice = null;
    const stock = typeof payload.stock === 'number' && payload.stock >= 0 ? Math.floor(payload.stock) : 0;
    const image = typeof payload.image === 'string' ? payload.image.trim() : '';
    const imageAlt = typeof payload.image_alt === 'string' ? payload.image_alt.trim() : name;
    const gallery = Array.isArray(payload.gallery)
      ? payload.gallery.filter((item): item is string => typeof item === 'string' && isValidImageReference(item))
      : [image];
    const isFeatured = payload.is_featured === true ? 1 : 0;
    const isPublished = payload.is_published === false ? 0 : 1;
    const sortOrder = typeof payload.sort_order === 'number' && payload.sort_order >= 0 ? Math.floor(payload.sort_order) : 0;

    if (!SLUG_RE.test(slug) || !categorySlug || categorySlug === 'all' || !SLUG_RE.test(categorySlug) || !name || price < 0 || !isValidImageReference(image)) {
      return jsonResponse(
        { detail: 'Provide valid slug, category_slug, name, price, and image (/images/..., /media/..., or https://...).' },
        400,
        request,
        env,
      );
    }

    const existingCategory = await env.DB.prepare('SELECT slug FROM categories WHERE slug = ?')
      .bind(categorySlug)
      .first<{ slug: string }>();
    if (!existingCategory) {
      return jsonResponse({ detail: `Category "${categorySlug}" does not exist. Select a valid category.` }, 400, request, env);
    }

    const frames360 = Array.isArray(payload.frames_360)
      ? payload.frames_360
          .filter((item): item is string => typeof item === 'string' && isValidImageReference(item))
          .slice(0, 120)
      : [];
    const perspectiveImages =
      payload.perspective_images && typeof payload.perspective_images === 'object' && !Array.isArray(payload.perspective_images)
        ? parsePerspectiveImages(JSON.stringify(payload.perspective_images))
        : {};
    const model3dUrl = typeof payload.model_3d_url === 'string' ? payload.model_3d_url.trim() : '';
    if (model3dUrl && !isValidModel3dReference(model3dUrl)) {
      return jsonResponse({ detail: 'model_3d_url must be a valid .glb or .gltf path or URL.' }, 400, request, env);
    }

    const imageCategoryError = validateCategoryImages(categorySlug, [image, ...gallery]);
    if (imageCategoryError) {
      return jsonResponse({ detail: imageCategoryError }, 400, request, env);
    }

    try {
      await env.DB.prepare(
        `INSERT INTO products (
          slug, sku, category_slug, name, subtitle, description, material, dimensions,
          price, compare_at_price, stock, image, image_alt, gallery_json,
          frames_360_json, perspective_images_json, model_3d_url,
          is_featured, is_published, sort_order, is_real_product
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      )
        .bind(
          slug,
          sku,
          categorySlug,
          name,
          subtitle,
          description,
          material,
          dimensions,
          price,
          compareAtPrice,
          stock,
          image,
          imageAlt,
          JSON.stringify(gallery.length ? gallery : [image]),
          JSON.stringify(frames360),
          JSON.stringify(perspectiveImages),
          model3dUrl,
          isFeatured,
          isPublished,
          sortOrder,
        )
        .run();
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        return jsonResponse({ detail: 'Duplicate product slug/SKU or unknown category.' }, 409, request, env);
      }
      throw error;
    }

    const created = await env.DB.prepare(
      'SELECT p.*, c.name AS category_name FROM products p LEFT JOIN categories c ON c.slug = p.category_slug WHERE p.slug = ?',
    )
      .bind(slug)
      .first<ProductRow>();
    return jsonResponse(created ? formatProduct(created) : { slug }, 201, request, env);
  }

  if (request.method === 'PUT' && slugParam) {
    const existingProduct = await env.DB.prepare('SELECT category_slug, image, gallery_json FROM products WHERE slug = ?')
      .bind(slugParam)
      .first<{ category_slug: string; image: string; gallery_json: string }>();
    if (!existingProduct) {
      return jsonResponse({ detail: 'Product not found.' }, 404, request, env);
    }

    const updates: string[] = [];
    const values: unknown[] = [];
    let effectiveCategory = existingProduct.category_slug;
    let effectiveImage = existingProduct.image;
    let effectiveGallery = parseGallery(existingProduct.gallery_json, existingProduct.image);

    for (const field of ['sku', 'category_slug', 'name', 'subtitle', 'description', 'material', 'dimensions', 'image', 'image_alt'] as const) {
      if (typeof payload[field] === 'string') {
        const val = payload[field].trim();
        if (field === 'image') {
          if (!isValidImageReference(val)) {
            return jsonResponse({ image: ['Invalid image path or URL.'] }, 400, request, env);
          }
          effectiveImage = val;
        }
        if (field === 'category_slug') {
          const normalizedCat = val.toLowerCase();
          if (!normalizedCat || normalizedCat === 'all' || !SLUG_RE.test(normalizedCat)) {
            return jsonResponse({ detail: 'Please select a valid category.' }, 400, request, env);
          }
          const existingCat = await env.DB.prepare('SELECT slug FROM categories WHERE slug = ?')
            .bind(normalizedCat)
            .first<{ slug: string }>();
          if (!existingCat) {
            return jsonResponse({ detail: `Category "${normalizedCat}" does not exist.` }, 400, request, env);
          }
          effectiveCategory = normalizedCat;
          updates.push('category_slug = ?');
          values.push(normalizedCat);
          continue;
        }
        updates.push(`${field} = ?`);
        values.push(field === 'sku' ? val.toUpperCase() : val);
      }
    }
    if (typeof payload.price === 'number' && payload.price >= 0) {
      updates.push('price = ?');
      values.push(Math.floor(payload.price));
    }
    if ('compare_at_price' in payload) {
      // Luxury pricing policy: clear any legacy compare-at price
      updates.push('compare_at_price = ?');
      values.push(null);
    }
    if (typeof payload.stock === 'number' && payload.stock >= 0) {
      updates.push('stock = ?');
      values.push(Math.floor(payload.stock));
    }
    if (typeof payload.sort_order === 'number' && payload.sort_order >= 0) {
      updates.push('sort_order = ?');
      values.push(Math.floor(payload.sort_order));
    }
    if (typeof payload.is_featured === 'boolean') {
      updates.push('is_featured = ?');
      values.push(payload.is_featured ? 1 : 0);
    }
    if (typeof payload.is_published === 'boolean') {
      updates.push('is_published = ?');
      values.push(payload.is_published ? 1 : 0);
    }
    if (Array.isArray(payload.gallery)) {
      const valid = payload.gallery.filter((item): item is string => typeof item === 'string' && isValidImageReference(item));
      effectiveGallery = valid;
      updates.push('gallery_json = ?');
      values.push(JSON.stringify(valid));
    }
    if (Array.isArray(payload.frames_360)) {
      const validFrames = payload.frames_360
        .filter((item): item is string => typeof item === 'string' && isValidImageReference(item))
        .slice(0, 120);
      updates.push('frames_360_json = ?');
      values.push(JSON.stringify(validFrames));
    }
    if (payload.perspective_images && typeof payload.perspective_images === 'object' && !Array.isArray(payload.perspective_images)) {
      const validPerspectives = parsePerspectiveImages(JSON.stringify(payload.perspective_images));
      updates.push('perspective_images_json = ?');
      values.push(JSON.stringify(validPerspectives));
    }
    if (typeof payload.model_3d_url === 'string' || payload.model_3d_url === null) {
      const nextModelUrl = typeof payload.model_3d_url === 'string' ? payload.model_3d_url.trim() : '';
      if (nextModelUrl && !isValidModel3dReference(nextModelUrl)) {
        return jsonResponse({ detail: 'model_3d_url must be a valid .glb or .gltf path or URL.' }, 400, request, env);
      }
      updates.push('model_3d_url = ?');
      values.push(nextModelUrl);
    }

    const imageCategoryError = validateCategoryImages(effectiveCategory, [effectiveImage, ...effectiveGallery]);
    if (imageCategoryError) {
      return jsonResponse({ detail: imageCategoryError }, 400, request, env);
    }

    if (!updates.length) return jsonResponse({ detail: 'No fields to update.' }, 400, request, env);

    updates.push(`updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`);
    values.push(slugParam);

    try {
      await env.DB.prepare(`UPDATE products SET ${updates.join(', ')} WHERE slug = ?`)
        .bind(...values)
        .run();
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        return jsonResponse({ detail: 'Duplicate SKU or invalid category.' }, 409, request, env);
      }
      throw error;
    }

    const updated = await env.DB.prepare(
      'SELECT p.*, c.name AS category_name FROM products p LEFT JOIN categories c ON c.slug = p.category_slug WHERE p.slug = ?',
    )
      .bind(slugParam)
      .first<ProductRow>();
    if (!updated) return jsonResponse({ detail: 'Product not found.' }, 404, request, env);
    return jsonResponse(formatProduct(updated), 200, request, env);
  }

  return jsonResponse({ detail: 'Method not allowed.' }, 405, request, env);
}

async function handleAdminOrders(request: Request, env: Env, idParam?: string): Promise<Response> {
  if (request.method === 'GET') {
    const ordersResult = await env.DB.prepare(
      'SELECT * FROM orders ORDER BY created_at DESC LIMIT 200',
    ).all<OrderRow>();
    const itemsResult = await env.DB.prepare(
      'SELECT * FROM order_items ORDER BY id ASC',
    ).all<OrderItemRow>();

    const itemsByOrder = new Map<number, OrderItemRow[]>();
    for (const item of itemsResult.results ?? []) {
      const list = itemsByOrder.get(item.order_id) ?? [];
      list.push(item);
      itemsByOrder.set(item.order_id, list);
    }

    const combined = (ordersResult.results ?? []).map((order) => ({
      ...order,
      items: itemsByOrder.get(order.id) ?? [],
    }));
    return jsonResponse(combined, 200, request, env);
  }

  if (request.method === 'PATCH' && idParam) {
    const orderId = Number(idParam);
    const existing = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first<OrderRow>();
    if (!existing) return jsonResponse({ detail: 'Order not found.' }, 404, request, env);

    let payload: Record<string, unknown>;
    try {
      payload = (await request.json()) as Record<string, unknown>;
    } catch {
      return jsonResponse({ detail: 'Invalid JSON body.' }, 400, request, env);
    }

    const updates: string[] = [];
    const values: unknown[] = [];
    let nextStatus = existing.status;

    if (typeof payload.status === 'string') {
      const s = payload.status.trim();
      if (!ORDER_STATUSES.has(s)) {
        return jsonResponse({ detail: 'Invalid order status.' }, 400, request, env);
      }
      nextStatus = s as OrderRow['status'];
      updates.push('status = ?');
      values.push(s);
    }
    if (typeof payload.payment_status === 'string') {
      const ps = payload.payment_status.trim();
      if (!PAYMENT_STATUSES.has(ps)) {
        return jsonResponse({ detail: 'Invalid payment status.' }, 400, request, env);
      }
      updates.push('payment_status = ?');
      values.push(ps);
    }

    if (!updates.length) return jsonResponse({ detail: 'No fields to update.' }, 400, request, env);
    updates.push(`updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`);
    values.push(orderId);

    await env.DB.prepare(`UPDATE orders SET ${updates.join(', ')} WHERE id = ?`).bind(...values).run();

    // Restore stock if order transitions to cancelled
    if (existing.status !== 'cancelled' && nextStatus === 'cancelled') {
      const orderItems = await env.DB.prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?')
        .bind(orderId)
        .all<{ product_id: number | null; quantity: number }>();
      const restore = (orderItems.results ?? [])
        .filter((it) => it.product_id !== null)
        .map((it) =>
          env.DB.prepare('UPDATE products SET stock = stock + ? WHERE id = ?').bind(it.quantity, it.product_id),
        );
      if (restore.length) await env.DB.batch(restore);
    }

    const updated = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first<OrderRow>();
    const items = await env.DB.prepare('SELECT * FROM order_items WHERE order_id = ?').bind(orderId).all<OrderItemRow>();
    return jsonResponse({ ...updated, items: items.results ?? [] }, 200, request, env);
  }

  return jsonResponse({ detail: 'Method not allowed.' }, 405, request, env);
}

async function handleAdminMessages(request: Request, env: Env, phoneParam?: string): Promise<Response> {
  if (request.method === 'GET' && !phoneParam) {
    const result = await env.DB.prepare(
      `SELECT
        cm.phone,
        MAX(CASE WHEN cm.sender = 'customer' AND cm.customer_name != '' THEN cm.customer_name ELSE NULL END) AS customer_name,
        COUNT(*) AS message_count,
        SUM(CASE WHEN cm.sender = 'customer' AND cm.is_read_by_admin = 0 THEN 1 ELSE 0 END) AS unread_count,
        MAX(cm.created_at) AS last_at,
        (SELECT message FROM customer_messages cm2 WHERE cm2.phone = cm.phone ORDER BY cm2.created_at DESC, cm2.id DESC LIMIT 1) AS last_message,
        (SELECT sender FROM customer_messages cm2 WHERE cm2.phone = cm.phone ORDER BY cm2.created_at DESC, cm2.id DESC LIMIT 1) AS last_sender,
        (SELECT is_ai FROM customer_messages cm2 WHERE cm2.phone = cm.phone ORDER BY cm2.created_at DESC, cm2.id DESC LIMIT 1) AS last_is_ai,
        COALESCE(ts.ai_paused, 0) AS ai_paused,
        COALESCE(ts.needs_human, 0) AS needs_human,
        COALESCE(ts.handoff_reason, '') AS handoff_reason
       FROM customer_messages cm
       LEFT JOIN chat_thread_state ts ON ts.phone = cm.phone
       GROUP BY cm.phone
       ORDER BY COALESCE(ts.needs_human, 0) DESC, last_at DESC`,
    ).all();
    return jsonResponse(result.results ?? [], 200, request, env);
  }

  if (request.method === 'GET' && phoneParam) {
    const phone = normalizePhone(phoneParam);
    await env.DB.prepare(
      `UPDATE customer_messages SET is_read_by_admin = 1 WHERE phone = ? AND sender = 'customer' AND is_read_by_admin = 0`,
    )
      .bind(phone)
      .run();

    const [result, threadState] = await Promise.all([
      env.DB.prepare(
        `SELECT id, phone, customer_name, sender, message, is_read_by_admin, is_ai, needs_human, created_at
         FROM customer_messages
         WHERE phone = ?
         ORDER BY created_at ASC, id ASC`,
      )
        .bind(phone)
        .all(),
      getThreadState(env.DB, phone),
    ]);
    return jsonResponse(
      {
        phone,
        messages: result.results ?? [],
        thread_state: {
          ai_paused: Boolean(threadState.ai_paused),
          needs_human: Boolean(threadState.needs_human),
          handoff_reason: threadState.handoff_reason || '',
        },
      },
      200,
      request,
      env,
    );
  }

  if (request.method === 'POST') {
    let payload: Record<string, unknown>;
    try {
      payload = (await request.json()) as Record<string, unknown>;
    } catch {
      return jsonResponse({ detail: 'Invalid JSON body.' }, 400, request, env);
    }
    const phone = normalizePhone(typeof payload.phone === 'string' ? payload.phone : '');
    const message = typeof payload.message === 'string' ? payload.message.trim() : '';
    if (!isValidPhone(phone) || !message || message.length > 2000) {
      return jsonResponse({ detail: 'Provide a valid phone and reply message.' }, 400, request, env);
    }

    const [latestSession, settings, currentState] = await Promise.all([
      env.DB.prepare(
        `SELECT session_token
         FROM customer_messages
         WHERE phone = ? AND sender = 'customer' AND session_token != '' AND session_token != ?
         ORDER BY created_at DESC, id DESC
         LIMIT 1`,
      )
        .bind(phone, INTERNAL_SESSION_TOKEN)
        .first<{ session_token: string }>(),
      getChatbotSettings(env.DB),
      getThreadState(env.DB, phone),
    ]);

    const replySessionToken = latestSession?.session_token ?? INTERNAL_SESSION_TOKEN;

    const insert = await env.DB.prepare(
      `INSERT INTO customer_messages (phone, customer_name, sender, message, is_read_by_admin, session_token, is_ai, needs_human)
       VALUES (?, 'MANZOOR Concierge', 'admin', ?, 1, ?, 0, 0)`,
    )
      .bind(phone, message, replySessionToken)
      .run();

    // Human replied: clear needs_human alert and pause AI if configured so human stays in control
    const nextAiPaused = settings.auto_pause_on_admin_reply ? 1 : currentState.ai_paused;
    await upsertThreadState(env.DB, phone, {
      ai_paused: nextAiPaused,
      needs_human: 0,
      handoff_reason: '',
    });

    const saved = await env.DB.prepare('SELECT * FROM customer_messages WHERE id = ?')
      .bind(insert.meta.last_row_id)
      .first();
    return jsonResponse(saved, 201, request, env);
  }

  return jsonResponse({ detail: 'Method not allowed.' }, 405, request, env);
}

async function handleAdminThreadState(request: Request, env: Env, phoneParam: string): Promise<Response> {
  if (request.method !== 'PATCH' && request.method !== 'PUT') {
    return jsonResponse({ detail: 'Method not allowed.' }, 405, request, env);
  }
  const phone = normalizePhone(phoneParam);
  if (!isValidPhone(phone)) {
    return jsonResponse({ detail: 'Invalid phone number.' }, 400, request, env);
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ detail: 'Invalid JSON body.' }, 400, request, env);
  }

  const current = await getThreadState(env.DB, phone);
  const aiPaused = typeof payload.ai_paused === 'boolean' ? (payload.ai_paused ? 1 : 0) : current.ai_paused;
  const needsHuman = typeof payload.needs_human === 'boolean' ? (payload.needs_human ? 1 : 0) : current.needs_human;
  const handoffReason =
    typeof payload.handoff_reason === 'string'
      ? payload.handoff_reason
      : needsHuman
        ? current.handoff_reason
        : '';

  const updated = await upsertThreadState(env.DB, phone, {
    ai_paused: aiPaused,
    needs_human: needsHuman,
    handoff_reason: handoffReason,
  });

  return jsonResponse(
    {
      phone,
      ai_paused: Boolean(updated.ai_paused),
      needs_human: Boolean(updated.needs_human),
      handoff_reason: updated.handoff_reason || '',
    },
    200,
    request,
    env,
  );
}

async function handleAdminChatbotSettings(request: Request, env: Env): Promise<Response> {
  if (request.method === 'GET') {
    const [settings, realProductCount] = await Promise.all([
      getChatbotSettings(env.DB),
      getRealProductCount(env.DB),
    ]);
    return jsonResponse(formatAdminChatbotResponse(env, settings, realProductCount), 200, request, env, {
      'Cache-Control': 'no-store',
    });
  }

  if (request.method === 'PUT' || request.method === 'PATCH') {
    let payload: Record<string, unknown>;
    try {
      payload = (await request.json()) as Record<string, unknown>;
    } catch {
      return jsonResponse({ detail: 'Invalid JSON body.' }, 400, request, env);
    }

    // Ensure default row exists before updating
    await env.DB.prepare(
      `INSERT OR IGNORE INTO chatbot_settings (key, welcome_message, persona_prompt, business_info, delivery_and_policy, payment_info, faq_knowledge, handoff_message, escalation_rules, catalog_mode, prelaunch_message)
       VALUES ('default', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        DEFAULT_CHATBOT_SETTINGS.welcome_message,
        DEFAULT_CHATBOT_SETTINGS.persona_prompt,
        DEFAULT_CHATBOT_SETTINGS.business_info,
        DEFAULT_CHATBOT_SETTINGS.delivery_and_policy,
        DEFAULT_CHATBOT_SETTINGS.payment_info,
        DEFAULT_CHATBOT_SETTINGS.faq_knowledge,
        DEFAULT_CHATBOT_SETTINGS.handoff_message,
        DEFAULT_CHATBOT_SETTINGS.escalation_rules,
        DEFAULT_CHATBOT_SETTINGS.catalog_mode ?? 'auto',
        DEFAULT_CHATBOT_SETTINGS.prelaunch_message ?? '',
      )
      .run();

    const updates: string[] = [];
    const values: unknown[] = [];

    const textLimits: Record<string, number> = {
      gemini_model: 80,
      bot_name: 80,
      welcome_message: 1000,
      persona_prompt: 6000,
      business_info: 4000,
      delivery_and_policy: 4000,
      payment_info: 4000,
      faq_knowledge: 10000,
      handoff_message: 1500,
      escalation_rules: 4000,
      prelaunch_message: 2000,
    };

    for (const [field, maxLen] of Object.entries(textLimits)) {
      if (field in payload && typeof payload[field] === 'string') {
        updates.push(`${field} = ?`);
        values.push(payload[field].trim().slice(0, maxLen));
      }
    }

    if ('catalog_mode' in payload && typeof payload.catalog_mode === 'string') {
      updates.push('catalog_mode = ?');
      values.push(normalizeCatalogMode(payload.catalog_mode));
    }

    if (payload.clear_api_key === true) {
      updates.push('gemini_api_key = ?');
      values.push('');
    } else if (typeof payload.gemini_api_key === 'string' && payload.gemini_api_key.trim()) {
      updates.push('gemini_api_key = ?');
      values.push(payload.gemini_api_key.trim().slice(0, 256));
    }

    for (const boolField of ['enabled', 'include_live_catalog', 'auto_pause_on_admin_reply'] as const) {
      if (boolField in payload && typeof payload[boolField] === 'boolean') {
        updates.push(`${boolField} = ?`);
        values.push(payload[boolField] ? 1 : 0);
      }
    }

    if ('max_history_messages' in payload && typeof payload.max_history_messages === 'number') {
      const clamped = Math.min(Math.max(Math.floor(payload.max_history_messages), 2), 30);
      updates.push('max_history_messages = ?');
      values.push(clamped);
    }

    if ('quick_replies' in payload && Array.isArray(payload.quick_replies)) {
      const cleaned = payload.quick_replies
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim())
        .filter((item) => item.length > 0 && item.length <= 60)
        .slice(0, 8);
      updates.push('quick_replies_json = ?');
      values.push(JSON.stringify(cleaned));
    }

    if (updates.length === 0) {
      return jsonResponse({ detail: 'No editable chatbot settings provided.' }, 400, request, env);
    }

    updates.push(`updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`);
    await env.DB.prepare(`UPDATE chatbot_settings SET ${updates.join(', ')} WHERE key = 'default'`)
      .bind(...values)
      .run();

    const [updated, realProductCount] = await Promise.all([
      getChatbotSettings(env.DB),
      getRealProductCount(env.DB),
    ]);
    return jsonResponse(formatAdminChatbotResponse(env, updated, realProductCount), 200, request, env, {
      'Cache-Control': 'no-store',
    });
  }

  return jsonResponse({ detail: 'Method not allowed.' }, 405, request, env);
}

async function handleAdminChatbotTest(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return jsonResponse({ detail: 'Method not allowed.' }, 405, request, env);
  }

  let payload: Record<string, unknown> = {};
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    // Allow empty body for basic connection test
  }

  const saved = await getChatbotSettings(env.DB);
  const overrideKey = typeof payload.gemini_api_key === 'string' ? payload.gemini_api_key.trim() : '';
  const mergedSettings = {
    ...saved,
    gemini_api_key: overrideKey || saved.gemini_api_key,
    gemini_model:
      typeof payload.gemini_model === 'string' && payload.gemini_model.trim()
        ? payload.gemini_model.trim().slice(0, 80)
        : saved.gemini_model,
    persona_prompt: typeof payload.persona_prompt === 'string' ? payload.persona_prompt : saved.persona_prompt,
    business_info: typeof payload.business_info === 'string' ? payload.business_info : saved.business_info,
    delivery_and_policy:
      typeof payload.delivery_and_policy === 'string' ? payload.delivery_and_policy : saved.delivery_and_policy,
    payment_info: typeof payload.payment_info === 'string' ? payload.payment_info : saved.payment_info,
    faq_knowledge: typeof payload.faq_knowledge === 'string' ? payload.faq_knowledge : saved.faq_knowledge,
    handoff_message: typeof payload.handoff_message === 'string' ? payload.handoff_message : saved.handoff_message,
    escalation_rules: typeof payload.escalation_rules === 'string' ? payload.escalation_rules : saved.escalation_rules,
    catalog_mode:
      typeof payload.catalog_mode === 'string' ? normalizeCatalogMode(payload.catalog_mode) : saved.catalog_mode,
    prelaunch_message:
      typeof payload.prelaunch_message === 'string' ? payload.prelaunch_message : saved.prelaunch_message,
    include_live_catalog:
      typeof payload.include_live_catalog === 'boolean'
        ? payload.include_live_catalog
          ? 1
          : 0
        : saved.include_live_catalog,
  };

  const resolvedKey = resolveGeminiApiKey(env, mergedSettings);
  if (!resolvedKey.key) {
    return jsonResponse(
      {
        ok: false,
        reply: '',
        handoff: false,
        handoff_reason: '',
        error: 'No Gemini API key configured yet. Paste your Gemini API key above and try again.',
      },
      200,
      request,
      env,
      { 'Cache-Control': 'no-store' },
    );
  }

  const testMessage =
    typeof payload.message === 'string' && payload.message.trim()
      ? payload.message.trim().slice(0, 1000)
      : 'Assalamu Alaikum! What handbags do you have and is delivery free in Dhaka?';

  const systemPrompt = await buildChatbotSystemPrompt(env.DB, mergedSettings);
  const result = await callGeminiChat({
    apiKey: resolvedKey.key,
    preferredModel: mergedSettings.gemini_model || env.GEMINI_MODEL || 'gemini-3.8-flash',
    systemPrompt,
    history: [],
    userMessage: testMessage,
    fallbackWaitMessage: mergedSettings.handoff_message || DEFAULT_CHATBOT_SETTINGS.handoff_message,
  });

  return jsonResponse(
    {
      ok: result.ok,
      reply: result.text,
      handoff: result.handoff,
      handoff_reason: result.handoffReason,
      endpoint_used: result.endpointUsed || '',
      model_used: result.modelUsed || mergedSettings.gemini_model,
      error: result.error || '',
    },
    200,
    request,
    env,
    { 'Cache-Control': 'no-store' },
  );
}

async function handleAdminInquiries(request: Request, env: Env, idParam?: string): Promise<Response> {
  if (request.method === 'GET') {
    const result = await env.DB.prepare(
      `SELECT id, name, email, phone, subject, message, status, created_at
       FROM contact_inquiries
       ORDER BY created_at DESC
       LIMIT 200`,
    ).all();
    return jsonResponse(result.results ?? [], 200, request, env);
  }

  if (request.method === 'PATCH' && idParam) {
    let payload: Record<string, unknown>;
    try {
      payload = (await request.json()) as Record<string, unknown>;
    } catch {
      return jsonResponse({ detail: 'Invalid JSON body.' }, 400, request, env);
    }
    const status = typeof payload.status === 'string' ? payload.status.trim() : '';
    if (!['new', 'in_progress', 'resolved'].includes(status)) {
      return jsonResponse({ status: ['Status must be new, in_progress, or resolved.'] }, 400, request, env);
    }
    await env.DB.prepare('UPDATE contact_inquiries SET status = ? WHERE id = ?')
      .bind(status, Number(idParam))
      .run();
    const row = await env.DB.prepare('SELECT * FROM contact_inquiries WHERE id = ?')
      .bind(Number(idParam))
      .first();
    if (!row) return jsonResponse({ detail: 'Inquiry not found.' }, 404, request, env);
    return jsonResponse(row, 200, request, env);
  }

  return jsonResponse({ detail: 'Method not allowed.' }, 405, request, env);
}

async function handleAdminListMedia(request: Request, env: Env): Promise<Response> {
  if (env.MEDIA_BUCKET) {
    const url = new URL(request.url);
    const prefix = url.searchParams.get('prefix') ?? undefined;
    const listed = await env.MEDIA_BUCKET.list({ prefix, limit: 1000 });
    const totalBytes = listed.objects.reduce((sum, item) => sum + item.size, 0);
    const freeTierBytes = Number(env.R2_FREE_TIER_BYTES ?? DEFAULT_R2_FREE_TIER_BYTES);

    return jsonResponse(
      {
        backend: 'r2',
        count: listed.objects.length,
        truncated: listed.truncated,
        storage: {
          used_bytes: totalBytes,
          free_tier_bytes: freeTierBytes,
          used_percent: Number(((totalBytes / freeTierBytes) * 100).toFixed(4)),
        },
        objects: listed.objects.map((item) => ({
          key: item.key,
          url: buildPublicMediaUrl(item.key, env),
          size: item.size,
          etag: item.httpEtag,
          uploaded: item.uploaded.toISOString(),
          content_type: item.httpMetadata?.contentType ?? inferContentType(item.key),
        })),
      },
      200,
      request,
      env,
    );
  }

  const listed = await env.DB.prepare(
    'SELECT key, content_type, size, created_at FROM media_files ORDER BY created_at DESC LIMIT 500',
  ).all<{ key: string; content_type: string; size: number; created_at: string }>();

  const rows = listed.results ?? [];
  const totalBytes = rows.reduce((sum, item) => sum + item.size, 0);
  return jsonResponse(
    {
      backend: 'd1',
      count: rows.length,
      truncated: false,
      storage: { used_bytes: totalBytes },
      objects: rows.map((item) => ({
        key: item.key,
        url: `/media/${item.key}`,
        size: item.size,
        uploaded: item.created_at,
        content_type: item.content_type,
      })),
    },
    200,
    request,
    env,
  );
}

async function handleAdminUploadMedia(request: Request, env: Env): Promise<Response> {
  const contentTypeHeader = request.headers.get('Content-Type') ?? '';
  let fileBuffer: ArrayBuffer;
  let mimeType = '';
  let targetKey = '';

  if (contentTypeHeader.includes('multipart/form-data')) {
    const formData = await request.formData();
    const fileEntry = formData.get('file');
    const customKey = formData.get('key');

    if (!(fileEntry instanceof File)) {
      return jsonResponse({ detail: 'Missing multipart field "file".' }, 400, request, env);
    }
    if (fileEntry.size === 0 || fileEntry.size > MAX_UPLOAD_BYTES) {
      return jsonResponse({ detail: 'Image size must be between 1 byte and 10 MB.' }, 400, request, env);
    }
    mimeType = fileEntry.type || inferContentType(fileEntry.name);
    const rawName = typeof customKey === 'string' && customKey.trim()
      ? customKey.trim()
      : `uploads/${Date.now()}-${fileEntry.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`;
    const sanitized = sanitizeMediaKey(rawName);
    if (!sanitized) return jsonResponse({ detail: 'Invalid media key name.' }, 400, request, env);
    targetKey = sanitized;
    fileBuffer = await fileEntry.arrayBuffer();
  } else {
    const url = new URL(request.url);
    const sanitized = sanitizeMediaKey(url.searchParams.get('key') ?? '');
    if (!sanitized) return jsonResponse({ detail: 'Provide ?key=uploads/file.webp or multipart/form-data.' }, 400, request, env);
    targetKey = sanitized;
    mimeType = contentTypeHeader.split(';')[0]?.trim() || inferContentType(targetKey);
    fileBuffer = await request.arrayBuffer();
    if (fileBuffer.byteLength === 0 || fileBuffer.byteLength > MAX_UPLOAD_BYTES) {
      return jsonResponse({ detail: 'Image size must be between 1 byte and 10 MB.' }, 400, request, env);
    }
  }

  if (!ALLOWED_IMAGE_TYPES.has(mimeType)) {
    return jsonResponse({ detail: `Unsupported image type "${mimeType}".` }, 400, request, env);
  }

  if (env.MEDIA_BUCKET) {
    const putResult = await env.MEDIA_BUCKET.put(targetKey, fileBuffer, {
      httpMetadata: {
        contentType: mimeType,
        cacheControl: 'public, max-age=31536000, immutable',
      },
    });

    return jsonResponse(
      {
        key: putResult.key,
        url: buildPublicMediaUrl(putResult.key, env),
        size: putResult.size,
        etag: putResult.httpEtag,
        content_type: mimeType,
        storage: 'r2',
      },
      201,
      request,
      env,
    );
  }

  // Store compressed photo directly in D1 when R2 is not yet enabled (up to 700 KB binary)
  if (fileBuffer.byteLength > 700 * 1024) {
    return jsonResponse(
      { detail: 'Compressed photo exceeds 700 KB D1 limit. Please try a smaller image or enable R2.' },
      400,
      request,
      env,
    );
  }

  const base64 = bytesToBase64(new Uint8Array(fileBuffer));
  await env.DB.prepare(
    `INSERT OR REPLACE INTO media_files (key, content_type, size, data_base64)
     VALUES (?, ?, ?, ?)`,
  )
    .bind(targetKey, mimeType, fileBuffer.byteLength, base64)
    .run();

  return jsonResponse(
    {
      key: targetKey,
      url: `/media/${targetKey}`,
      size: fileBuffer.byteLength,
      content_type: mimeType,
      storage: 'd1',
    },
    201,
    request,
    env,
  );
}

async function handleAdminDeleteMedia(request: Request, env: Env, rawKey: string): Promise<Response> {
  const key = sanitizeMediaKey(decodeURIComponent(rawKey));
  if (!key) return jsonResponse({ detail: 'Invalid media key.' }, 400, request, env);
  if (env.MEDIA_BUCKET) {
    await env.MEDIA_BUCKET.delete(key);
  }
  await env.DB.prepare('DELETE FROM media_files WHERE key = ?').bind(key).run();
  return jsonResponse({ detail: 'Deleted.', key }, 200, request, env);
}

async function handleAdminNotificationStatus(request: Request, env: Env): Promise<Response> {
  const brand = await env.DB.prepare("SELECT whatsapp_number FROM brand_content WHERE key = 'home'").first<{
    whatsapp_number: string;
  }>();
  const targetDigits = formatWhatsAppIntlDigits(
    env.ADMIN_WHATSAPP_NUMBER || brand?.whatsapp_number || DEFAULT_ADMIN_WHATSAPP,
  );
  return jsonResponse(
    {
      admin_whatsapp: `+${targetDigits}`,
      whatsapp_callmebot_configured: Boolean((env.WHATSAPP_CALLMEBOT_APIKEY ?? '').trim()),
      whatsapp_cloud_configured: Boolean((env.WHATSAPP_CLOUD_TOKEN ?? '').trim() && (env.WHATSAPP_PHONE_NUMBER_ID ?? '').trim()),
      webhook_configured: Boolean((env.ADMIN_ORDER_WEBHOOK_URL ?? '').trim()),
      brevo_email_configured: Boolean((env.BREVO_API_KEY ?? '').trim()),
    },
    200,
    request,
    env,
    { 'Cache-Control': 'no-store' },
  );
}

async function handleAdminNotificationTest(request: Request, env: Env): Promise<Response> {
  const brand = await env.DB.prepare("SELECT whatsapp_number FROM brand_content WHERE key = 'home'").first<{
    whatsapp_number: string;
  }>();
  const delivery = await notifyAdminNewOrder(env, {
    orderNumber: 'MZ-TEST-ALERT',
    customerName: 'MANZOOR Test Notification',
    customerPhone: '+8801534643289',
    deliveryZone: 'inside_dhaka',
    country: 'Bangladesh',
    shippingAddress: 'Gulshan, Dhaka 1212',
    paymentMethod: 'cod',
    orderNote: 'Live test from MANZOOR Admin Dashboard',
    total: 13280,
    items: [{ name: 'Dhaka Emerald Signature Tote', quantity: 1, lineTotal: 13280 }],
    adminWhatsappNumber: brand?.whatsapp_number || DEFAULT_ADMIN_WHATSAPP,
  });
  return jsonResponse(
    {
      ok: delivery.whatsapp_callmebot || delivery.whatsapp_cloud || delivery.webhook || delivery.email,
      admin_whatsapp: `+${formatWhatsAppIntlDigits(env.ADMIN_WHATSAPP_NUMBER || brand?.whatsapp_number || DEFAULT_ADMIN_WHATSAPP)}`,
      delivery,
    },
    200,
    request,
    env,
    { 'Cache-Control': 'no-store' },
  );
}

// ---------- Lean Startup Data Analytics, Abandoned Leads & Server-Side Tracking ----------

type TrackingSettingsRow = {
  key: string;
  meta_enabled: number;
  meta_pixel_id: string;
  meta_capi_token: string;
  ga4_enabled: number;
  ga4_measurement_id: string;
  ga4_api_secret: string;
  gtm_enabled: number;
  gtm_container_id: string;
  clarity_enabled: number;
  clarity_project_id: string;
  custom_head_script: string;
  updated_at?: string;
};

type AbandonedLeadRow = {
  id: number;
  session_id: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  shipping_address: string;
  cart_items_json: string;
  cart_value: number;
  status: 'Pending' | 'Contacted' | 'Converted';
  order_number: string;
  utm_source: string;
  created_at: string;
  updated_at: string;
};

const BOT_UA_RE =
  /bot|crawler|spider|slurp|bingpreview|facebookexternalhit|whatsapp|telegrambot|gptbot|oai-searchbot|perplexitybot|claudebot|ahrefs|semrush|mj12bot|dotbot|petalbot|bytespider|curl\/|python-requests|wget\//i;

function isLikelyBot(ua: string): boolean {
  if (!ua) return false;
  return BOT_UA_RE.test(ua);
}

function parseCookieHeader(cookieHeader: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const pair of cookieHeader.split(';')) {
    const idx = pair.indexOf('=');
    if (idx > 0) {
      out[pair.slice(0, idx).trim()] = pair.slice(idx + 1).trim();
    }
  }
  return out;
}

async function loadTrackingSettings(env: Env): Promise<TrackingSettingsRow> {
  const fallback: TrackingSettingsRow = {
    key: 'default',
    meta_enabled: env.META_PIXEL_ID ? 1 : 0,
    meta_pixel_id: env.META_PIXEL_ID || '',
    meta_capi_token: env.META_CAPI_TOKEN || '',
    ga4_enabled: 0,
    ga4_measurement_id: '',
    ga4_api_secret: '',
    gtm_enabled: 0,
    gtm_container_id: '',
    clarity_enabled: 0,
    clarity_project_id: '',
    custom_head_script: '',
  };
  try {
    const row = await env.DB.prepare('SELECT * FROM tracking_settings WHERE key = ?')
      .bind('default')
      .first<TrackingSettingsRow>();
    if (!row) return fallback;
    return {
      ...row,
      meta_pixel_id: row.meta_pixel_id || env.META_PIXEL_ID || '',
      meta_capi_token: row.meta_capi_token || env.META_CAPI_TOKEN || '',
    };
  } catch {
    return fallback;
  }
}

async function dispatchServerSideEvent(
  env: Env,
  request: Request,
  params: {
    eventName: 'ViewContent' | 'AddToCart' | 'InitiateCheckout' | 'Purchase';
    eventId: string;
    sessionId: string;
    orderNumber?: string;
    value?: number;
    customerPhone?: string;
    customerEmail?: string;
    fbp?: string;
    fbc?: string;
    sourceUrl?: string;
    contentIds?: string[];
    contentName?: string;
  },
): Promise<void> {
  const settings = await loadTrackingSettings(env);
  const cookies = parseCookieHeader(request.headers.get('Cookie') || '');
  const fbp = params.fbp || cookies._fbp || '';
  const fbc = params.fbc || cookies._fbc || '';
  const clientIp = request.headers.get('CF-Connecting-IP') || undefined;
  const userAgent = request.headers.get('User-Agent') || undefined;
  const tasks: Promise<unknown>[] = [];

  // 1. Meta Conversions API (CAPI)
  if (settings.meta_enabled && settings.meta_pixel_id && settings.meta_capi_token) {
    tasks.push(
      (async () => {
        try {
          const userData: Record<string, unknown> = {
            client_ip_address: clientIp,
            client_user_agent: userAgent,
          };
          const phoneDigits = params.customerPhone ? formatWhatsAppIntlDigits(params.customerPhone) : '';
          if (phoneDigits) userData.ph = [await sha256Hex(phoneDigits.trim().toLowerCase())];
          if (params.customerEmail) userData.em = [await sha256Hex(params.customerEmail.trim().toLowerCase())];
          if (fbp) userData.fbp = fbp;
          if (fbc) userData.fbc = fbc;

          await fetch(
            `https://graph.facebook.com/v21.0/${encodeURIComponent(settings.meta_pixel_id)}/events?access_token=${encodeURIComponent(settings.meta_capi_token)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                data: [
                  {
                    event_name: params.eventName,
                    event_time: Math.floor(Date.now() / 1000),
                    event_id: params.eventId,
                    action_source: 'website',
                    event_source_url: params.sourceUrl || 'https://manzoorbd.com/',
                    user_data: userData,
                    custom_data: {
                      currency: 'BDT',
                      value: params.value ?? 0,
                      content_type: 'product',
                      content_ids: params.contentIds ?? [],
                      content_name: params.contentName || undefined,
                      order_id: params.orderNumber || undefined,
                    },
                  },
                ],
              }),
            },
          );
        } catch {
          // non-fatal background CAPI error
        }
      })(),
    );
  }

  // 2. Google Analytics 4 Measurement Protocol (Server-to-Server)
  if (settings.ga4_enabled && settings.ga4_measurement_id && settings.ga4_api_secret) {
    const ga4EventMap: Record<typeof params.eventName, string> = {
      ViewContent: 'view_item',
      AddToCart: 'add_to_cart',
      InitiateCheckout: 'begin_checkout',
      Purchase: 'purchase',
    };
    tasks.push(
      (async () => {
        try {
          await fetch(
            `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(settings.ga4_measurement_id)}&api_secret=${encodeURIComponent(settings.ga4_api_secret)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                client_id: params.sessionId || params.eventId,
                events: [
                  {
                    name: ga4EventMap[params.eventName],
                    params: {
                      currency: 'BDT',
                      value: params.value ?? 0,
                      transaction_id: params.orderNumber || undefined,
                      event_id: params.eventId,
                      items: (params.contentIds ?? []).map((id) => ({
                        item_id: id,
                        item_name: params.contentName || id,
                      })),
                    },
                  },
                ],
              }),
            },
          );
        } catch {
          // non-fatal background GA4 MP error
        }
      })(),
    );
  }

  if (tasks.length > 0) {
    await Promise.allSettled(tasks);
  }
}

async function handlePublicTrackingConfig(request: Request, env: Env): Promise<Response> {
  const s = await loadTrackingSettings(env);
  return jsonResponse(
    {
      meta_enabled: Boolean(s.meta_enabled && s.meta_pixel_id),
      meta_pixel_id: s.meta_enabled ? s.meta_pixel_id : '',
      ga4_enabled: Boolean(s.ga4_enabled && s.ga4_measurement_id),
      ga4_measurement_id: s.ga4_enabled ? s.ga4_measurement_id : '',
      gtm_enabled: Boolean(s.gtm_enabled && s.gtm_container_id),
      gtm_container_id: s.gtm_enabled ? s.gtm_container_id : '',
      clarity_enabled: Boolean(s.clarity_enabled && s.clarity_project_id),
      clarity_project_id: s.clarity_enabled ? s.clarity_project_id : '',
      custom_head_script: s.custom_head_script || '',
    },
    200,
    request,
    env,
    { 'Cache-Control': 'public, max-age=60, stale-while-revalidate=300' },
  );
}

async function handleTrackEvent(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const ua = request.headers.get('User-Agent') || '';
  if (isLikelyBot(ua)) {
    return jsonResponse({ ok: true, ignored: 'bot' }, 202, request, env);
  }

  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    body = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    return jsonResponse({ detail: 'Invalid event payload.' }, 400, request, env);
  }

  const rawType = typeof body.event_type === 'string' ? body.event_type.trim().toLowerCase() : '';
  const typeAliases: Record<string, string> = {
    page_view: 'page_view',
    viewcontent: 'view_content',
    view_content: 'view_content',
    view_item: 'view_content',
    dwell: 'dwell',
    addtocart: 'add_to_cart',
    add_to_cart: 'add_to_cart',
    initiatecheckout: 'initiate_checkout',
    initiate_checkout: 'initiate_checkout',
    begin_checkout: 'initiate_checkout',
    purchase: 'purchase',
    whatsapp_click: 'whatsapp_click',
  };
  const eventType = typeAliases[rawType];
  if (!eventType) {
    return jsonResponse({ detail: 'Unsupported event_type.' }, 400, request, env);
  }

  const sessionId =
    typeof body.session_id === 'string' && body.session_id.trim()
      ? body.session_id.trim().slice(0, 80)
      : `anon_${Date.now().toString(36)}`;
  const eventId =
    typeof body.event_id === 'string' && body.event_id.trim()
      ? body.event_id.trim().slice(0, 80)
      : `evt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const productId = typeof body.product_id === 'number' && Number.isFinite(body.product_id) ? Math.floor(body.product_id) : null;
  const productSlug = typeof body.product_slug === 'string' ? body.product_slug.trim().slice(0, 120) : '';
  const productName = typeof body.product_name === 'string' ? body.product_name.trim().slice(0, 180) : '';
  const path = typeof body.path === 'string' ? body.path.trim().slice(0, 220) : '/';
  const dwellSeconds =
    typeof body.dwell_seconds === 'number' && Number.isFinite(body.dwell_seconds)
      ? Math.max(0, Math.min(1800, Math.round(body.dwell_seconds)))
      : 0;
  const value = typeof body.value === 'number' && Number.isFinite(body.value) ? Math.max(0, Math.round(body.value)) : 0;
  const utmSource = typeof body.utm_source === 'string' && body.utm_source.trim() ? body.utm_source.trim().toLowerCase().slice(0, 64) : 'direct';
  const utmMedium = typeof body.utm_medium === 'string' && body.utm_medium.trim() ? body.utm_medium.trim().toLowerCase().slice(0, 64) : 'direct';
  const utmCampaign = typeof body.utm_campaign === 'string' ? body.utm_campaign.trim().slice(0, 120) : '';
  const deviceType: 'mobile' | 'desktop' =
    body.device_type === 'mobile' || body.device_type === 'desktop'
      ? body.device_type
      : /Mobile|Android|iPhone|iPad|iPod/i.test(ua)
        ? 'mobile'
        : 'desktop';
  const fbp = typeof body.fbp === 'string' ? body.fbp.trim().slice(0, 120) : '';
  const fbc = typeof body.fbc === 'string' ? body.fbc.trim().slice(0, 160) : '';
  const customerPhone = typeof body.customer_phone === 'string' ? body.customer_phone.trim().slice(0, 40) : '';
  const customerEmail = typeof body.customer_email === 'string' ? body.customer_email.trim().slice(0, 120) : '';
  const sourceUrl = typeof body.source_url === 'string' ? body.source_url.trim().slice(0, 320) : `https://manzoorbd.com${path}`;
  const contentIds = Array.isArray(body.content_ids)
    ? body.content_ids.filter((x): x is string => typeof x === 'string' && Boolean(x.trim())).slice(0, 20)
    : productSlug
      ? [productSlug]
      : [];

  // Process DB persistence and server-to-server CAPI/GA4 forwarding asynchronously (non-blocking)
  ctx.waitUntil(
    (async () => {
      try {
        await env.DB.prepare(
          `INSERT INTO analytics_events (
            session_id, event_type, event_id, product_id, product_slug, product_name,
            path, dwell_seconds, value, utm_source, utm_medium, utm_campaign, device_type
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
          .bind(
            sessionId,
            eventType,
            eventId,
            productId,
            productSlug,
            productName,
            path,
            dwellSeconds,
            value,
            utmSource,
            utmMedium,
            utmCampaign,
            deviceType,
          )
          .run();
      } catch {
        // never crash background telemetry
      }

      const capiNameMap: Record<string, 'ViewContent' | 'AddToCart' | 'InitiateCheckout' | 'Purchase' | undefined> = {
        view_content: 'ViewContent',
        add_to_cart: 'AddToCart',
        initiate_checkout: 'InitiateCheckout',
        purchase: 'Purchase',
      };
      const capiEventName = capiNameMap[eventType];
      if (capiEventName) {
        await dispatchServerSideEvent(env, request, {
          eventName: capiEventName,
          eventId,
          sessionId,
          value,
          customerPhone,
          customerEmail,
          fbp,
          fbc,
          sourceUrl,
          contentIds,
          contentName: productName || productSlug,
        });
      }
    })(),
  );

  return jsonResponse({ ok: true, event_id: eventId }, 202, request, env);
}

async function parseJsonBody<T>(request: Request): Promise<T | null> {
  try {
    const text = await request.text();
    if (!text) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

async function handlePartialLead(request: Request, env: Env): Promise<Response> {
  const payload = await parseJsonBody<Record<string, unknown>>(request);
  if (!payload) return jsonResponse({ detail: 'Invalid payload.' }, 400, request, env);

  const sessionId = typeof payload.session_id === 'string' ? payload.session_id.trim().slice(0, 80) : '';
  const customerName = typeof payload.customer_name === 'string' ? payload.customer_name.trim().slice(0, 120) : '';
  const customerPhone = typeof payload.customer_phone === 'string' ? payload.customer_phone.trim().slice(0, 40) : '';
  const customerEmail = typeof payload.customer_email === 'string' ? payload.customer_email.trim().slice(0, 140) : '';
  const shippingAddress = typeof payload.shipping_address === 'string' ? payload.shipping_address.trim().slice(0, 400) : '';
  const utmSource = typeof payload.utm_source === 'string' && payload.utm_source.trim() ? payload.utm_source.trim().toLowerCase().slice(0, 64) : 'direct';

  const phoneDigits = customerPhone.replace(/\D/g, '');
  const hasValidPhone = phoneDigits.length >= 7;
  const hasValidEmail = EMAIL_RE.test(customerEmail);
  if (!hasValidPhone && !hasValidEmail) {
    return jsonResponse({ ok: false, skipped: 'phone_or_email_required' }, 200, request, env);
  }

  const rawItems: unknown[] = Array.isArray(payload.cart_items) ? payload.cart_items : [];
  const normalizedItems = rawItems
    .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
    .slice(0, 20)
    .map((it) => ({
      slug: typeof it.slug === 'string' ? it.slug.slice(0, 120) : '',
      name: typeof it.name === 'string' ? it.name.slice(0, 160) : '',
      quantity: typeof it.quantity === 'number' ? Math.max(1, Math.floor(it.quantity)) : 1,
      price: typeof it.price === 'number' ? Math.max(0, Math.round(it.price)) : 0,
    }))
    .filter((it) => Boolean(it.name || it.slug));

  const cartValue =
    typeof payload.cart_value === 'number' && Number.isFinite(payload.cart_value)
      ? Math.max(0, Math.round(payload.cart_value))
      : normalizedItems.reduce((sum, it) => sum + it.price * it.quantity, 0);

  const matchConds: string[] = [];
  const matchBinds: unknown[] = [];
  if (sessionId) {
    matchConds.push('session_id = ?');
    matchBinds.push(sessionId);
  }
  if (hasValidPhone) {
    matchConds.push('customer_phone = ?');
    matchBinds.push(customerPhone);
  }
  if (hasValidEmail) {
    matchConds.push('LOWER(customer_email) = LOWER(?)');
    matchBinds.push(customerEmail);
  }

  const existing =
    matchConds.length > 0
      ? await env.DB.prepare(
          `SELECT id, status FROM abandoned_leads
           WHERE status != 'Converted' AND (${matchConds.join(' OR ')})
           ORDER BY id DESC LIMIT 1`,
        )
          .bind(...matchBinds)
          .first<{ id: number; status: string }>()
      : null;

  if (existing) {
    await env.DB.prepare(
      `UPDATE abandoned_leads
       SET session_id = CASE WHEN ? != '' THEN ? ELSE session_id END,
           customer_name = CASE WHEN ? != '' THEN ? ELSE customer_name END,
           customer_phone = CASE WHEN ? != '' THEN ? ELSE customer_phone END,
           customer_email = CASE WHEN ? != '' THEN ? ELSE customer_email END,
           shipping_address = CASE WHEN ? != '' THEN ? ELSE shipping_address END,
           cart_items_json = ?,
           cart_value = ?,
           utm_source = CASE WHEN ? != 'direct' THEN ? ELSE utm_source END,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = ?`,
    )
      .bind(
        sessionId,
        sessionId,
        customerName,
        customerName,
        customerPhone,
        customerPhone,
        customerEmail,
        customerEmail,
        shippingAddress,
        shippingAddress,
        JSON.stringify(normalizedItems),
        cartValue,
        utmSource,
        utmSource,
        existing.id,
      )
      .run();
    if (hasValidPhone) {
      await upsertCustomerRecord(env, {
        phone: customerPhone,
        name: customerName,
        email: customerEmail,
        address: shippingAddress,
        source: 'checkout_lead',
      });
    }
    return jsonResponse({ ok: true, id: existing.id, updated: true }, 200, request, env);
  }

  const inserted = await env.DB.prepare(
    `INSERT INTO abandoned_leads (
      session_id, customer_name, customer_phone, customer_email, shipping_address,
      cart_items_json, cart_value, status, utm_source
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending', ?)`,
  )
    .bind(
      sessionId,
      customerName,
      customerPhone,
      customerEmail,
      shippingAddress,
      JSON.stringify(normalizedItems),
      cartValue,
      utmSource,
    )
    .run();

  if (hasValidPhone) {
    await upsertCustomerRecord(env, {
      phone: customerPhone,
      name: customerName,
      email: customerEmail,
      address: shippingAddress,
      source: 'checkout_lead',
    });
  }

  return jsonResponse({ ok: true, id: inserted.meta.last_row_id, created: true }, 201, request, env);
}

async function handleAdminAnalytics(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const rawRange = (url.searchParams.get('range') || 'monthly').trim().toLowerCase();
  const range: 'weekly' | 'monthly' | 'overall' =
    rawRange === 'weekly' || rawRange === 'monthly' || rawRange === 'overall' ? rawRange : 'monthly';

  const cutoffIso =
    range === 'weekly'
      ? new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
      : range === 'monthly'
        ? new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
        : '1970-01-01T00:00:00.000Z';

  const [
    orderSummary,
    salesTrend,
    topProducts,
    interestProducts,
    funnelCounts,
    trafficEvents,
    trafficOrders,
    deviceBreakdown,
    pendingLeadsRow,
  ] = await Promise.all([
    env.DB.prepare(
      `SELECT
        COUNT(*) AS total_orders,
        COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total ELSE 0 END), 0) AS total_revenue,
        SUM(CASE WHEN status != 'cancelled' THEN 1 ELSE 0 END) AS active_orders
       FROM orders
       WHERE created_at >= ?`,
    )
      .bind(cutoffIso)
      .first<{ total_orders: number; total_revenue: number; active_orders: number }>(),
    env.DB.prepare(
      `SELECT
        substr(created_at, 1, 10) AS day,
        COUNT(*) AS orders,
        COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total ELSE 0 END), 0) AS revenue
       FROM orders
       WHERE created_at >= ?
       GROUP BY substr(created_at, 1, 10)
       ORDER BY day ASC`,
    )
      .bind(cutoffIso)
      .all<{ day: string; orders: number; revenue: number }>(),
    env.DB.prepare(
      `SELECT
        oi.product_slug,
        oi.product_name,
        oi.category_slug,
        COALESCE(SUM(oi.quantity), 0) AS units_sold,
        COALESCE(SUM(oi.line_total), 0) AS revenue
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE o.status != 'cancelled' AND o.created_at >= ?
       GROUP BY oi.product_slug, oi.product_name, oi.category_slug
       ORDER BY revenue DESC, units_sold DESC
       LIMIT 10`,
    )
      .bind(cutoffIso)
      .all<{ product_slug: string; product_name: string; category_slug: string; units_sold: number; revenue: number }>(),
    env.DB.prepare(
      `SELECT
        product_slug,
        MAX(product_name) AS product_name,
        MAX(product_id) AS product_id,
        SUM(CASE WHEN event_type = 'view_content' THEN 1 ELSE 0 END) AS views,
        COUNT(DISTINCT CASE WHEN event_type = 'view_content' THEN session_id END) AS unique_sessions,
        COALESCE(ROUND(AVG(CASE WHEN event_type = 'dwell' AND dwell_seconds > 0 THEN dwell_seconds END)), 0) AS avg_dwell_seconds,
        SUM(CASE WHEN event_type = 'add_to_cart' THEN 1 ELSE 0 END) AS add_to_carts,
        SUM(CASE WHEN event_type = 'whatsapp_click' THEN 1 ELSE 0 END) AS whatsapp_clicks
       FROM analytics_events
       WHERE created_at >= ? AND product_slug != ''
       GROUP BY product_slug
       ORDER BY views DESC, avg_dwell_seconds DESC
       LIMIT 12`,
    )
      .bind(cutoffIso)
      .all<{
        product_slug: string;
        product_name: string;
        product_id: number | null;
        views: number;
        unique_sessions: number;
        avg_dwell_seconds: number;
        add_to_carts: number;
        whatsapp_clicks: number;
      }>(),
    env.DB.prepare(
      `SELECT
        COUNT(DISTINCT session_id) AS unique_visitors,
        COUNT(DISTINCT CASE WHEN event_type = 'view_content' THEN session_id END) AS product_view_sessions,
        COUNT(DISTINCT CASE WHEN event_type = 'add_to_cart' THEN session_id END) AS add_to_cart_sessions,
        COUNT(DISTINCT CASE WHEN event_type = 'initiate_checkout' THEN session_id END) AS checkout_sessions,
        COUNT(DISTINCT CASE WHEN event_type = 'purchase' THEN session_id END) AS purchase_sessions,
        SUM(CASE WHEN event_type = 'whatsapp_click' THEN 1 ELSE 0 END) AS whatsapp_clicks
       FROM analytics_events
       WHERE created_at >= ?`,
    )
      .bind(cutoffIso)
      .first<{
        unique_visitors: number;
        product_view_sessions: number;
        add_to_cart_sessions: number;
        checkout_sessions: number;
        purchase_sessions: number;
        whatsapp_clicks: number;
      }>(),
    env.DB.prepare(
      `SELECT
        COALESCE(NULLIF(utm_source, ''), 'direct') AS source,
        COALESCE(NULLIF(utm_medium, ''), 'direct') AS medium,
        COALESCE(utm_campaign, '') AS campaign,
        COUNT(DISTINCT session_id) AS visits
       FROM analytics_events
       WHERE created_at >= ?
       GROUP BY source, medium, campaign
       ORDER BY visits DESC
       LIMIT 15`,
    )
      .bind(cutoffIso)
      .all<{ source: string; medium: string; campaign: string; visits: number }>(),
    env.DB.prepare(
      `SELECT
        COALESCE(NULLIF(utm_source, ''), 'direct') AS source,
        COALESCE(NULLIF(utm_medium, ''), 'direct') AS medium,
        COALESCE(utm_campaign, '') AS campaign,
        COUNT(*) AS orders,
        COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total ELSE 0 END), 0) AS revenue
       FROM orders
       WHERE created_at >= ?
       GROUP BY source, medium, campaign`,
    )
      .bind(cutoffIso)
      .all<{ source: string; medium: string; campaign: string; orders: number; revenue: number }>(),
    env.DB.prepare(
      `SELECT
        device_type AS device,
        COUNT(DISTINCT session_id) AS visits
       FROM analytics_events
       WHERE created_at >= ?
       GROUP BY device_type`,
    )
      .bind(cutoffIso)
      .all<{ device: 'mobile' | 'desktop'; visits: number }>(),
    env.DB.prepare(`SELECT COUNT(*) AS cnt FROM abandoned_leads WHERE status = 'Pending'`).first<{ cnt: number }>(),
  ]);

  const totalRevenue = orderSummary?.total_revenue ?? 0;
  const totalOrders = orderSummary?.active_orders ?? 0;
  const aov = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;
  const uniqueVisitors = Math.max(funnelCounts?.unique_visitors ?? 0, funnelCounts?.product_view_sessions ?? 0, totalOrders);
  const conversionRate = uniqueVisitors > 0 ? Number(((totalOrders / uniqueVisitors) * 100).toFixed(2)) : 0;

  const pvCount = funnelCounts?.product_view_sessions ?? 0;
  const atcCount = funnelCounts?.add_to_cart_sessions ?? 0;
  const coCount = funnelCounts?.checkout_sessions ?? 0;
  const purCount = Math.max(funnelCounts?.purchase_sessions ?? 0, totalOrders);
  const baseFunnel = Math.max(pvCount, atcCount, coCount, purCount, 1);

  const funnel = [
    { step: 'Product View', count: pvCount, rate_from_prev: 100, rate_from_start: Math.round((pvCount / baseFunnel) * 100) },
    {
      step: 'Add to Cart',
      count: atcCount,
      rate_from_prev: pvCount > 0 ? Math.round((atcCount / pvCount) * 100) : 0,
      rate_from_start: Math.round((atcCount / baseFunnel) * 100),
    },
    {
      step: 'Checkout',
      count: coCount,
      rate_from_prev: atcCount > 0 ? Math.round((coCount / atcCount) * 100) : 0,
      rate_from_start: Math.round((coCount / baseFunnel) * 100),
    },
    {
      step: 'Purchase',
      count: purCount,
      rate_from_prev: coCount > 0 ? Math.round((purCount / coCount) * 100) : 0,
      rate_from_start: Math.round((purCount / baseFunnel) * 100),
    },
  ];

  // Merge traffic visits with order revenue per source/medium/campaign
  const trafficMap = new Map<string, { source: string; medium: string; campaign: string; visits: number; orders: number; revenue: number }>();
  for (const row of trafficEvents.results ?? []) {
    const key = `${row.source}|${row.medium}|${row.campaign}`;
    trafficMap.set(key, {
      source: row.source,
      medium: row.medium,
      campaign: row.campaign,
      visits: row.visits,
      orders: 0,
      revenue: 0,
    });
  }
  for (const row of trafficOrders.results ?? []) {
    const key = `${row.source}|${row.medium}|${row.campaign}`;
    const existing = trafficMap.get(key);
    if (existing) {
      existing.orders += row.orders;
      existing.revenue += row.revenue;
    } else {
      trafficMap.set(key, {
        source: row.source,
        medium: row.medium,
        campaign: row.campaign,
        visits: row.orders,
        orders: row.orders,
        revenue: row.revenue,
      });
    }
  }
  const trafficSources = Array.from(trafficMap.values())
    .sort((a, b) => b.revenue - a.revenue || b.visits - a.visits)
    .slice(0, 12);

  const mobileVisits = (deviceBreakdown.results ?? []).find((d) => d.device === 'mobile')?.visits ?? 0;
  const desktopVisits = (deviceBreakdown.results ?? []).find((d) => d.device === 'desktop')?.visits ?? 0;
  const totalDeviceVisits = Math.max(mobileVisits + desktopVisits, 1);

  return jsonResponse(
    {
      range,
      kpis: {
        total_revenue: totalRevenue,
        total_orders: totalOrders,
        aov,
        conversion_rate: conversionRate,
        unique_visitors: uniqueVisitors,
        whatsapp_clicks: funnelCounts?.whatsapp_clicks ?? 0,
        pending_leads: pendingLeadsRow?.cnt ?? 0,
      },
      sales_trend: salesTrend.results ?? [],
      top_products: topProducts.results ?? [],
      highest_interest_products: interestProducts.results ?? [],
      funnel,
      traffic_sources: trafficSources,
      devices: [
        { device: 'Mobile', visits: mobileVisits, share_pct: Math.round((mobileVisits / totalDeviceVisits) * 100) },
        { device: 'Desktop', visits: desktopVisits, share_pct: Math.round((desktopVisits / totalDeviceVisits) * 100) },
      ],
    },
    200,
    request,
    env,
    { 'Cache-Control': 'no-store' },
  );
}

async function handleAdminLeads(request: Request, env: Env, idParam?: string): Promise<Response> {
  if (request.method === 'GET') {
    const url = new URL(request.url);
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    const statusFilter = (url.searchParams.get('status') || '').trim();

    const conditions: string[] = [];
    const binds: unknown[] = [];
    if (statusFilter && ['Pending', 'Contacted', 'Converted'].includes(statusFilter)) {
      conditions.push('status = ?');
      binds.push(statusFilter);
    }
    if (q) {
      conditions.push('(LOWER(customer_name) LIKE ? OR LOWER(customer_phone) LIKE ? OR LOWER(customer_email) LIKE ?)');
      const like = `%${q}%`;
      binds.push(like, like, like);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = await env.DB.prepare(
      `SELECT * FROM abandoned_leads ${where} ORDER BY updated_at DESC, id DESC LIMIT 200`,
    )
      .bind(...binds)
      .all<AbandonedLeadRow>();

    const formatted = (rows.results ?? []).map((row) => {
      let cartItems: Array<{ slug: string; name: string; quantity: number; price: number }> = [];
      try {
        const parsed = JSON.parse(row.cart_items_json);
        if (Array.isArray(parsed)) cartItems = parsed;
      } catch {
        // empty fallback
      }
      return {
        id: row.id,
        session_id: row.session_id,
        customer_name: row.customer_name,
        customer_phone: row.customer_phone,
        customer_email: row.customer_email,
        shipping_address: row.shipping_address,
        cart_items: cartItems,
        cart_value: row.cart_value,
        status: row.status,
        order_number: row.order_number,
        utm_source: row.utm_source,
        created_at: row.created_at,
        updated_at: row.updated_at,
      };
    });

    return jsonResponse(formatted, 200, request, env, { 'Cache-Control': 'no-store' });
  }

  if ((request.method === 'PATCH' || request.method === 'PUT') && idParam) {
    const leadId = Number(idParam);
    if (!Number.isInteger(leadId) || leadId <= 0) {
      return jsonResponse({ detail: 'Invalid lead ID.' }, 400, request, env);
    }
    const payload = await parseJsonBody<Record<string, unknown>>(request);
    const nextStatus = typeof payload?.status === 'string' ? payload.status.trim() : '';
    if (!['Pending', 'Contacted', 'Converted'].includes(nextStatus)) {
      return jsonResponse({ detail: 'Status must be Pending, Contacted, or Converted.' }, 400, request, env);
    }
    await env.DB.prepare(
      `UPDATE abandoned_leads SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`,
    )
      .bind(nextStatus, leadId)
      .run();
    return jsonResponse({ ok: true, id: leadId, status: nextStatus }, 200, request, env);
  }

  return jsonResponse({ detail: 'Method not allowed.' }, 405, request, env);
}

async function handleAdminTrackingSettings(request: Request, env: Env): Promise<Response> {
  if (request.method === 'GET') {
    const s = await loadTrackingSettings(env);
    return jsonResponse(
      {
        meta_enabled: Boolean(s.meta_enabled),
        meta_pixel_id: s.meta_pixel_id,
        meta_capi_token: s.meta_capi_token,
        ga4_enabled: Boolean(s.ga4_enabled),
        ga4_measurement_id: s.ga4_measurement_id,
        ga4_api_secret: s.ga4_api_secret,
        gtm_enabled: Boolean(s.gtm_enabled),
        gtm_container_id: s.gtm_container_id,
        clarity_enabled: Boolean(s.clarity_enabled),
        clarity_project_id: s.clarity_project_id,
        custom_head_script: s.custom_head_script,
        updated_at: s.updated_at || '',
      },
      200,
      request,
      env,
      { 'Cache-Control': 'no-store' },
    );
  }

  if (request.method === 'PUT' || request.method === 'PATCH') {
    const payload = await parseJsonBody<Record<string, unknown>>(request);
    if (!payload) return jsonResponse({ detail: 'Invalid settings payload.' }, 400, request, env);

    const metaEnabled = payload.meta_enabled ? 1 : 0;
    const metaPixelId = typeof payload.meta_pixel_id === 'string' ? payload.meta_pixel_id.trim().slice(0, 64) : '';
    const metaCapiToken = typeof payload.meta_capi_token === 'string' ? payload.meta_capi_token.trim().slice(0, 500) : '';
    const ga4Enabled = payload.ga4_enabled ? 1 : 0;
    const ga4MeasurementId = typeof payload.ga4_measurement_id === 'string' ? payload.ga4_measurement_id.trim().slice(0, 64) : '';
    const ga4ApiSecret = typeof payload.ga4_api_secret === 'string' ? payload.ga4_api_secret.trim().slice(0, 200) : '';
    const gtmEnabled = payload.gtm_enabled ? 1 : 0;
    const gtmContainerId = typeof payload.gtm_container_id === 'string' ? payload.gtm_container_id.trim().slice(0, 64) : '';
    const clarityEnabled = payload.clarity_enabled ? 1 : 0;
    const clarityProjectId = typeof payload.clarity_project_id === 'string' ? payload.clarity_project_id.trim().slice(0, 64) : '';
    const customHeadScript = typeof payload.custom_head_script === 'string' ? payload.custom_head_script.trim().slice(0, 8000) : '';

    await env.DB.prepare(
      `INSERT INTO tracking_settings (
        key, meta_enabled, meta_pixel_id, meta_capi_token,
        ga4_enabled, ga4_measurement_id, ga4_api_secret,
        gtm_enabled, gtm_container_id,
        clarity_enabled, clarity_project_id, custom_head_script, updated_at
      ) VALUES ('default', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
      ON CONFLICT(key) DO UPDATE SET
        meta_enabled = excluded.meta_enabled,
        meta_pixel_id = excluded.meta_pixel_id,
        meta_capi_token = excluded.meta_capi_token,
        ga4_enabled = excluded.ga4_enabled,
        ga4_measurement_id = excluded.ga4_measurement_id,
        ga4_api_secret = excluded.ga4_api_secret,
        gtm_enabled = excluded.gtm_enabled,
        gtm_container_id = excluded.gtm_container_id,
        clarity_enabled = excluded.clarity_enabled,
        clarity_project_id = excluded.clarity_project_id,
        custom_head_script = excluded.custom_head_script,
        updated_at = excluded.updated_at`,
    )
      .bind(
        metaEnabled,
        metaPixelId,
        metaCapiToken,
        ga4Enabled,
        ga4MeasurementId,
        ga4ApiSecret,
        gtmEnabled,
        gtmContainerId,
        clarityEnabled,
        clarityProjectId,
        customHeadScript,
      )
      .run();

    return jsonResponse({ ok: true }, 200, request, env);
  }

  return jsonResponse({ detail: 'Method not allowed.' }, 405, request, env);
}

// ---------- Unified Customer Database (Phone Number + Name CRM) ----------

type CustomerSource = 'order' | 'checkout_lead' | 'chat' | 'inquiry' | 'manual';

interface CustomerDbRow {
  id: number;
  phone: string;
  name: string;
  email: string;
  address: string;
  source: CustomerSource;
  notes: string;
  first_seen_at: string;
  last_seen_at: string;
  created_at: string;
  updated_at: string;
  orders_count: number;
  total_spent: number;
  last_order_at: string | null;
  messages_count: number;
}

async function upsertCustomerRecord(
  env: Env,
  input: {
    phone: string;
    name?: string;
    email?: string;
    address?: string;
    source: CustomerSource;
    notes?: string;
  },
): Promise<void> {
  const normalized = normalizePhone(input.phone || '');
  if (!normalized || normalized.length < 7 || normalized.length > 20) return;

  const cleanName = (input.name || '').trim().slice(0, 120);
  const cleanEmail = (input.email || '').trim().slice(0, 140);
  const cleanAddress = (input.address || '').trim().slice(0, 400);
  const cleanNotes = (input.notes || '').trim().slice(0, 1000);
  const source: CustomerSource = input.source;

  try {
    await env.DB.prepare(
      `INSERT INTO customers (phone, name, email, address, source, notes)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(phone) DO UPDATE SET
         name = CASE WHEN excluded.name != '' THEN excluded.name ELSE customers.name END,
         email = CASE WHEN excluded.email != '' THEN excluded.email ELSE customers.email END,
         address = CASE WHEN excluded.address != '' THEN excluded.address ELSE customers.address END,
         source = CASE WHEN excluded.source = 'order' THEN 'order' ELSE customers.source END,
         notes = CASE WHEN excluded.notes != '' THEN excluded.notes ELSE customers.notes END,
         last_seen_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
         updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`,
    )
      .bind(normalized, cleanName, cleanEmail, cleanAddress, source, cleanNotes)
      .run();

    const lowerAddr = cleanAddress.toLowerCase();
    const inferredLocation = lowerAddr.includes('dhaka')
      ? 'Dhaka, Bangladesh'
      : lowerAddr.includes('chattogram') || lowerAddr.includes('chittagong')
        ? 'Chattogram, Bangladesh'
        : lowerAddr.includes('sylhet')
          ? 'Sylhet, Bangladesh'
          : cleanAddress
            ? 'Bangladesh'
            : '';
    const inferredStatus = source === 'checkout_lead' ? 'Pending' : 'Active';
    const inferredTier = source === 'order' ? 'Standard' : 'Prospect';

    const existingContact = await env.DB.prepare(
      `SELECT id FROM contacts
       WHERE contact_type = 'Customer' AND phone = ? AND deleted_at IS NULL
       LIMIT 1`,
    )
      .bind(normalized)
      .first<{ id: number }>();

    if (existingContact) {
      await env.DB.prepare(
        `UPDATE contacts
         SET full_name = CASE WHEN ? != '' THEN ? ELSE full_name END,
             email = CASE WHEN ? != '' THEN ? ELSE email END,
             shipping_address = CASE WHEN ? != '' THEN ? ELSE shipping_address END,
             country_city = CASE WHEN country_city = '' AND ? != '' THEN ? ELSE country_city END,
             source = CASE WHEN ? = 'order' THEN 'order' ELSE source END,
             status = CASE WHEN ? = 'order' THEN 'Active' ELSE status END,
             customer_tier = CASE WHEN ? = 'order' AND customer_tier = 'Prospect' THEN 'Standard' ELSE customer_tier END,
             notes = CASE WHEN ? != '' THEN ? ELSE notes END,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ?`,
      )
        .bind(
          cleanName,
          cleanName,
          cleanEmail,
          cleanEmail,
          cleanAddress,
          cleanAddress,
          inferredLocation,
          inferredLocation,
          source,
          source,
          source,
          cleanNotes,
          cleanNotes,
          existingContact.id,
        )
        .run();
    } else {
      await env.DB.prepare(
        `INSERT INTO contacts (
          contact_type, full_name, email, phone, country_city, status, source,
          customer_tier, shipping_address, notes
        ) VALUES ('Customer', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
        .bind(
          cleanName,
          cleanEmail,
          normalized,
          inferredLocation,
          inferredStatus,
          source,
          inferredTier,
          cleanAddress,
          cleanNotes,
        )
        .run();
    }
  } catch {
    // never let customer CRM sync disrupt checkout, chat, or inquiries
  }
}

async function handleAdminCustomers(request: Request, env: Env, idParam?: string): Promise<Response> {
  if (request.method === 'GET') {
    const url = new URL(request.url);
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    const sourceFilter = (url.searchParams.get('source') || '').trim();

    const conditions: string[] = [];
    const binds: unknown[] = [];
    if (sourceFilter && ['order', 'checkout_lead', 'chat', 'inquiry', 'manual'].includes(sourceFilter)) {
      conditions.push('c.source = ?');
      binds.push(sourceFilter);
    }
    if (q) {
      conditions.push(
        '(LOWER(c.phone) LIKE ? OR LOWER(c.name) LIKE ? OR LOWER(c.email) LIKE ? OR LOWER(c.address) LIKE ? OR LOWER(c.notes) LIKE ?)',
      );
      const like = `%${q}%`;
      binds.push(like, like, like, like, like);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = await env.DB.prepare(
      `SELECT
        c.id,
        c.phone,
        c.name,
        c.email,
        c.address,
        c.source,
        c.notes,
        c.first_seen_at,
        c.last_seen_at,
        c.created_at,
        c.updated_at,
        COALESCE(o.orders_count, 0) AS orders_count,
        COALESCE(o.total_spent, 0) AS total_spent,
        o.last_order_at AS last_order_at,
        COALESCE(m.messages_count, 0) AS messages_count
       FROM customers c
       LEFT JOIN (
         SELECT
           customer_phone,
           COUNT(CASE WHEN status != 'cancelled' THEN 1 END) AS orders_count,
           COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total ELSE 0 END), 0) AS total_spent,
           MAX(created_at) AS last_order_at
         FROM orders
         GROUP BY customer_phone
       ) o ON o.customer_phone = c.phone
       LEFT JOIN (
         SELECT phone, COUNT(*) AS messages_count
         FROM customer_messages
         WHERE sender = 'customer'
         GROUP BY phone
       ) m ON m.phone = c.phone
       ${where}
       ORDER BY c.last_seen_at DESC, c.id DESC
       LIMIT 500`,
    )
      .bind(...binds)
      .all<CustomerDbRow>();

    return jsonResponse(rows.results ?? [], 200, request, env, { 'Cache-Control': 'no-store' });
  }

  if (request.method === 'POST') {
    const payload = await parseJsonBody<Record<string, unknown>>(request);
    if (!payload) return jsonResponse({ detail: 'Invalid customer payload.' }, 400, request, env);

    const normalized = normalizePhone(typeof payload.phone === 'string' ? payload.phone : '');
    if (!normalized || normalized.length < 7 || normalized.length > 20) {
      return jsonResponse({ detail: 'Please enter a valid phone number (at least 7 digits).' }, 400, request, env);
    }

    const name = typeof payload.name === 'string' ? payload.name.trim().slice(0, 120) : '';
    const email = typeof payload.email === 'string' ? payload.email.trim().slice(0, 140) : '';
    const address = typeof payload.address === 'string' ? payload.address.trim().slice(0, 400) : '';
    const notes = typeof payload.notes === 'string' ? payload.notes.trim().slice(0, 1000) : '';

    await env.DB.prepare(
      `INSERT INTO customers (phone, name, email, address, source, notes)
       VALUES (?, ?, ?, ?, 'manual', ?)
       ON CONFLICT(phone) DO UPDATE SET
         name = CASE WHEN excluded.name != '' THEN excluded.name ELSE customers.name END,
         email = CASE WHEN excluded.email != '' THEN excluded.email ELSE customers.email END,
         address = CASE WHEN excluded.address != '' THEN excluded.address ELSE customers.address END,
         notes = CASE WHEN excluded.notes != '' THEN excluded.notes ELSE customers.notes END,
         last_seen_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
         updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`,
    )
      .bind(normalized, name, email, address, notes)
      .run();

    const saved = await env.DB.prepare(
      `SELECT id, phone, name, email, address, source, notes, first_seen_at, last_seen_at, created_at, updated_at
       FROM customers WHERE phone = ?`,
    )
      .bind(normalized)
      .first<Record<string, unknown>>();

    return jsonResponse(saved ?? { ok: true, phone: normalized }, 201, request, env);
  }

  if ((request.method === 'PATCH' || request.method === 'PUT') && idParam) {
    const customerId = Number(idParam);
    if (!Number.isInteger(customerId) || customerId <= 0) {
      return jsonResponse({ detail: 'Invalid customer ID.' }, 400, request, env);
    }

    const payload = await parseJsonBody<Record<string, unknown>>(request);
    if (!payload) return jsonResponse({ detail: 'Invalid update payload.' }, 400, request, env);

    const existing = await env.DB.prepare('SELECT * FROM customers WHERE id = ?')
      .bind(customerId)
      .first<CustomerDbRow>();
    if (!existing) {
      return jsonResponse({ detail: 'Customer not found.' }, 404, request, env);
    }

    const nextPhone =
      typeof payload.phone === 'string' && payload.phone.trim()
        ? normalizePhone(payload.phone)
        : existing.phone;
    if (!nextPhone || nextPhone.length < 7 || nextPhone.length > 20) {
      return jsonResponse({ detail: 'Please enter a valid phone number (at least 7 digits).' }, 400, request, env);
    }
    const nextName = typeof payload.name === 'string' ? payload.name.trim().slice(0, 120) : existing.name;
    const nextEmail = typeof payload.email === 'string' ? payload.email.trim().slice(0, 140) : existing.email;
    const nextAddress = typeof payload.address === 'string' ? payload.address.trim().slice(0, 400) : existing.address;
    const nextNotes = typeof payload.notes === 'string' ? payload.notes.trim().slice(0, 1000) : existing.notes;

    try {
      await env.DB.prepare(
        `UPDATE customers
         SET phone = ?, name = ?, email = ?, address = ?, notes = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ?`,
      )
        .bind(nextPhone, nextName, nextEmail, nextAddress, nextNotes, customerId)
        .run();
    } catch {
      return jsonResponse({ detail: 'Another customer already uses that phone number.' }, 409, request, env);
    }

    const updated = await env.DB.prepare('SELECT * FROM customers WHERE id = ?')
      .bind(customerId)
      .first<Record<string, unknown>>();
    return jsonResponse(updated ?? { ok: true, id: customerId }, 200, request, env);
  }

  if (request.method === 'DELETE' && idParam) {
    const customerId = Number(idParam);
    if (!Number.isInteger(customerId) || customerId <= 0) {
      return jsonResponse({ detail: 'Invalid customer ID.' }, 400, request, env);
    }
    await env.DB.prepare('DELETE FROM customers WHERE id = ?').bind(customerId).run();
    return jsonResponse({ detail: 'Customer removed.' }, 200, request, env);
  }

  return jsonResponse({ detail: 'Method not allowed.' }, 405, request, env);
}

// ---------- Contacts Database API (Customers, Manufacturers, Fashion Designers) ----------

type ContactRole = 'Customer' | 'Manufacturer' | 'Fashion Designer';
type ContactStatus = 'Active' | 'Pending';

interface ContactDbRow {
  id: number;
  contact_type: ContactRole;
  full_name: string;
  email: string;
  phone: string;
  country_city: string;
  status: ContactStatus;
  source: CustomerSource;
  customer_tier: string;
  shipping_address: string;
  company_name: string;
  production_category: string;
  moq: string;
  brand_or_studio_name: string;
  specialization: string;
  portfolio_url: string;
  notes: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

const VALID_CONTACT_ROLES: ContactRole[] = ['Customer', 'Manufacturer', 'Fashion Designer'];
const VALID_CONTACT_STATUSES: ContactStatus[] = ['Active', 'Pending'];

function sanitizePortfolioUrl(raw: string): string {
  const trimmed = raw.trim().slice(0, 300);
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) return `https://${trimmed}`;
  return '';
}

function escapeCsvField(val: unknown): string {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function buildContactsQueryFilter(url: URL) {
  const rawRole = (url.searchParams.get('role') || '').trim();
  const role = VALID_CONTACT_ROLES.includes(rawRole as ContactRole) ? (rawRole as ContactRole) : '';
  const search = (url.searchParams.get('search') || url.searchParams.get('q') || '').trim().toLowerCase();
  const rawStatus = (url.searchParams.get('status') || '').trim();
  const status = VALID_CONTACT_STATUSES.includes(rawStatus as ContactStatus) ? (rawStatus as ContactStatus) : '';
  const countryCity = (url.searchParams.get('country_city') || '').trim();
  const dateFrom = (url.searchParams.get('date_from') || '').trim();
  const dateTo = (url.searchParams.get('date_to') || '').trim();

  const conditions: string[] = ['deleted_at IS NULL'];
  const binds: unknown[] = [];

  if (role) {
    conditions.push('contact_type = ?');
    binds.push(role);
  }
  if (status) {
    conditions.push('status = ?');
    binds.push(status);
  }
  if (countryCity) {
    conditions.push('LOWER(country_city) = LOWER(?)');
    binds.push(countryCity);
  }
  if (search) {
    conditions.push(
      '(LOWER(full_name) LIKE ? OR LOWER(email) LIKE ? OR LOWER(phone) LIKE ? OR LOWER(company_name) LIKE ? OR LOWER(brand_or_studio_name) LIKE ?)',
    );
    const like = `%${search}%`;
    binds.push(like, like, like, like, like);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) {
    conditions.push('created_at >= ?');
    binds.push(`${dateFrom}T00:00:00.000Z`);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateTo)) {
    conditions.push('created_at <= ?');
    binds.push(`${dateTo}T23:59:59.999Z`);
  }

  const rawSort = (url.searchParams.get('sort_by') || 'created_at').trim().toLowerCase();
  const sortColumn =
    rawSort === 'full_name' ? 'LOWER(full_name)' : rawSort === 'status' ? 'status' : 'created_at';
  const rawOrder = (url.searchParams.get('order') || 'desc').trim().toLowerCase();
  const orderDir = rawOrder === 'asc' ? 'ASC' : 'DESC';

  const whereSql = `WHERE ${conditions.join(' AND ')}`;
  const orderSql = `ORDER BY ${sortColumn} ${orderDir}, id DESC`;

  return { whereSql, orderSql, binds };
}

async function handleAdminContacts(request: Request, env: Env, idParam?: string): Promise<Response> {
  if (request.method === 'GET') {
    const url = new URL(request.url);
    const { whereSql, orderSql, binds } = buildContactsQueryFilter(url);

    const rawPage = Number(url.searchParams.get('page') || '1');
    const rawLimit = Number(url.searchParams.get('limit') || '25');
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
    const limit = [10, 25, 50, 100].includes(rawLimit) ? rawLimit : 25;
    const offset = (page - 1) * limit;

    const [totalRow, itemsRes, countsRes, locationsRes] = await Promise.all([
      env.DB.prepare(`SELECT COUNT(*) AS cnt FROM contacts ${whereSql}`)
        .bind(...binds)
        .first<{ cnt: number }>(),
      env.DB.prepare(`SELECT * FROM contacts ${whereSql} ${orderSql} LIMIT ? OFFSET ?`)
        .bind(...binds, limit, offset)
        .all<ContactDbRow>(),
      env.DB.prepare(
        `SELECT contact_type, COUNT(*) AS cnt
         FROM contacts
         WHERE deleted_at IS NULL
         GROUP BY contact_type`,
      ).all<{ contact_type: ContactRole; cnt: number }>(),
      env.DB.prepare(
        `SELECT DISTINCT country_city
         FROM contacts
         WHERE deleted_at IS NULL AND country_city != ''
         ORDER BY country_city ASC
         LIMIT 200`,
      ).all<{ country_city: string }>(),
    ]);

    const counts: Record<'all' | ContactRole, number> = {
      all: 0,
      Customer: 0,
      Manufacturer: 0,
      'Fashion Designer': 0,
    };
    for (const row of countsRes.results ?? []) {
      if (row.contact_type in counts) {
        counts[row.contact_type] = row.cnt;
        counts.all += row.cnt;
      }
    }

    const total = totalRow?.cnt ?? 0;
    const totalPages = Math.max(1, Math.ceil(total / limit));

    return jsonResponse(
      {
        items: itemsRes.results ?? [],
        total,
        page,
        limit,
        total_pages: totalPages,
        counts,
        locations: (locationsRes.results ?? []).map((l) => l.country_city),
      },
      200,
      request,
      env,
      { 'Cache-Control': 'no-store' },
    );
  }

  if (request.method === 'POST') {
    const payload = await parseJsonBody<Record<string, unknown>>(request);
    if (!payload) return jsonResponse({ detail: 'Invalid contact payload.' }, 400, request, env);

    const rawType = typeof payload.contact_type === 'string' ? payload.contact_type.trim() : 'Customer';
    const contactType: ContactRole = VALID_CONTACT_ROLES.includes(rawType as ContactRole)
      ? (rawType as ContactRole)
      : 'Customer';

    const fullName = typeof payload.full_name === 'string' ? payload.full_name.trim().slice(0, 120) : '';
    const email = typeof payload.email === 'string' ? payload.email.trim().slice(0, 140) : '';
    const rawPhone = typeof payload.phone === 'string' ? payload.phone.trim() : '';
    const phone = rawPhone ? normalizePhone(rawPhone) : '';
    const countryCity = typeof payload.country_city === 'string' ? payload.country_city.trim().slice(0, 120) : '';
    const rawStatus = typeof payload.status === 'string' ? payload.status.trim() : 'Active';
    const status: ContactStatus = VALID_CONTACT_STATUSES.includes(rawStatus as ContactStatus)
      ? (rawStatus as ContactStatus)
      : 'Active';

    const customerTier = typeof payload.customer_tier === 'string' && payload.customer_tier.trim()
      ? payload.customer_tier.trim().slice(0, 40)
      : 'Standard';
    const shippingAddress = typeof payload.shipping_address === 'string' ? payload.shipping_address.trim().slice(0, 400) : '';
    const companyName = typeof payload.company_name === 'string' ? payload.company_name.trim().slice(0, 140) : '';
    const productionCategory =
      typeof payload.production_category === 'string' ? payload.production_category.trim().slice(0, 120) : '';
    const moq = typeof payload.moq === 'string' ? payload.moq.trim().slice(0, 80) : '';
    const brandOrStudioName =
      typeof payload.brand_or_studio_name === 'string' ? payload.brand_or_studio_name.trim().slice(0, 140) : '';
    const specialization = typeof payload.specialization === 'string' ? payload.specialization.trim().slice(0, 120) : '';
    const portfolioUrl = typeof payload.portfolio_url === 'string' ? sanitizePortfolioUrl(payload.portfolio_url) : '';
    const notes = typeof payload.notes === 'string' ? payload.notes.trim().slice(0, 1000) : '';

    if (!fullName && !phone && !email && !companyName && !brandOrStudioName) {
      return jsonResponse(
        { detail: 'Please provide at least a Phone Number, Email, Full Name, or Company/Studio Name.' },
        400,
        request,
        env,
      );
    }
    if (email && !EMAIL_RE.test(email)) {
      return jsonResponse({ detail: 'Please enter a valid email address.' }, 400, request, env);
    }
    if (rawPhone && (!phone || phone.length < 7 || phone.length > 20)) {
      return jsonResponse({ detail: 'Phone number must contain 7–20 digits.' }, 400, request, env);
    }

    // If adding a Customer with an already-existing active Customer phone, update that record instead of duplicating
    if (contactType === 'Customer' && phone) {
      const existing = await env.DB.prepare(
        `SELECT id FROM contacts WHERE contact_type = 'Customer' AND phone = ? AND deleted_at IS NULL LIMIT 1`,
      )
        .bind(phone)
        .first<{ id: number }>();
      if (existing) {
        await env.DB.prepare(
          `UPDATE contacts
           SET full_name = CASE WHEN ? != '' THEN ? ELSE full_name END,
               email = CASE WHEN ? != '' THEN ? ELSE email END,
               country_city = CASE WHEN ? != '' THEN ? ELSE country_city END,
               status = ?,
               customer_tier = CASE WHEN ? != '' THEN ? ELSE customer_tier END,
               shipping_address = CASE WHEN ? != '' THEN ? ELSE shipping_address END,
               notes = CASE WHEN ? != '' THEN ? ELSE notes END,
               updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE id = ?`,
        )
          .bind(
            fullName,
            fullName,
            email,
            email,
            countryCity,
            countryCity,
            status,
            customerTier,
            customerTier,
            shippingAddress,
            shippingAddress,
            notes,
            notes,
            existing.id,
          )
          .run();

        const updated = await env.DB.prepare('SELECT * FROM contacts WHERE id = ?')
          .bind(existing.id)
          .first<ContactDbRow>();
        return jsonResponse(updated, 200, request, env);
      }
    }

    const inserted = await env.DB.prepare(
      `INSERT INTO contacts (
        contact_type, full_name, email, phone, country_city, status, source,
        customer_tier, shipping_address,
        company_name, production_category, moq,
        brand_or_studio_name, specialization, portfolio_url, notes
      ) VALUES (?, ?, ?, ?, ?, ?, 'manual', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        contactType,
        fullName,
        email,
        phone,
        countryCity,
        status,
        customerTier,
        shippingAddress,
        companyName,
        productionCategory,
        moq,
        brandOrStudioName,
        specialization,
        portfolioUrl,
        notes,
      )
      .run();

    // Keep legacy customers table in sync for Customer records with phone numbers
    if (contactType === 'Customer' && phone) {
      try {
        await env.DB.prepare(
          `INSERT INTO customers (phone, name, email, address, source, notes)
           VALUES (?, ?, ?, ?, 'manual', ?)
           ON CONFLICT(phone) DO UPDATE SET
             name = CASE WHEN excluded.name != '' THEN excluded.name ELSE customers.name END,
             email = CASE WHEN excluded.email != '' THEN excluded.email ELSE customers.email END,
             address = CASE WHEN excluded.address != '' THEN excluded.address ELSE customers.address END,
             notes = CASE WHEN excluded.notes != '' THEN excluded.notes ELSE customers.notes END,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`,
        )
          .bind(phone, fullName, email, shippingAddress, notes)
          .run();
      } catch {
        // non-blocking sync
      }
    }

    const saved = await env.DB.prepare('SELECT * FROM contacts WHERE id = ?')
      .bind(inserted.meta.last_row_id)
      .first<ContactDbRow>();
    return jsonResponse(saved, 201, request, env);
  }

  if ((request.method === 'PATCH' || request.method === 'PUT') && idParam) {
    const contactId = Number(idParam);
    if (!Number.isInteger(contactId) || contactId <= 0) {
      return jsonResponse({ detail: 'Invalid contact ID.' }, 400, request, env);
    }

    const existing = await env.DB.prepare('SELECT * FROM contacts WHERE id = ? AND deleted_at IS NULL')
      .bind(contactId)
      .first<ContactDbRow>();
    if (!existing) {
      return jsonResponse({ detail: 'Contact not found.' }, 404, request, env);
    }

    const payload = await parseJsonBody<Record<string, unknown>>(request);
    if (!payload) return jsonResponse({ detail: 'Invalid update payload.' }, 400, request, env);

    const nextType: ContactRole =
      typeof payload.contact_type === 'string' && VALID_CONTACT_ROLES.includes(payload.contact_type.trim() as ContactRole)
        ? (payload.contact_type.trim() as ContactRole)
        : existing.contact_type;
    const nextName = typeof payload.full_name === 'string' ? payload.full_name.trim().slice(0, 120) : existing.full_name;
    const nextEmail = typeof payload.email === 'string' ? payload.email.trim().slice(0, 140) : existing.email;
    if (nextEmail && !EMAIL_RE.test(nextEmail)) {
      return jsonResponse({ detail: 'Please enter a valid email address.' }, 400, request, env);
    }

    let nextPhone = existing.phone;
    if (typeof payload.phone === 'string') {
      const trimmedPhone = payload.phone.trim();
      if (!trimmedPhone) {
        nextPhone = '';
      } else {
        const normalized = normalizePhone(trimmedPhone);
        if (!normalized || normalized.length < 7 || normalized.length > 20) {
          return jsonResponse({ detail: 'Phone number must contain 7–20 digits.' }, 400, request, env);
        }
        nextPhone = normalized;
      }
    }

    const nextLocation =
      typeof payload.country_city === 'string' ? payload.country_city.trim().slice(0, 120) : existing.country_city;
    const nextStatus: ContactStatus =
      typeof payload.status === 'string' && VALID_CONTACT_STATUSES.includes(payload.status.trim() as ContactStatus)
        ? (payload.status.trim() as ContactStatus)
        : existing.status;

    const nextTier =
      typeof payload.customer_tier === 'string' ? payload.customer_tier.trim().slice(0, 40) : existing.customer_tier;
    const nextAddress =
      typeof payload.shipping_address === 'string'
        ? payload.shipping_address.trim().slice(0, 400)
        : existing.shipping_address;
    const nextCompany =
      typeof payload.company_name === 'string' ? payload.company_name.trim().slice(0, 140) : existing.company_name;
    const nextProdCat =
      typeof payload.production_category === 'string'
        ? payload.production_category.trim().slice(0, 120)
        : existing.production_category;
    const nextMoq = typeof payload.moq === 'string' ? payload.moq.trim().slice(0, 80) : existing.moq;
    const nextStudio =
      typeof payload.brand_or_studio_name === 'string'
        ? payload.brand_or_studio_name.trim().slice(0, 140)
        : existing.brand_or_studio_name;
    const nextSpec =
      typeof payload.specialization === 'string' ? payload.specialization.trim().slice(0, 120) : existing.specialization;
    const nextPortfolio =
      typeof payload.portfolio_url === 'string'
        ? sanitizePortfolioUrl(payload.portfolio_url)
        : existing.portfolio_url;
    const nextNotes = typeof payload.notes === 'string' ? payload.notes.trim().slice(0, 1000) : existing.notes;

    try {
      await env.DB.prepare(
        `UPDATE contacts
         SET contact_type = ?, full_name = ?, email = ?, phone = ?, country_city = ?, status = ?,
             customer_tier = ?, shipping_address = ?,
             company_name = ?, production_category = ?, moq = ?,
             brand_or_studio_name = ?, specialization = ?, portfolio_url = ?,
             notes = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ?`,
      )
        .bind(
          nextType,
          nextName,
          nextEmail,
          nextPhone,
          nextLocation,
          nextStatus,
          nextTier,
          nextAddress,
          nextCompany,
          nextProdCat,
          nextMoq,
          nextStudio,
          nextSpec,
          nextPortfolio,
          nextNotes,
          contactId,
        )
        .run();
    } catch {
      return jsonResponse({ detail: 'Another active Customer already uses that phone number.' }, 409, request, env);
    }

    const updated = await env.DB.prepare('SELECT * FROM contacts WHERE id = ?')
      .bind(contactId)
      .first<ContactDbRow>();
    return jsonResponse(updated, 200, request, env);
  }

  if (request.method === 'DELETE' && idParam) {
    const contactId = Number(idParam);
    if (!Number.isInteger(contactId) || contactId <= 0) {
      return jsonResponse({ detail: 'Invalid contact ID.' }, 400, request, env);
    }
    const url = new URL(request.url);
    if (url.searchParams.get('permanent') === '1') {
      await env.DB.prepare('DELETE FROM contacts WHERE id = ?').bind(contactId).run();
    } else {
      await env.DB.prepare(
        `UPDATE contacts
         SET deleted_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ? AND deleted_at IS NULL`,
      )
        .bind(contactId)
        .run();
    }
    return jsonResponse({ ok: true, id: contactId, deleted: true }, 200, request, env);
  }

  return jsonResponse({ detail: 'Method not allowed.' }, 405, request, env);
}

async function handleAdminContactsBulk(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return jsonResponse({ detail: 'Method not allowed.' }, 405, request, env);
  }
  const payload = await parseJsonBody<Record<string, unknown>>(request);
  if (!payload) return jsonResponse({ detail: 'Invalid bulk action payload.' }, 400, request, env);

  const action = typeof payload.action === 'string' ? payload.action.trim().toLowerCase() : '';
  const rawIds: unknown[] = Array.isArray(payload.ids) ? payload.ids : [];
  const ids = Array.from(
    new Set(rawIds.map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0)),
  ).slice(0, 200);

  if (ids.length === 0) {
    return jsonResponse({ detail: 'Select at least one contact.' }, 400, request, env);
  }

  const placeholders = ids.map(() => '?').join(', ');
  if (action === 'activate' || action === 'pending') {
    const nextStatus: ContactStatus = action === 'activate' ? 'Active' : 'Pending';
    await env.DB.prepare(
      `UPDATE contacts
       SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id IN (${placeholders}) AND deleted_at IS NULL`,
    )
      .bind(nextStatus, ...ids)
      .run();
    return jsonResponse({ ok: true, affected: ids.length, status: nextStatus }, 200, request, env);
  }

  if (action === 'delete') {
    await env.DB.prepare(
      `UPDATE contacts
       SET deleted_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id IN (${placeholders}) AND deleted_at IS NULL`,
    )
      .bind(...ids)
      .run();
    return jsonResponse({ ok: true, affected: ids.length, deleted: true }, 200, request, env);
  }

  return jsonResponse({ detail: 'Unsupported bulk action.' }, 400, request, env);
}

async function handleAdminContactsExport(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'GET') {
    return jsonResponse({ detail: 'Method not allowed.' }, 405, request, env);
  }
  const url = new URL(request.url);
  const { whereSql, orderSql, binds } = buildContactsQueryFilter(url);

  const rowsRes = await env.DB.prepare(`SELECT * FROM contacts ${whereSql} ${orderSql} LIMIT 5000`)
    .bind(...binds)
    .all<ContactDbRow>();

  const rows = rowsRes.results ?? [];
  const headers = [
    'ID',
    'Role',
    'Full Name',
    'Email',
    'Phone',
    'Location',
    'Status',
    'Customer Tier',
    'Shipping Address',
    'Company Name',
    'Production Category',
    'MOQ',
    'Brand / Studio Name',
    'Specialization',
    'Portfolio URL',
    'Notes',
    'Source',
    'Created At',
  ];

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(`${headers.map(escapeCsvField).join(',')}\n`));
      for (const r of rows) {
        const line = [
          r.id,
          r.contact_type,
          r.full_name,
          r.email,
          r.phone,
          r.country_city,
          r.status,
          r.customer_tier,
          r.shipping_address,
          r.company_name,
          r.production_category,
          r.moq,
          r.brand_or_studio_name,
          r.specialization,
          r.portfolio_url,
          r.notes,
          r.source,
          r.created_at,
        ]
          .map(escapeCsvField)
          .join(',');
        controller.enqueue(encoder.encode(`${line}\n`));
      }
      controller.close();
    },
  });

  const dateTag = new Date().toISOString().slice(0, 10);
  return new Response(stream, {
    status: 200,
    headers: {
      ...SECURITY_HEADERS,
      ...corsHeaders(request, env),
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="manzoor-contacts-${dateTag}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}

// ---------- Exclusive Jewelry Vault (Server-Side Access Code + Zero-Price API) ----------

const EXCLUSIVE_COOKIE_NAME = 'manzoor_exclusive_session';

function isExclusiveRoutePath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return (
    clean === '/exclusive' ||
    clean.startsWith('/exclusive/') ||
    clean === '/product/everyday-jewelry' ||
    clean.startsWith('/product/everyday-jewelry/') ||
    clean === '/product/jewelry' ||
    clean.startsWith('/product/jewelry/')
  );
}

function isExclusiveStaticImagePath(pathname: string): boolean {
  const lower = pathname.toLowerCase();
  return lower.startsWith('/images/products/everyday-') || lower.startsWith('/images/products/jewelry-');
}

async function computeExclusiveCookieToken(secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('manzoor:exclusive:v1'));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function resolveExclusiveAccessCode(env: Env): Promise<{ code: string; source: 'admin' | 'env' | 'none' }> {
  try {
    const row = await env.DB.prepare("SELECT access_code FROM exclusive_settings WHERE key = 'default'")
      .first<{ access_code: string }>();
    const dbCode = (row?.access_code ?? '').trim();
    if (dbCode) return { code: dbCode, source: 'admin' };
  } catch {
    // table may not exist in older local test runs; fall back to env var
  }
  const envCode = (env.EXCLUSIVE_ACCESS_CODE ?? '').trim();
  if (envCode) return { code: envCode, source: 'env' };
  return { code: '', source: 'none' };
}

async function isExclusiveUnlocked(request: Request, env: Env): Promise<boolean> {
  // Allow authenticated Admin requests (Bearer ADMIN_API_TOKEN) for admin preview/management
  const adminToken = (env.ADMIN_API_TOKEN ?? '').trim();
  if (adminToken) {
    const authHeader = request.headers.get('Authorization') ?? '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (bearer && timingSafeEqual(bearer, adminToken)) return true;
  }

  const { code: secret } = await resolveExclusiveAccessCode(env);
  if (!secret) return false;

  const cookies = parseCookieHeader(request.headers.get('Cookie') ?? '');
  const token = (cookies[EXCLUSIVE_COOKIE_NAME] ?? '').trim();
  if (!token) return false;

  const expected = await computeExclusiveCookieToken(secret);
  return timingSafeEqual(token, expected);
}

function buildExclusiveSetCookie(request: Request, value: string, maxAgeSeconds: number): string {
  const isHttps = new URL(request.url).protocol === 'https:';
  const parts = [
    `${EXCLUSIVE_COOKIE_NAME}=${value}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

function formatExclusiveProduct(row: ProductRow) {
  let gallery: string[] = [];
  try {
    const parsed = JSON.parse(row.gallery_json);
    if (Array.isArray(parsed)) {
      gallery = parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
    }
  } catch {
    // ignore malformed gallery JSON
  }
  if (!gallery.length && row.image) gallery = [row.image];

  // Strictly omit price, compare_at_price, and stock from Exclusive jewelry payloads
  return {
    id: row.id,
    slug: row.slug,
    sku: row.sku,
    category_slug: 'exclusive',
    category_name: 'Exclusive',
    name: row.name,
    subtitle: row.subtitle,
    description: row.description,
    material: row.material,
    dimensions: row.dimensions,
    price_display: 'Price on request',
    image: row.image,
    image_alt: row.image_alt,
    gallery,
    is_exclusive: true,
    sort_order: row.sort_order,
  };
}

async function handleExclusiveStatus(request: Request, env: Env): Promise<Response> {
  const unlocked = await isExclusiveUnlocked(request, env);
  return jsonResponse(
    { unlocked },
    200,
    request,
    env,
    { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' },
  );
}

async function handleExclusiveUnlock(request: Request, env: Env): Promise<Response> {
  const { code: expectedCode } = await resolveExclusiveAccessCode(env);
  if (!expectedCode) {
    return jsonResponse(
      { detail: 'Private access is currently by concierge appointment only. Please request access via WhatsApp.' },
      503,
      request,
      env,
      { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' },
    );
  }

  const payload = await parseJsonBody<Record<string, unknown>>(request);
  const submitted = typeof payload?.code === 'string' ? payload.code.trim() : '';
  if (!submitted || !timingSafeEqual(submitted, expectedCode)) {
    return jsonResponse(
      { detail: 'Invalid invitation code. Please check your code or request private access.' },
      401,
      request,
      env,
      { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' },
    );
  }

  const token = await computeExclusiveCookieToken(expectedCode);
  return jsonResponse(
    { unlocked: true },
    200,
    request,
    env,
    {
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      'Set-Cookie': buildExclusiveSetCookie(request, token, 60 * 60 * 24),
    },
  );
}

async function handleAdminExclusiveSettings(request: Request, env: Env): Promise<Response> {
  if (request.method === 'GET') {
    const resolved = await resolveExclusiveAccessCode(env);
    const row = await env.DB.prepare("SELECT access_code, updated_at FROM exclusive_settings WHERE key = 'default'")
      .first<{ access_code: string; updated_at: string }>();
    return jsonResponse(
      {
        configured: Boolean(resolved.code),
        source: resolved.source,
        has_admin_override: Boolean((row?.access_code ?? '').trim()),
        updated_at: row?.updated_at ?? '',
      },
      200,
      request,
      env,
      { 'Cache-Control': 'no-store' },
    );
  }

  if (request.method === 'PUT' || request.method === 'PATCH') {
    const payload = await parseJsonBody<Record<string, unknown>>(request);
    if (!payload) return jsonResponse({ detail: 'Invalid payload.' }, 400, request, env);
    const nextCode = typeof payload.access_code === 'string' ? payload.access_code.trim().slice(0, 80) : '';
    if (nextCode && nextCode.length < 4) {
      return jsonResponse({ detail: 'Invitation code must be at least 4 characters (or empty to use environment secret).' }, 400, request, env);
    }
    await env.DB.prepare(
      `INSERT INTO exclusive_settings (key, access_code, updated_at)
       VALUES ('default', ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
       ON CONFLICT(key) DO UPDATE SET
         access_code = excluded.access_code,
         updated_at = excluded.updated_at`,
    )
      .bind(nextCode)
      .run();
    const resolved = await resolveExclusiveAccessCode(env);
    return jsonResponse(
      {
        ok: true,
        configured: Boolean(resolved.code),
        source: resolved.source,
        has_admin_override: Boolean(nextCode),
      },
      200,
      request,
      env,
    );
  }

  return jsonResponse({ detail: 'Method not allowed.' }, 405, request, env);
}

async function handleExclusiveLock(request: Request, env: Env): Promise<Response> {
  return jsonResponse(
    { unlocked: false },
    200,
    request,
    env,
    {
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      'Set-Cookie': buildExclusiveSetCookie(request, '', 0),
    },
  );
}

async function handleGetExclusiveProducts(request: Request, env: Env): Promise<Response> {
  const unlocked = await isExclusiveUnlocked(request, env);
  if (!unlocked) {
    return jsonResponse(
      { unlocked: false, detail: 'Exclusive Collection — By invitation only.' },
      401,
      request,
      env,
      { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' },
    );
  }

  const rows = await env.DB.prepare(
    `SELECT p.*, c.name AS category_name
     FROM products p
     JOIN categories c ON c.slug = p.category_slug
     WHERE (COALESCE(c.is_exclusive, 0) = 1 OR c.slug IN ('everyday-jewelry', 'jewelry'))
       AND p.is_published = 1
     ORDER BY p.sort_order ASC, p.id ASC`,
  ).all<ProductRow>();

  return jsonResponse(
    {
      unlocked: true,
      products: (rows.results ?? []).map(formatExclusiveProduct),
    },
    200,
    request,
    env,
    { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' },
  );
}

async function handleGetExclusiveProductDetail(request: Request, env: Env, slug: string): Promise<Response> {
  const unlocked = await isExclusiveUnlocked(request, env);
  if (!unlocked) {
    return jsonResponse(
      { unlocked: false, detail: 'Exclusive Collection — By invitation only.' },
      401,
      request,
      env,
      { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' },
    );
  }

  const row = await env.DB.prepare(
    `SELECT p.*, c.name AS category_name
     FROM products p
     JOIN categories c ON c.slug = p.category_slug
     WHERE p.slug = ?
       AND (COALESCE(c.is_exclusive, 0) = 1 OR c.slug IN ('everyday-jewelry', 'jewelry'))
       AND p.is_published = 1`,
  )
    .bind(slug)
    .first<ProductRow>();

  if (!row) {
    return jsonResponse({ detail: 'Exclusive piece not found.' }, 404, request, env, {
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    });
  }

  const related = await env.DB.prepare(
    `SELECT p.*, c.name AS category_name
     FROM products p
     JOIN categories c ON c.slug = p.category_slug
     WHERE p.slug != ?
       AND (COALESCE(c.is_exclusive, 0) = 1 OR c.slug IN ('everyday-jewelry', 'jewelry'))
       AND p.is_published = 1
     ORDER BY p.sort_order ASC, p.id ASC
     LIMIT 4`,
  )
    .bind(row.slug)
    .all<ProductRow>();

  return jsonResponse(
    {
      unlocked: true,
      product: formatExclusiveProduct(row),
      related_products: (related.results ?? []).map(formatExclusiveProduct),
    },
    200,
    request,
    env,
    { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' },
  );
}

// ---------- Dynamic Sitemap, AI Catalog (/llms.txt), Merchant Feed & Edge GEO/SEO Injection ----------

const PAGE_CSP =
  "default-src 'self'; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://connect.facebook.net https://www.clarity.ms https://scripts.clarity.ms https://analytics.tiktok.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; connect-src 'self' https:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";

async function handleDynamicSitemap(env: Env): Promise<Response> {
  const origin = 'https://manzoorbd.com';
  const [cats, prods] = await Promise.all([
    env.DB.prepare(
      'SELECT slug FROM categories WHERE is_published = 1 AND COALESCE(is_exclusive, 0) = 0 ORDER BY sort_order ASC, id ASC',
    ).all<{ slug: string }>(),
    env.DB.prepare(
      `SELECT p.slug, p.category_slug, p.updated_at
       FROM products p
       JOIN categories c ON c.slug = p.category_slug
       WHERE p.is_published = 1 AND c.is_published = 1 AND COALESCE(c.is_exclusive, 0) = 0
       ORDER BY p.sort_order ASC, p.id ASC`,
    ).all<{ slug: string; category_slug: string; updated_at: string }>(),
  ]);

  const staticPaths = ['/', '/product/all', '/craft', '/care', '/shipping-returns', '/track-order', '/privacy'];
  const urls: string[] = [
    ...staticPaths.map((p) => `  <url><loc>${origin}${p}</loc></url>`),
    ...(cats.results ?? []).map((c) => `  <url><loc>${origin}/product/${encodeURIComponent(c.slug)}</loc></url>`),
    ...(prods.results ?? []).map((p) => {
      const lastmod = p.updated_at ? `<lastmod>${escapeHtml(p.updated_at.slice(0, 10))}</lastmod>` : '';
      return `  <url><loc>${origin}/product/${encodeURIComponent(p.category_slug)}/${encodeURIComponent(p.slug)}</loc>${lastmod}</url>`;
    }),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600',
      ...SECURITY_HEADERS,
    },
  });
}

async function handleLlmsTxt(env: Env, detailed: boolean): Promise<Response> {
  const origin = 'https://manzoorbd.com';
  const [cats, prods] = await Promise.all([
    env.DB.prepare(
      'SELECT slug, name, description FROM categories WHERE is_published = 1 AND COALESCE(is_exclusive, 0) = 0 ORDER BY sort_order ASC, id ASC',
    ).all<{
      slug: string;
      name: string;
      description: string;
    }>(),
    env.DB.prepare(
      `SELECT p.*, c.name AS category_name
       FROM products p
       JOIN categories c ON c.slug = p.category_slug
       WHERE p.is_published = 1 AND c.is_published = 1 AND COALESCE(c.is_exclusive, 0) = 0
       ORDER BY c.sort_order ASC, p.sort_order ASC, p.id ASC`,
    ).all<ProductRow>(),
  ]);

  const lines: string[] = [
    '# MANZOOR (manzoorbd.com)',
    '',
    '> Luxury Bangladeshi women’s hand bags and heritage silk & cashmere hijabs crafted for quiet elegance in Gulshan, Dhaka, Bangladesh.',
    '',
    '## Key Brand Facts',
    '- **Official Website:** https://manzoorbd.com/',
    '- **Location:** Gulshan, Dhaka 1212, Bangladesh',
    '- **Contact Email:** hello@manzoorbd.com',
    '- **WhatsApp Concierge & Private Viewing:** +8801534643289',
    '- **Payment Methods:** Cash on Delivery (with Dhaka Open-Box Inspection before payment), bKash, and International Bank Transfer for worldwide orders.',
    '- **Delivery Policy:** Complimentary white-glove delivery across Bangladesh (Dhaka & nationwide) and insured international shipping.',
    '- **Pricing Policy:** Direct luxury value with transparent everyday pricing in BDT (no artificial markups or slash-out discounts).',
    '- **Presentation:** Signature MANZOOR keepsake box, archival dust bag, authenticity & lifetime care card, and optional complimentary handwritten gift note.',
    '',
    '## Storefront Categories',
    ...(cats.results ?? []).map(
      (c) => `- [${c.name}](${origin}/product/${c.slug}): ${c.description || c.name}`,
    ),
    '',
    '## Published Collection',
  ];

  for (const row of prods.results ?? []) {
    const p = formatProduct(row);
    const url = `${origin}/product/${p.category_slug}/${p.slug}`;
    const priceText = `BDT ${Math.round(p.price).toLocaleString('en-US')} (৳${Math.round(p.price).toLocaleString('en-IN')})`;
    const availability = p.stock > 0 ? 'In Stock' : 'Reserved';
    if (detailed) {
      lines.push(
        `### ${p.name}`,
        `- **URL:** ${url}`,
        `- **Category:** ${p.category_name}`,
        `- **SKU:** ${p.sku}`,
        `- **Price:** ${priceText}`,
        `- **Availability:** ${availability}`,
        p.material ? `- **Material:** ${p.material}` : '',
        p.dimensions ? `- **Dimensions:** ${p.dimensions}` : '',
        p.subtitle ? `- **Summary:** ${p.subtitle}` : '',
        p.description ? `- **Details:** ${p.description}` : '',
        '',
      );
    } else {
      lines.push(
        `- [${p.name}](${url}) — ${p.category_name} · ${priceText} · ${availability}${p.material ? ` · ${p.material}` : ''}`,
      );
    }
  }

  lines.push(
    '',
    '## Key Storefront Pages',
    `- [All Creations](${origin}/product/all)`,
    `- [Craft & Materials](${origin}/craft)`,
    `- [Care Guide](${origin}/care)`,
    `- [Delivery & Exchange](${origin}/shipping-returns)`,
    `- [Track Order](${origin}/track-order)`,
    `- [XML Sitemap](${origin}/sitemap.xml)`,
    `- [Google Merchant Product Feed](${origin}/merchant-feed.xml)`,
    '',
  );

  return new Response(lines.filter((line) => line !== undefined).join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600',
      ...SECURITY_HEADERS,
    },
  });
}

async function handleMerchantFeed(env: Env): Promise<Response> {
  const origin = 'https://manzoorbd.com';
  const prods = await env.DB.prepare(
    `SELECT p.*, c.name AS category_name
     FROM products p
     JOIN categories c ON c.slug = p.category_slug
     WHERE p.is_published = 1 AND c.is_published = 1 AND COALESCE(c.is_exclusive, 0) = 0
     ORDER BY c.sort_order ASC, p.sort_order ASC, p.id ASC`,
  ).all<ProductRow>();

  const itemsXml = (prods.results ?? [])
    .map((row) => {
      const p = formatProduct(row);
      const link = `${origin}/product/${encodeURIComponent(p.category_slug)}/${encodeURIComponent(p.slug)}`;
      const img = /^https?:\/\//i.test(p.image) ? p.image : `${origin}${p.image}`;
      const availability = p.stock > 0 ? 'in_stock' : 'out_of_stock';
      const desc = `${p.subtitle ? `${p.subtitle}. ` : ''}${p.description || p.name}`;
      return [
        '    <item>',
        `      <g:id>${escapeHtml(p.sku || p.slug)}</g:id>`,
        `      <g:title>${escapeHtml(p.name)}</g:title>`,
        `      <g:description>${escapeHtml(desc.slice(0, 4500))}</g:description>`,
        `      <g:link>${escapeHtml(link)}</g:link>`,
        `      <g:image_link>${escapeHtml(img)}</g:image_link>`,
        `      <g:availability>${availability}</g:availability>`,
        `      <g:price>${Math.round(p.price)} BDT</g:price>`,
        '      <g:brand>MANZOOR</g:brand>',
        '      <g:condition>new</g:condition>',
        `      <g:product_type>${escapeHtml(p.category_name)}</g:product_type>`,
        p.material ? `      <g:material>${escapeHtml(p.material.slice(0, 180))}</g:material>` : '',
        '    </item>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>MANZOOR — Luxury Women's Hand Bags &amp; Hijab</title>
    <link>${origin}</link>
    <description>Official product feed for MANZOOR (Gulshan, Dhaka, Bangladesh).</description>
${itemsXml}
  </channel>
</rss>
`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600',
      ...SECURITY_HEADERS,
    },
  });
}

function serializeJsonLd(obj: unknown): string {
  return JSON.stringify(obj).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
}

function injectMetaTags(
  html: string,
  meta: {
    title: string;
    description: string;
    canonicalUrl: string;
    imageUrl: string;
    ogType?: string;
    noindex?: boolean;
    jsonLdBlocks?: unknown[];
    noscriptHtml?: string;
  },
): string {
  const title = escapeHtml(meta.title);
  const desc = escapeHtml(meta.description);
  const url = escapeHtml(meta.canonicalUrl);
  const img = escapeHtml(meta.imageUrl);
  const ogType = escapeHtml(meta.ogType ?? 'website');
  const robotsVal = meta.noindex ? 'noindex, nofollow' : 'index, follow';

  let out = html
    .replace(/<title>[^<]*<\/title>/i, `<title>${title}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/i, `<meta name="description" content="${desc}" />`)
    .replace(/<meta name="robots" content="[^"]*"\s*\/?>/i, `<meta name="robots" content="${robotsVal}" />`)
    .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/i, `<link rel="canonical" href="${url}" />`)
    .replace(/<meta property="og:url" content="[^"]*"\s*\/?>/i, `<meta property="og:url" content="${url}" />`)
    .replace(/<meta property="og:title" content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${title}" />`)
    .replace(/<meta property="og:description" content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${desc}" />`)
    .replace(/<meta property="og:type" content="[^"]*"\s*\/?>/i, `<meta property="og:type" content="${ogType}" />`)
    .replace(/<meta property="og:image" content="[^"]*"\s*\/?>/i, `<meta property="og:image" content="${img}" />`)
    .replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/i, `<meta name="twitter:title" content="${title}" />`)
    .replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/i, `<meta name="twitter:description" content="${desc}" />`)
    .replace(/<meta name="twitter:image" content="[^"]*"\s*\/?>/i, `<meta name="twitter:image" content="${img}" />`);

  if (meta.jsonLdBlocks && meta.jsonLdBlocks.length > 0) {
    const scripts = meta.jsonLdBlocks
      .map((block) => `<script type="application/ld+json">${serializeJsonLd(block)}</script>`)
      .join('\n    ');
    out = out.replace('</head>', `    ${scripts}\n  </head>`);
  }

  if (meta.noscriptHtml) {
    out = out.replace('</body>', `  <noscript>${meta.noscriptHtml}</noscript>\n</body>`);
  }

  return out;
}

async function handleProductPageHtml(request: Request, env: Env, pathname: string): Promise<Response | null> {
  if (!env.ASSETS) return null;
  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  const isExclusive = isExclusiveRoutePath(cleanPath);
  const isHome = cleanPath === '/';
  const detailMatch = !isExclusive ? cleanPath.match(/^\/product\/([^/]+)\/([^/]+)$/) : null;
  const categoryMatch = !isExclusive ? cleanPath.match(/^\/product\/([^/]+)$/) : null;
  if (!isExclusive && !isHome && !detailMatch && !categoryMatch) return null;

  const assetReq = new Request(new URL('/index.html', request.url), { method: 'GET' });
  const assetRes = await env.ASSETS.fetch(assetReq);
  if (!assetRes.ok) return null;

  const baseHtml = await assetRes.text();
  const origin = 'https://manzoorbd.com';

  let meta: {
    title: string;
    description: string;
    canonicalUrl: string;
    imageUrl: string;
    ogType?: string;
    noindex?: boolean;
    jsonLdBlocks?: unknown[];
    noscriptHtml?: string;
  } | null = null;

  if (isExclusive) {
    meta = {
      title: 'Exclusive Collection — By Invitation Only | MANZOOR',
      description: 'Exclusive Collection — By invitation only. Request private access from MANZOOR Gulshan, Dhaka.',
      canonicalUrl: `${origin}/exclusive`,
      imageUrl: `${origin}/images/og-cover.jpg`,
      noindex: true,
    };
  } else if (isHome) {
    const prods = await env.DB.prepare(
      `SELECT p.*, c.name AS category_name
       FROM products p
       JOIN categories c ON c.slug = p.category_slug
       WHERE p.is_published = 1 AND c.is_published = 1 AND COALESCE(c.is_exclusive, 0) = 0
       ORDER BY p.is_featured DESC, p.sort_order ASC, p.id ASC
       LIMIT 12`,
    ).all<ProductRow>();
    const items = (prods.results ?? []).map(formatProduct);

    meta = {
      title: 'MANZOOR (ManzoorBD) — Luxury Hand Bags & Hijab | Gulshan, Dhaka',
      description:
        'Official MANZOOR (ManzoorBD) store in Gulshan, Dhaka: architectural full-grain leather hand bags and heritage silk & cashmere hijabs with Dhaka Open-Box COD and complimentary Bangladesh delivery.',
      canonicalUrl: `${origin}/`,
      imageUrl: `${origin}/images/og-cover.jpg`,
      jsonLdBlocks: [
        {
          '@context': 'https://schema.org',
          '@type': 'LocalBusiness',
          name: 'MANZOOR',
          alternateName: ['ManzoorBD', 'Manzoor BD'],
          url: `${origin}/`,
          image: `${origin}/images/og-cover.jpg`,
          telephone: '+8801534643289',
          email: 'hello@manzoorbd.com',
          priceRange: '৳3,840 – ৳13,280',
          address: {
            '@type': 'PostalAddress',
            streetAddress: 'Gulshan',
            addressLocality: 'Dhaka',
            postalCode: '1212',
            addressCountry: 'BD',
          },
          areaServed: ['Dhaka', 'Bangladesh', 'Worldwide'],
        },
        {
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: 'MANZOOR Signature Creations',
          itemListElement: items.map((p, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            url: `${origin}/product/${p.category_slug}/${p.slug}`,
            name: p.name,
          })),
        },
      ],
      noscriptHtml: `<main><h1>MANZOOR — Gulshan, Dhaka, Bangladesh</h1><p>Luxury women's hand bags and silk &amp; cashmere hijabs with complimentary delivery across Bangladesh, Dhaka Open-Box Cash on Delivery, bKash, and worldwide shipping.</p><ul>${items
        .map(
          (p) =>
            `<li><a href="/product/${escapeHtml(p.category_slug)}/${escapeHtml(p.slug)}">${escapeHtml(p.name)}</a> — ৳${Math.round(p.price).toLocaleString('en-IN')} (${escapeHtml(p.category_name)})</li>`,
        )
        .join('')}</ul></main>`,
    };
  } else if (detailMatch) {
    const catSlug = decodeURIComponent(detailMatch[1]).trim().toLowerCase();
    const prodSlug = decodeURIComponent(detailMatch[2]).trim().toLowerCase();
    const row = await env.DB.prepare(
      `SELECT p.*, c.name AS category_name
       FROM products p
       JOIN categories c ON c.slug = p.category_slug
       WHERE p.slug = ? AND p.category_slug = ? AND p.is_published = 1 AND c.is_published = 1 AND COALESCE(c.is_exclusive, 0) = 0`,
    )
      .bind(prodSlug, catSlug)
      .first<ProductRow>();
    if (row) {
      const formatted = formatProduct(row);
      const absImg = /^https?:\/\//i.test(formatted.image) ? formatted.image : `${origin}${formatted.image}`;
      const priceText = `৳${Math.round(formatted.price).toLocaleString('en-IN')}`;
      const canonicalUrl = `${origin}/product/${formatted.category_slug}/${formatted.slug}`;
      const availability = formatted.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock';

      meta = {
        title: `${formatted.name} — ${priceText} | MANZOOR`,
        description: `${formatted.subtitle ? `${formatted.subtitle}. ` : ''}${formatted.description}`.slice(0, 180),
        canonicalUrl,
        imageUrl: absImg,
        ogType: 'product',
        jsonLdBlocks: [
          {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: formatted.name,
            description: formatted.description || formatted.subtitle,
            sku: formatted.sku,
            image: [absImg],
            category: formatted.category_name,
            material: formatted.material || undefined,
            brand: { '@type': 'Brand', name: 'MANZOOR' },
            offers: {
              '@type': 'Offer',
              url: canonicalUrl,
              priceCurrency: 'BDT',
              price: Math.round(formatted.price),
              availability,
              itemCondition: 'https://schema.org/NewCondition',
              seller: { '@type': 'Organization', name: 'MANZOOR', url: origin },
              shippingDetails: {
                '@type': 'OfferShippingDetails',
                shippingRate: { '@type': 'MonetaryAmount', value: 0, currency: 'BDT' },
                shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'BD' },
              },
            },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
              {
                '@type': 'ListItem',
                position: 2,
                name: formatted.category_name,
                item: `${origin}/product/${formatted.category_slug}`,
              },
              { '@type': 'ListItem', position: 3, name: formatted.name, item: canonicalUrl },
            ],
          },
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: [
              {
                '@type': 'Question',
                name: `Can I inspect the ${formatted.name} before paying Cash on Delivery in Dhaka?`,
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'Yes. Every Dhaka delivery includes Open-Box Inspection so you can check the material, stitching, and presentation before paying Cash on Delivery.',
                },
              },
              {
                '@type': 'Question',
                name: `What payment methods does MANZOOR accept in Bangladesh?`,
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'MANZOOR accepts Cash on Delivery (COD), bKash, and International Bank Transfer for worldwide orders, with complimentary delivery across Bangladesh.',
                },
              },
              {
                '@type': 'Question',
                name: `What is included inside the MANZOOR box for ${formatted.name}?`,
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'Every piece arrives in a signature MANZOOR keepsake box with an archival dust bag, authenticity and lifetime care card, and optional complimentary handwritten gift note.',
                },
              },
            ],
          },
        ],
        noscriptHtml: `<article><h1>${escapeHtml(formatted.name)}</h1><p>Price: ${priceText} (BDT ${Math.round(formatted.price)}) · SKU: ${escapeHtml(formatted.sku)} · Category: ${escapeHtml(formatted.category_name)}</p><p>${escapeHtml(formatted.subtitle)}</p><p>${escapeHtml(formatted.description)}</p>${formatted.material ? `<p>Material: ${escapeHtml(formatted.material)}</p>` : ''}${formatted.dimensions ? `<p>Dimensions: ${escapeHtml(formatted.dimensions)}</p>` : ''}<p>Available from MANZOOR, Gulshan, Dhaka 1212 with Dhaka Open-Box Cash on Delivery, bKash, and complimentary delivery across Bangladesh.</p></article>`,
      };
    }
  } else if (categoryMatch) {
    const catSlug = decodeURIComponent(categoryMatch[1]).trim().toLowerCase();
    if (catSlug === 'all') {
      const prods = await env.DB.prepare(
        `SELECT p.*, c.name AS category_name
         FROM products p
         JOIN categories c ON c.slug = p.category_slug
         WHERE p.is_published = 1 AND c.is_published = 1 AND COALESCE(c.is_exclusive, 0) = 0
         ORDER BY c.sort_order ASC, p.sort_order ASC`,
      ).all<ProductRow>();
      const items = (prods.results ?? []).map(formatProduct);
      meta = {
        title: 'All Creations — Hand Bags & Hijab | MANZOOR',
        description:
          'Explore MANZOOR creations rooted in Gulshan, Dhaka: full-grain calfskin hand bags and modest silk & cashmere hijabs.',
        canonicalUrl: `${origin}/product/all`,
        imageUrl: `${origin}/images/og-cover.jpg`,
        jsonLdBlocks: [
          {
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: 'All MANZOOR Creations',
            url: `${origin}/product/all`,
            mainEntity: {
              '@type': 'ItemList',
              itemListElement: items.map((p, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                url: `${origin}/product/${p.category_slug}/${p.slug}`,
                name: `${p.name} — ৳${Math.round(p.price).toLocaleString('en-IN')}`,
              })),
            },
          },
        ],
        noscriptHtml: `<main><h1>All MANZOOR Creations</h1><ul>${items
          .map(
            (p) =>
              `<li><a href="/product/${escapeHtml(p.category_slug)}/${escapeHtml(p.slug)}">${escapeHtml(p.name)}</a> — ৳${Math.round(p.price).toLocaleString('en-IN')}</li>`,
          )
          .join('')}</ul></main>`,
      };
    } else {
      const [cat, catProds] = await Promise.all([
        env.DB.prepare('SELECT * FROM categories WHERE slug = ? AND is_published = 1 AND COALESCE(is_exclusive, 0) = 0')
          .bind(catSlug)
          .first<CategoryRow>(),
        env.DB.prepare(
          `SELECT p.*, c.name AS category_name
           FROM products p
           JOIN categories c ON c.slug = p.category_slug
           WHERE p.category_slug = ? AND p.is_published = 1 AND c.is_published = 1 AND COALESCE(c.is_exclusive, 0) = 0
           ORDER BY p.sort_order ASC, p.id ASC`,
        )
          .bind(catSlug)
          .all<ProductRow>(),
      ]);
      if (cat) {
        const items = (catProds.results ?? []).map(formatProduct);
        const absImg = /^https?:\/\//i.test(cat.image) ? cat.image : `${origin}${cat.image}`;
        const canonicalUrl = `${origin}/product/${cat.slug}`;
        meta = {
          title: `${cat.name} — MANZOOR Gulshan, Dhaka`,
          description: cat.description || `${cat.name} — ${cat.note}`,
          canonicalUrl,
          imageUrl: absImg,
          jsonLdBlocks: [
            {
              '@context': 'https://schema.org',
              '@type': 'CollectionPage',
              name: `${cat.name} | MANZOOR`,
              description: cat.description || cat.note,
              url: canonicalUrl,
              mainEntity: {
                '@type': 'ItemList',
                itemListElement: items.map((p, idx) => ({
                  '@type': 'ListItem',
                  position: idx + 1,
                  url: `${origin}/product/${p.category_slug}/${p.slug}`,
                  name: `${p.name} — ৳${Math.round(p.price).toLocaleString('en-IN')}`,
                })),
              },
            },
            {
              '@context': 'https://schema.org',
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
                { '@type': 'ListItem', position: 2, name: cat.name, item: canonicalUrl },
              ],
            },
          ],
          noscriptHtml: `<main><h1>${escapeHtml(cat.name)} — MANZOOR Dhaka</h1><p>${escapeHtml(cat.description || cat.note)}</p><ul>${items
            .map(
              (p) =>
                `<li><a href="/product/${escapeHtml(p.category_slug)}/${escapeHtml(p.slug)}">${escapeHtml(p.name)}</a> — ৳${Math.round(p.price).toLocaleString('en-IN')}</li>`,
            )
            .join('')}</ul></main>`,
        };
      }
    }
  }

  const finalHtml = meta ? injectMetaTags(baseHtml, meta) : baseHtml;
  const headers = new Headers(assetRes.headers);
  headers.set('Content-Type', 'text/html; charset=utf-8');
  if (isExclusive) {
    headers.set('Cache-Control', 'no-store');
    headers.set('X-Robots-Tag', 'noindex, nofollow');
  } else {
    headers.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  }
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    headers.set(k, v);
  }
  headers.set('Content-Security-Policy', PAGE_CSP);
  return new Response(finalHtml, { status: 200, headers });
}

// ---------- Router ----------

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: { ...SECURITY_HEADERS, ...corsHeaders(request, env) } });
    }

    const url = new URL(request.url);
    if (url.hostname === 'www.manzoorbd.com') {
      url.hostname = 'manzoorbd.com';
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 301);
    }
    const pathname = url.pathname;

    if ((pathname === '/health' || pathname === '/health/') && request.method === 'GET') {
      return handleHealth(request, env);
    }

    if (pathname === '/sitemap.xml' && (request.method === 'GET' || request.method === 'HEAD')) {
      return handleDynamicSitemap(env);
    }

    if ((pathname === '/llms.txt' || pathname === '/llms-full.txt') && (request.method === 'GET' || request.method === 'HEAD')) {
      return handleLlmsTxt(env, pathname === '/llms-full.txt');
    }

    if (pathname === '/merchant-feed.xml' && (request.method === 'GET' || request.method === 'HEAD')) {
      return handleMerchantFeed(env);
    }

    // Server-side gate for static jewelry images so logged-out visitors cannot access them directly
    if (isExclusiveStaticImagePath(pathname) && (request.method === 'GET' || request.method === 'HEAD')) {
      const unlocked = await isExclusiveUnlocked(request, env);
      if (!unlocked) {
        return jsonResponse({ detail: 'Not found.' }, 404, request, env, {
          'Cache-Control': 'no-store',
          'X-Robots-Tag': 'noindex, nofollow',
        });
      }
      if (env.ASSETS) {
        const assetRes = await env.ASSETS.fetch(request);
        const headers = new Headers(assetRes.headers);
        headers.set('Cache-Control', 'private, no-store');
        headers.set('X-Robots-Tag', 'noindex, nofollow');
        return new Response(assetRes.body, { status: assetRes.status, headers });
      }
      return jsonResponse({ detail: 'Not found.' }, 404, request, env);
    }

    if (pathname.startsWith('/media/') && (request.method === 'GET' || request.method === 'HEAD')) {
      return handleServeMedia(request, env, pathname.slice('/media/'.length));
    }

    // Exclusive Vault APIs (server-side access code + HttpOnly cookie, zero prices)
    if ((pathname === '/api/v1/exclusive/status' || pathname === '/api/v1/exclusive/status/') && request.method === 'GET') {
      return handleExclusiveStatus(request, env);
    }
    if ((pathname === '/api/v1/exclusive/unlock' || pathname === '/api/v1/exclusive/unlock/') && request.method === 'POST') {
      return handleExclusiveUnlock(request, env);
    }
    if ((pathname === '/api/v1/exclusive/lock' || pathname === '/api/v1/exclusive/lock/') && request.method === 'POST') {
      return handleExclusiveLock(request, env);
    }
    if ((pathname === '/api/v1/exclusive/products' || pathname === '/api/v1/exclusive/products/') && request.method === 'GET') {
      return handleGetExclusiveProducts(request, env);
    }
    const exclusiveDetailMatch = pathname.match(/^\/api\/v1\/exclusive\/products\/([^/]+)\/?$/);
    if (exclusiveDetailMatch && request.method === 'GET') {
      return handleGetExclusiveProductDetail(request, env, decodeURIComponent(exclusiveDetailMatch[1]));
    }

    // Public Storefront APIs
    if ((pathname === '/api/v1/brand' || pathname === '/api/v1/brand/') && request.method === 'GET') {
      return handleGetBrand(request, env);
    }
    if (
      (pathname === '/api/v1/categories' || pathname === '/api/v1/categories/' || pathname === '/api/v1/collections' || pathname === '/api/v1/collections/') &&
      request.method === 'GET'
    ) {
      return handleGetCategories(request, env);
    }
    if ((pathname === '/api/v1/products' || pathname === '/api/v1/products/') && request.method === 'GET') {
      return handleGetProducts(request, env);
    }
    const productDetailMatch = pathname.match(/^\/api\/v1\/products\/([^/]+)\/?$/);
    if (productDetailMatch && request.method === 'GET') {
      return handleGetProductDetail(request, env, decodeURIComponent(productDetailMatch[1]));
    }
    if ((pathname === '/api/v1/orders' || pathname === '/api/v1/orders/') && request.method === 'POST') {
      return handleCreateOrder(request, env, ctx);
    }
    if ((pathname === '/api/v1/orders/track' || pathname === '/api/v1/orders/track/') && request.method === 'GET') {
      return handleTrackOrder(request, env);
    }
    if ((pathname === '/api/v1/chatbot/config' || pathname === '/api/v1/chatbot/config/') && request.method === 'GET') {
      return handleGetPublicChatbotConfig(request, env);
    }
    if (pathname === '/api/v1/messages' || pathname === '/api/v1/messages/') {
      if (request.method === 'GET') return handleGetCustomerMessages(request, env);
      if (request.method === 'POST') return handleSendCustomerMessage(request, env, ctx);
    }
    if ((pathname === '/api/v1/inquiries' || pathname === '/api/v1/inquiries/') && request.method === 'POST') {
      return handleCreateInquiry(request, env);
    }
    if (
      (pathname === '/api/tracking/event' ||
        pathname === '/api/tracking/event/' ||
        pathname === '/api/v1/tracking/event' ||
        pathname === '/api/v1/tracking/event/') &&
      request.method === 'POST'
    ) {
      return handleTrackEvent(request, env, ctx);
    }
    if (
      (pathname === '/api/v1/tracking/public-config' || pathname === '/api/v1/tracking/public-config/') &&
      request.method === 'GET'
    ) {
      return handlePublicTrackingConfig(request, env);
    }
    if ((pathname === '/api/v1/leads/partial' || pathname === '/api/v1/leads/partial/') && request.method === 'POST') {
      return handlePartialLead(request, env);
    }

    // Admin Contacts alias (/api/admin/contacts* -> same Bearer-protected handlers as /api/v1/admin/contacts*)
    if (pathname.startsWith('/api/admin/contacts')) {
      const authError = requireAdmin(request, env);
      if (authError) return authError;

      if (pathname === '/api/admin/contacts/export' || pathname === '/api/admin/contacts/export/') {
        return handleAdminContactsExport(request, env);
      }
      if (pathname === '/api/admin/contacts/bulk' || pathname === '/api/admin/contacts/bulk/') {
        return handleAdminContactsBulk(request, env);
      }
      if (pathname === '/api/admin/contacts' || pathname === '/api/admin/contacts/') {
        return handleAdminContacts(request, env);
      }
      const contactAliasMatch = pathname.match(/^\/api\/admin\/contacts\/(\d+)\/?$/);
      if (contactAliasMatch) return handleAdminContacts(request, env, contactAliasMatch[1]);
      return jsonResponse({ detail: 'Admin contacts endpoint not found.' }, 404, request, env);
    }

    // Admin APIs (Bearer ADMIN_API_TOKEN)
    if (pathname.startsWith('/api/v1/admin/')) {
      const authError = requireAdmin(request, env);
      if (authError) return authError;

      if ((pathname === '/api/v1/admin/auth/verify' || pathname === '/api/v1/admin/auth/verify/') && request.method === 'GET') {
        return jsonResponse({ ok: true }, 200, request, env);
      }
      if (
        (pathname === '/api/v1/admin/notifications/status' || pathname === '/api/v1/admin/notifications/status/') &&
        request.method === 'GET'
      ) {
        return handleAdminNotificationStatus(request, env);
      }
      if (
        (pathname === '/api/v1/admin/notifications/test' || pathname === '/api/v1/admin/notifications/test/') &&
        request.method === 'POST'
      ) {
        return handleAdminNotificationTest(request, env);
      }
      if ((pathname === '/api/v1/admin/stats' || pathname === '/api/v1/admin/stats/') && request.method === 'GET') {
        return handleAdminStats(request, env);
      }
      if ((pathname === '/api/v1/admin/analytics' || pathname === '/api/v1/admin/analytics/') && request.method === 'GET') {
        return handleAdminAnalytics(request, env);
      }
      if (pathname === '/api/v1/admin/leads' || pathname === '/api/v1/admin/leads/') {
        return handleAdminLeads(request, env);
      }
      const leadMatch = pathname.match(/^\/api\/v1\/admin\/leads\/(\d+)\/?$/);
      if (leadMatch) return handleAdminLeads(request, env, leadMatch[1]);
      if (pathname === '/api/v1/admin/customers' || pathname === '/api/v1/admin/customers/') {
        return handleAdminCustomers(request, env);
      }
      const customerMatch = pathname.match(/^\/api\/v1\/admin\/customers\/(\d+)\/?$/);
      if (customerMatch) return handleAdminCustomers(request, env, customerMatch[1]);
      if (pathname === '/api/v1/admin/contacts/export' || pathname === '/api/v1/admin/contacts/export/') {
        return handleAdminContactsExport(request, env);
      }
      if (pathname === '/api/v1/admin/contacts/bulk' || pathname === '/api/v1/admin/contacts/bulk/') {
        return handleAdminContactsBulk(request, env);
      }
      if (pathname === '/api/v1/admin/contacts' || pathname === '/api/v1/admin/contacts/') {
        return handleAdminContacts(request, env);
      }
      const contactMatch = pathname.match(/^\/api\/v1\/admin\/contacts\/(\d+)\/?$/);
      if (contactMatch) return handleAdminContacts(request, env, contactMatch[1]);
      if (pathname === '/api/v1/admin/tracking-settings' || pathname === '/api/v1/admin/tracking-settings/') {
        return handleAdminTrackingSettings(request, env);
      }
      if (pathname === '/api/v1/admin/exclusive-settings' || pathname === '/api/v1/admin/exclusive-settings/') {
        return handleAdminExclusiveSettings(request, env);
      }
      if (pathname === '/api/v1/admin/brand' || pathname === '/api/v1/admin/brand/') {
        if (request.method === 'GET') return handleGetBrand(request, env, true);
        if (request.method === 'PUT' || request.method === 'PATCH') return handleAdminUpdateBrand(request, env);
      }
      if (pathname === '/api/v1/admin/chatbot' || pathname === '/api/v1/admin/chatbot/') {
        return handleAdminChatbotSettings(request, env);
      }
      if ((pathname === '/api/v1/admin/chatbot/test' || pathname === '/api/v1/admin/chatbot/test/') && request.method === 'POST') {
        return handleAdminChatbotTest(request, env);
      }

      if (pathname === '/api/v1/admin/categories' || pathname === '/api/v1/admin/categories/') {
        return handleAdminCategories(request, env);
      }
      const catMatch = pathname.match(/^\/api\/v1\/admin\/categories\/([^/]+)\/?$/);
      if (catMatch) return handleAdminCategories(request, env, decodeURIComponent(catMatch[1]));

      if (pathname === '/api/v1/admin/products' || pathname === '/api/v1/admin/products/') {
        return handleAdminProducts(request, env);
      }
      const prodMatch = pathname.match(/^\/api\/v1\/admin\/products\/([^/]+)\/?$/);
      if (prodMatch) return handleAdminProducts(request, env, decodeURIComponent(prodMatch[1]));

      if (pathname === '/api/v1/admin/orders' || pathname === '/api/v1/admin/orders/') {
        return handleAdminOrders(request, env);
      }
      const orderMatch = pathname.match(/^\/api\/v1\/admin\/orders\/(\d+)\/?$/);
      if (orderMatch) return handleAdminOrders(request, env, orderMatch[1]);

      if (pathname === '/api/v1/admin/messages' || pathname === '/api/v1/admin/messages/') {
        return handleAdminMessages(request, env);
      }
      if ((pathname === '/api/v1/admin/messages/reply' || pathname === '/api/v1/admin/messages/reply/') && request.method === 'POST') {
        return handleAdminMessages(request, env);
      }
      const msgStateMatch = pathname.match(/^\/api\/v1\/admin\/messages\/([^/]+)\/state\/?$/);
      if (msgStateMatch) {
        return handleAdminThreadState(request, env, decodeURIComponent(msgStateMatch[1]));
      }
      const msgPhoneMatch = pathname.match(/^\/api\/v1\/admin\/messages\/([^/]+)\/?$/);
      if (msgPhoneMatch && request.method === 'GET') {
        return handleAdminMessages(request, env, decodeURIComponent(msgPhoneMatch[1]));
      }

      if (pathname === '/api/v1/admin/inquiries' || pathname === '/api/v1/admin/inquiries/') {
        return handleAdminInquiries(request, env);
      }
      const inquiryMatch = pathname.match(/^\/api\/v1\/admin\/inquiries\/(\d+)\/?$/);
      if (inquiryMatch) return handleAdminInquiries(request, env, inquiryMatch[1]);

      if (pathname === '/api/v1/admin/media' || pathname === '/api/v1/admin/media/') {
        if (request.method === 'GET') return handleAdminListMedia(request, env);
        if (request.method === 'POST') return handleAdminUploadMedia(request, env);
      }
      if (pathname.startsWith('/api/v1/admin/media/') && request.method === 'DELETE') {
        return handleAdminDeleteMedia(request, env, pathname.slice('/api/v1/admin/media/'.length));
      }

      return jsonResponse({ detail: 'Admin endpoint not found.' }, 404, request, env);
    }

    if (pathname.startsWith('/api/')) {
      return jsonResponse({ detail: 'Not found.' }, 404, request, env);
    }

    if (
      (pathname === '/' || pathname.startsWith('/product/') || isExclusiveRoutePath(pathname)) &&
      (request.method === 'GET' || request.method === 'HEAD')
    ) {
      const seoRes = await handleProductPageHtml(request, env, pathname);
      if (seoRes) return seoRes;
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return jsonResponse({ detail: 'Not found.' }, 404, request, env);
  },
} satisfies ExportedHandler<Env>;
