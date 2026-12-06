export type BrandContent = {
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
  international_payment_info?: string;
  updated_at?: string;
};

export type Category = {
  id: number;
  slug: string;
  number: string;
  name: string;
  note: string;
  description: string;
  image: string;
  image_alt: string;
  sort_order: number;
  is_published: boolean;
  product_count: number;
};

export type Product = {
  id: number;
  slug: string;
  sku: string;
  category_slug: string;
  category_name: string;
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
  gallery: string[];
  is_featured: boolean;
  is_published: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
};

export type ProductDetailResponse = {
  product: Product;
  category: Category | null;
  related_products: Product[];
};

export type OrderItemInput = {
  slug: string;
  quantity: number;
};

export type CreateOrderPayload = {
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  delivery_zone: 'inside_dhaka' | 'outside_dhaka' | 'international';
  country?: string;
  shipping_address: string;
  order_note?: string;
  payment_method: 'cod' | 'bkash' | 'international';
  bkash_sender?: string;
  bkash_trx_id?: string;
  payment_reference?: string;
  items: OrderItemInput[];
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  landing_page?: string;
  referrer?: string;
  attribution_ref?: string;
  event_id?: string;
  fbp?: string;
  fbc?: string;
  session_id?: string;
  device_type?: 'mobile' | 'desktop';
};

export type OrderItem = {
  id?: number;
  product_slug: string;
  product_name: string;
  product_image: string;
  category_slug?: string;
  unit_price: number;
  quantity: number;
  line_total: number;
};

export type OrderRecord = {
  id: number;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  delivery_zone: 'inside_dhaka' | 'outside_dhaka' | 'international';
  country?: string;
  shipping_address: string;
  order_note?: string;
  payment_method: 'cod' | 'bkash' | 'international';
  bkash_number?: string;
  bkash_sender: string;
  bkash_trx_id: string;
  payment_reference?: string;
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
  created_at?: string;
  items: OrderItem[];
};

export type ChatMessage = {
  id: number;
  phone: string;
  customer_name: string;
  sender: 'customer' | 'admin';
  message: string;
  is_read_by_admin?: number;
  is_ai?: number;
  needs_human?: number;
  created_at: string;
};

export type ChatThreadState = {
  ai_paused: boolean;
  needs_human: boolean;
  handoff_reason?: string;
};

export type SendCustomerMessageResponse = ChatMessage & {
  reply?: ChatMessage | null;
  handoff?: boolean;
  ai_paused?: boolean;
};

export type AdminChatThread = {
  phone: string;
  customer_name: string | null;
  message_count: number;
  unread_count: number;
  last_at: string;
  last_message: string;
  last_sender: 'customer' | 'admin';
  last_is_ai?: number;
  ai_paused?: number;
  needs_human?: number;
  handoff_reason?: string;
};

export type PublicChatbotConfig = {
  enabled: boolean;
  ai_available: boolean;
  is_prelaunch?: boolean;
  bot_name: string;
  welcome_message: string;
  quick_replies: string[];
};

export type ChatbotCatalogMode = 'auto' | 'prelaunch' | 'all_published';

export type AdminChatbotSettings = {
  enabled: boolean;
  api_key_configured: boolean;
  api_key_source: 'admin' | 'env' | 'none';
  api_key_masked: string;
  has_saved_admin_key: boolean;
  has_env_secret_key: boolean;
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
  quick_replies: string[];
  include_live_catalog: boolean;
  auto_pause_on_admin_reply: boolean;
  max_history_messages: number;
  catalog_mode: ChatbotCatalogMode;
  prelaunch_message: string;
  real_product_count: number;
  is_prelaunch_active: boolean;
  updated_at?: string;
};

export type AdminChatbotUpdatePayload = Partial<
  Omit<
    AdminChatbotSettings,
    | 'api_key_configured'
    | 'api_key_source'
    | 'api_key_masked'
    | 'has_saved_admin_key'
    | 'has_env_secret_key'
    | 'real_product_count'
    | 'is_prelaunch_active'
    | 'updated_at'
  >
> & {
  gemini_api_key?: string;
  clear_api_key?: boolean;
};

export type AdminChatbotTestResult = {
  ok: boolean;
  reply: string;
  handoff: boolean;
  handoff_reason: string;
  endpoint_used?: string;
  model_used?: string;
  error?: string;
};

export type ContactInquiry = {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  website: string;
};

export type AdminInquiryRecord = {
  id: number;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: 'new' | 'in_progress' | 'resolved';
  created_at: string;
};

export type AdminStats = {
  revenue: {
    total: number;
    confirmed: number;
    pending: number;
    cod: number;
    bkash: number;
    international?: number;
    average_order_value: number;
  };
  orders: {
    total: number;
    pending: number;
    confirmed: number;
    processing: number;
    shipped: number;
    delivered: number;
    cancelled: number;
    bkash_pending_verification: number;
  };
  catalog: {
    total_categories: number;
    total_products: number;
    published_products: number;
    low_stock_count: number;
    out_of_stock_count: number;
    total_inventory_units: number;
  };
  communications: {
    unread_messages: number;
    total_conversations: number;
    handoff_conversations?: number;
    new_inquiries: number;
  };
  channel_sales?: Array<{
    channel: string;
    medium: string;
    orders_count: number;
    revenue: number;
  }>;
  product_sales: Array<{
    product_slug: string;
    product_name: string;
    category_slug: string;
    price: number;
    stock: number;
    units_sold: number;
    revenue: number;
  }>;
  daily_sales: Array<{
    day: string;
    orders_count: number;
    revenue: number;
  }>;
  recent_orders: Array<{
    id: number;
    order_number: string;
    customer_name: string;
    customer_phone: string;
    payment_method: 'cod' | 'bkash';
    bkash_trx_id: string;
    payment_status: string;
    status: string;
    total: number;
    utm_source?: string;
    attribution_ref?: string;
    created_at: string;
  }>;
};

export const AVAILABLE_PRODUCT_IMAGES = [
  '/images/products/bag-emerald-flap-tote.webp',
  '/images/products/hero-emerald-tote.webp',
  '/images/products/bag-cognac-tote.webp',
  '/images/products/bag-ivory-satchel.webp',
  '/images/products/bag-espresso-clutch.webp',
  '/images/products/scarf-jamdani-silk.webp',
  '/images/products/scarf-emerald-shawl.webp',
  '/images/products/scarf-champagne-stole.webp',
];

export const DEFAULT_BRAND_CONTENT: BrandContent = {
  key: 'home',
  announcement: 'Complimentary White-Glove Delivery in Bangladesh · Worldwide Shipping · Lifetime Care',
  bangla_tagline: 'যত্নে গড়া আভিজাত্য',
  hero_eyebrow: 'The MANZOOR collection · Gulshan, Dhaka',
  hero_title: 'The art of carrying',
  hero_accent: 'beautifully.',
  hero_description: 'A considered collection of women’s hand bags and modest hijabs—shaped by quiet confidence, enduring design, and the artistry of Bangladesh.',
  hero_image: '/images/products/bag-emerald-flap-tote.webp',
  hero_image_alt: 'Deep emerald structured calfskin leather handbag with tailored front flip cover on travertine stone',
  collection_eyebrow: 'Curated by category',
  collection_heading: 'Shop the collection',
  collection_description: 'Explore our two signature collections—handcrafted leather hand bags and modest silk & cashmere hijabs, backed by complimentary lifetime care.',
  story_eyebrow: 'Our point of view',
  story_heading: 'Beautifully made. Unmistakably yours.',
  story_body: 'MANZOOR is a Dhaka luxury house rooted in Gulshan and devoted to permanence: full-grain Italian and Tuscan leather hand bags and breathable Jamdani silk and cashmere hijabs crafted for Bangladeshi women. Every numbered piece is priced transparently for enduring value and accompanied by complimentary lifetime care.',
  story_image: '/images/products/scarf-jamdani-silk.webp',
  story_image_alt: 'Handwoven deep wine and antique-gold Jamdani silk hijab and scarf',
  contact_heading: 'The finest details speak softly.',
  contact_description: 'For private viewings in Gulshan, custom inquiries, or personal assistance with your order, our Dhaka studio team is here for you.',
  contact_email: 'hello@manzoorbd.com',
  contact_phone: '+8801534643289',
  bkash_number: '01762049799',
  whatsapp_number: '+8801534643289',
  delivery_inside_dhaka: 0,
  delivery_outside_dhaka: 0,
  instagram_url: '',
  facebook_url: 'https://www.facebook.com/manzoorbdltd/',
  studio_address: 'Gulshan, Dhaka 1212, Bangladesh',
  international_payment_info:
    'Bank Name: [Update in Admin -> Store & Content]\nAccount Name: MANZOOR\nAccount Number: [Account Number]\nSWIFT Code: [SWIFT Code]\nBranch: Gulshan, Dhaka, Bangladesh',
};

export type CurrencyCode = 'BDT' | 'USD' | 'GBP';

const CURRENCY_RATES: Record<CurrencyCode, number> = {
  BDT: 1,
  USD: 122,
  GBP: 155,
};

const apiBase = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/+$/, '');
const mediaBase = (import.meta.env.VITE_MEDIA_BASE_URL || '').trim().replace(/\/+$/, '');

export function resolveMediaUrl(src: string): string {
  if (!src) return src;
  if (/^https?:\/\//i.test(src)) return src;
  if (!mediaBase) return src;
  if (src.startsWith('/media/')) return `${mediaBase}/${src.slice('/media/'.length)}`;
  if (src.startsWith('/images/')) return `${mediaBase}${src}`;
  return src;
}

export function formatBDT(amount: number): string {
  return `৳${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatDisplayPrice(bdtAmount: number, currency: CurrencyCode = 'BDT'): string {
  if (currency === 'USD') {
    const usd = Math.round(bdtAmount / CURRENCY_RATES.USD);
    return `~$${usd.toLocaleString('en-US')} USD`;
  }
  if (currency === 'GBP') {
    const gbp = Math.round(bdtAmount / CURRENCY_RATES.GBP);
    return `~£${gbp.toLocaleString('en-GB')} GBP`;
  }
  return formatBDT(bdtAmount);
}

export function formatWhatsAppUrl(rawPhone: string, text?: string, includeAttributionRef = true): string {
  const digits = (rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  const intl = digits.startsWith('880') ? digits : digits.startsWith('0') ? `88${digits}` : digits;
  let finalMessage = (text || '').trim();
  if (finalMessage && includeAttributionRef && !/\[Ref:/i.test(finalMessage) && typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem('manzoor_attribution_v1');
      const parsed = raw ? (JSON.parse(raw) as { attribution_ref?: string }) : null;
      const refCode = parsed?.attribution_ref?.trim() || 'DIRECT';
      finalMessage = `${finalMessage} [Ref: ${refCode}]`;
    } catch {
      // ignore storage access issues
    }
  }
  const query = finalMessage ? `?text=${encodeURIComponent(finalMessage)}` : '';
  return `https://wa.me/${intl}${query}`;
}

export type TrackedOrder = {
  order_number: string;
  customer_name: string;
  delivery_zone: 'inside_dhaka' | 'outside_dhaka' | 'international';
  country: string;
  payment_method: 'cod' | 'bkash' | 'international';
  payment_status: 'unpaid' | 'pending_verification' | 'verified' | 'refunded';
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  total: number;
  created_at: string;
  updated_at: string;
  items: Array<{
    product_slug: string;
    product_name: string;
    product_image: string;
    unit_price: number;
    quantity: number;
    line_total: number;
  }>;
};

export type AdminNotificationStatus = {
  admin_whatsapp: string;
  whatsapp_callmebot_configured: boolean;
  whatsapp_cloud_configured: boolean;
  webhook_configured: boolean;
  brevo_email_configured: boolean;
};

async function request<T>(path: string, init?: RequestInit, token?: string, timeoutMs = 12000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${apiBase}${path}`, {
      ...init,
      signal: init?.signal ?? controller.signal,
      headers: {
        Accept: 'application/json',
        ...(init?.body && !(init.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init?.headers,
      },
    });
    if (!response.ok) {
      let detail = `Request failed (${response.status}). Please try again.`;
      try {
        const body: unknown = await response.json();
        if (typeof body === 'object' && body !== null && 'detail' in body && typeof body.detail === 'string') {
          detail = body.detail;
        } else if (typeof body === 'object' && body !== null) {
          const messages = Object.values(body).flatMap((value) =>
            Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [],
          );
          if (messages.length) detail = messages.join(' ');
        }
      } catch {
        // fallback message
      }
      throw new Error(detail);
    }
    return response.json() as Promise<T>;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('Request timed out. Please check your connection and try again.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// Public API
export const getBrandContent = () => request<BrandContent>('/brand/');
export const getCategories = () => request<Category[]>('/categories/');
export const getProducts = (params?: { category?: string; featured?: boolean; search?: string; sort?: string }) => {
  const sp = new URLSearchParams();
  if (params?.category) sp.set('category', params.category);
  if (params?.featured) sp.set('featured', '1');
  if (params?.search) sp.set('search', params.search);
  if (params?.sort) sp.set('sort', params.sort);
  const qs = sp.toString();
  return request<Product[]>(`/products/${qs ? `?${qs}` : ''}`);
};
export const getProductDetail = (slug: string, category?: string) => {
  const sp = new URLSearchParams();
  if (category && category !== 'all') sp.set('category', category);
  const qs = sp.toString();
  return request<ProductDetailResponse>(`/products/${encodeURIComponent(slug)}/${qs ? `?${qs}` : ''}`);
};
export const createOrder = (payload: CreateOrderPayload) =>
  request<OrderRecord>('/orders/', { method: 'POST', body: JSON.stringify(payload) });
export const trackOrder = (orderNumber: string, phone: string) =>
  request<TrackedOrder>(
    `/orders/track/?order_number=${encodeURIComponent(orderNumber.trim())}&phone=${encodeURIComponent(phone.trim())}`,
  );
export const getChatbotConfig = () => request<PublicChatbotConfig>('/chatbot/config/');
export const getCustomerMessages = (phone: string, sessionToken: string) =>
  request<{ phone: string; messages: ChatMessage[]; thread_state?: ChatThreadState }>(
    `/messages/?phone=${encodeURIComponent(phone)}&session_token=${encodeURIComponent(sessionToken)}`,
  );
export const sendCustomerMessage = (payload: {
  phone: string;
  customer_name?: string;
  message: string;
  session_token?: string;
  internal_only?: boolean;
  request_human?: boolean;
}) => request<SendCustomerMessageResponse>('/messages/', { method: 'POST', body: JSON.stringify(payload) }, undefined, 28000);
export const submitContactInquiry = (inquiry: ContactInquiry) =>
  request<{ detail: string }>('/inquiries/', { method: 'POST', body: JSON.stringify(inquiry) });

// Admin API
export const verifyAdminToken = (token: string) => request<{ ok: boolean }>('/admin/auth/verify/', undefined, token);
export const getAdminNotificationStatus = (token: string) =>
  request<AdminNotificationStatus>('/admin/notifications/status/', undefined, token);
export const sendAdminTestNotification = (token: string) =>
  request<{
    ok: boolean;
    admin_whatsapp: string;
    delivery: { whatsapp_callmebot: boolean; whatsapp_cloud: boolean; webhook: boolean; email: boolean };
  }>('/admin/notifications/test/', { method: 'POST' }, token);
export const getAdminStats = (token: string) => request<AdminStats>('/admin/stats/', undefined, token);
export const getAdminBrand = (token: string) => request<BrandContent>('/admin/brand/', undefined, token);
export const updateAdminBrand = (token: string, payload: Partial<BrandContent>) =>
  request<BrandContent>('/admin/brand/', { method: 'PUT', body: JSON.stringify(payload) }, token);

export const getAdminChatbotSettings = (token: string) =>
  request<AdminChatbotSettings>('/admin/chatbot/', undefined, token);
export const updateAdminChatbotSettings = (token: string, payload: AdminChatbotUpdatePayload) =>
  request<AdminChatbotSettings>('/admin/chatbot/', { method: 'PUT', body: JSON.stringify(payload) }, token);
export const testAdminChatbot = (
  token: string,
  payload: AdminChatbotUpdatePayload & { message?: string },
) => request<AdminChatbotTestResult>('/admin/chatbot/test/', { method: 'POST', body: JSON.stringify(payload) }, token, 28000);

export const getAdminCategories = (token: string) => request<Category[]>('/admin/categories/', undefined, token);
export const createAdminCategory = (token: string, payload: Partial<Category>) =>
  request<Category>('/admin/categories/', { method: 'POST', body: JSON.stringify(payload) }, token);
export const updateAdminCategory = (token: string, slug: string, payload: Partial<Category>) =>
  request<Category>(`/admin/categories/${encodeURIComponent(slug)}/`, { method: 'PUT', body: JSON.stringify(payload) }, token);
export const deleteAdminCategory = (token: string, slug: string) =>
  request<{ detail: string }>(`/admin/categories/${encodeURIComponent(slug)}/`, { method: 'DELETE' }, token);

export const getAdminProducts = (token: string) => request<Product[]>('/admin/products/', undefined, token);
export const createAdminProduct = (token: string, payload: Partial<Product>) =>
  request<Product>('/admin/products/', { method: 'POST', body: JSON.stringify(payload) }, token);
export const updateAdminProduct = (token: string, slug: string, payload: Partial<Product>) =>
  request<Product>(`/admin/products/${encodeURIComponent(slug)}/`, { method: 'PUT', body: JSON.stringify(payload) }, token);
export const deleteAdminProduct = (token: string, slug: string) =>
  request<{ detail: string }>(`/admin/products/${encodeURIComponent(slug)}/`, { method: 'DELETE' }, token);

export const getAdminOrders = (token: string) => request<OrderRecord[]>('/admin/orders/', undefined, token);
export const updateAdminOrder = (
  token: string,
  id: number,
  payload: { status?: OrderRecord['status']; payment_status?: OrderRecord['payment_status'] },
) => request<OrderRecord>(`/admin/orders/${id}/`, { method: 'PATCH', body: JSON.stringify(payload) }, token);

export const getAdminMessageThreads = (token: string) => request<AdminChatThread[]>('/admin/messages/', undefined, token);
export const getAdminThreadMessages = (token: string, phone: string) =>
  request<{ phone: string; messages: ChatMessage[]; thread_state?: ChatThreadState }>(
    `/admin/messages/${encodeURIComponent(phone)}/`,
    undefined,
    token,
  );
export const sendAdminReply = (token: string, phone: string, message: string) =>
  request<ChatMessage>('/admin/messages/reply/', { method: 'POST', body: JSON.stringify({ phone, message }) }, token);
export const updateAdminThreadState = (
  token: string,
  phone: string,
  payload: { ai_paused?: boolean; needs_human?: boolean; handoff_reason?: string },
) =>
  request<{ phone: string } & ChatThreadState>(
    `/admin/messages/${encodeURIComponent(phone)}/state/`,
    { method: 'PATCH', body: JSON.stringify(payload) },
    token,
  );

export const getAdminInquiries = (token: string) => request<AdminInquiryRecord[]>('/admin/inquiries/', undefined, token);
export const updateAdminInquiry = (token: string, id: number, status: AdminInquiryRecord['status']) =>
  request<AdminInquiryRecord>(`/admin/inquiries/${id}/`, { method: 'PATCH', body: JSON.stringify({ status }) }, token);

export const uploadAdminMedia = (token: string, file: File) => {
  const form = new FormData();
  form.append('file', file);
  return request<{ key: string; url: string; size: number }>('/admin/media/', { method: 'POST', body: form }, token);
};

// Analytics, Abandoned Leads & Tracking Settings Types & APIs
export type AnalyticsRange = 'weekly' | 'monthly' | 'overall';

export type PublicTrackingConfig = {
  meta_enabled: boolean;
  meta_pixel_id: string;
  ga4_enabled: boolean;
  ga4_measurement_id: string;
  gtm_enabled: boolean;
  gtm_container_id: string;
  clarity_enabled: boolean;
  clarity_project_id: string;
  custom_head_script: string;
};

export type TrackingSettings = PublicTrackingConfig & {
  meta_capi_token: string;
  ga4_api_secret: string;
  updated_at?: string;
};

export type AbandonedLeadCartItem = {
  slug: string;
  name: string;
  quantity: number;
  price: number;
};

export type AbandonedLeadRecord = {
  id: number;
  session_id: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  shipping_address: string;
  cart_items: AbandonedLeadCartItem[];
  cart_value: number;
  status: 'Pending' | 'Contacted' | 'Converted';
  order_number: string;
  utm_source: string;
  created_at: string;
  updated_at: string;
};

export type AdminAnalyticsResponse = {
  range: AnalyticsRange;
  kpis: {
    total_revenue: number;
    total_orders: number;
    aov: number;
    conversion_rate: number;
    unique_visitors: number;
    whatsapp_clicks: number;
    pending_leads: number;
  };
  sales_trend: Array<{
    day: string;
    orders: number;
    revenue: number;
  }>;
  top_products: Array<{
    product_slug: string;
    product_name: string;
    category_slug: string;
    units_sold: number;
    revenue: number;
  }>;
  highest_interest_products: Array<{
    product_slug: string;
    product_name: string;
    product_id: number | null;
    views: number;
    unique_sessions: number;
    avg_dwell_seconds: number;
    add_to_carts: number;
    whatsapp_clicks: number;
  }>;
  funnel: Array<{
    step: string;
    count: number;
    rate_from_prev: number;
    rate_from_start: number;
  }>;
  traffic_sources: Array<{
    source: string;
    medium: string;
    campaign: string;
    visits: number;
    orders: number;
    revenue: number;
  }>;
  devices: Array<{
    device: 'Mobile' | 'Desktop';
    visits: number;
    share_pct: number;
  }>;
};

export type PartialLeadPayload = {
  session_id?: string;
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  shipping_address?: string;
  cart_items: AbandonedLeadCartItem[];
  cart_value: number;
  utm_source?: string;
};

export const getPublicTrackingConfig = () => request<PublicTrackingConfig>('/tracking/public-config/');

export const savePartialLead = (payload: PartialLeadPayload) =>
  fetch(`${apiBase}/leads/partial/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => undefined);

export const getAdminAnalytics = (token: string, range: AnalyticsRange = 'monthly') =>
  request<AdminAnalyticsResponse>(`/admin/analytics/?range=${encodeURIComponent(range)}`, undefined, token);

export const getAdminLeads = (token: string, params?: { q?: string; status?: string }) => {
  const sp = new URLSearchParams();
  if (params?.q) sp.set('q', params.q);
  if (params?.status) sp.set('status', params.status);
  const qs = sp.toString();
  return request<AbandonedLeadRecord[]>(`/admin/leads/${qs ? `?${qs}` : ''}`, undefined, token);
};

export const updateAdminLeadStatus = (token: string, id: number, status: AbandonedLeadRecord['status']) =>
  request<{ ok: boolean; id: number; status: AbandonedLeadRecord['status'] }>(
    `/admin/leads/${id}/`,
    { method: 'PATCH', body: JSON.stringify({ status }) },
    token,
  );

export const getAdminTrackingSettings = (token: string) =>
  request<TrackingSettings>('/admin/tracking-settings/', undefined, token);

export const updateAdminTrackingSettings = (token: string, payload: Partial<TrackingSettings>) =>
  request<{ ok: boolean }>('/admin/tracking-settings/', { method: 'PUT', body: JSON.stringify(payload) }, token);

// Unified Customer Database (Phone Number + Name)
export type CustomerSource = 'order' | 'checkout_lead' | 'chat' | 'inquiry' | 'manual';

export type CustomerRecord = {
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
};

export const getAdminCustomers = (token: string, params?: { q?: string; source?: string }) => {
  const sp = new URLSearchParams();
  if (params?.q) sp.set('q', params.q);
  if (params?.source) sp.set('source', params.source);
  const qs = sp.toString();
  return request<CustomerRecord[]>(`/admin/customers/${qs ? `?${qs}` : ''}`, undefined, token);
};

export const createAdminCustomer = (
  token: string,
  payload: { phone: string; name?: string; email?: string; address?: string; notes?: string },
) => request<CustomerRecord>('/admin/customers/', { method: 'POST', body: JSON.stringify(payload) }, token);

export const updateAdminCustomer = (
  token: string,
  id: number,
  payload: { phone?: string; name?: string; email?: string; address?: string; notes?: string },
) => request<CustomerRecord>(`/admin/customers/${id}/`, { method: 'PATCH', body: JSON.stringify(payload) }, token);

export const deleteAdminCustomer = (token: string, id: number) =>
  request<{ detail: string }>(`/admin/customers/${id}/`, { method: 'DELETE' }, token);

// Unified Contacts Database (Customers, Manufacturers, Fashion Designers)
export type ContactRole = 'Customer' | 'Manufacturer' | 'Fashion Designer';
export type ContactStatus = 'Active' | 'Pending';

export type ContactRecord = {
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
};

export type ContactsQueryParams = {
  role?: 'All' | ContactRole;
  search?: string;
  status?: '' | ContactStatus;
  country_city?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  limit?: 10 | 25 | 50 | 100;
  sort_by?: 'created_at' | 'full_name' | 'status';
  order?: 'asc' | 'desc';
};

export type ContactsListResponse = {
  items: ContactRecord[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
  counts: {
    all: number;
    Customer: number;
    Manufacturer: number;
    'Fashion Designer': number;
  };
  locations: string[];
};

function buildContactsQueryString(params?: ContactsQueryParams): string {
  const sp = new URLSearchParams();
  if (params?.role && params.role !== 'All') sp.set('role', params.role);
  if (params?.search?.trim()) sp.set('search', params.search.trim());
  if (params?.status) sp.set('status', params.status);
  if (params?.country_city?.trim()) sp.set('country_city', params.country_city.trim());
  if (params?.date_from?.trim()) sp.set('date_from', params.date_from.trim());
  if (params?.date_to?.trim()) sp.set('date_to', params.date_to.trim());
  if (params?.page) sp.set('page', String(params.page));
  if (params?.limit) sp.set('limit', String(params.limit));
  if (params?.sort_by) sp.set('sort_by', params.sort_by);
  if (params?.order) sp.set('order', params.order);
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export const getAdminContacts = (token: string, params?: ContactsQueryParams) =>
  request<ContactsListResponse>(`/admin/contacts${buildContactsQueryString(params)}`, undefined, token);

export const createAdminContact = (token: string, payload: Partial<ContactRecord>) =>
  request<ContactRecord>('/admin/contacts', { method: 'POST', body: JSON.stringify(payload) }, token);

export const updateAdminContact = (token: string, id: number, payload: Partial<ContactRecord>) =>
  request<ContactRecord>(`/admin/contacts/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }, token);

export const deleteAdminContact = (token: string, id: number) =>
  request<{ ok: boolean; id: number; deleted: boolean }>(`/admin/contacts/${id}`, { method: 'DELETE' }, token);

export const bulkAdminContacts = (
  token: string,
  action: 'activate' | 'pending' | 'delete',
  ids: number[],
) =>
  request<{ ok: boolean; affected: number }>(
    '/admin/contacts/bulk',
    { method: 'POST', body: JSON.stringify({ action, ids }) },
    token,
  );

export async function exportAdminContactsCsv(token: string, params?: ContactsQueryParams): Promise<Blob> {
  const response = await fetch(`${apiBase}/admin/contacts/export${buildContactsQueryString(params)}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'text/csv',
    },
  });
  if (!response.ok) {
    throw new Error(`Export failed (${response.status}).`);
  }
  return response.blob();
}

// Exclusive Vault (Private Jewelry — Server-Side Code + Zero Prices)
export type ExclusiveProduct = {
  id: number;
  slug: string;
  sku: string;
  category_slug: 'exclusive';
  category_name: 'Exclusive';
  name: string;
  subtitle: string;
  description: string;
  material: string;
  dimensions: string;
  price_display: 'Price on request';
  image: string;
  image_alt: string;
  gallery: string[];
  is_exclusive: true;
  sort_order: number;
};

export const getExclusiveStatus = () =>
  request<{ unlocked: boolean }>('/exclusive/status/', { credentials: 'same-origin' });

export const unlockExclusive = (code: string) =>
  request<{ unlocked: boolean }>('/exclusive/unlock/', {
    method: 'POST',
    credentials: 'same-origin',
    body: JSON.stringify({ code }),
  });

export const lockExclusive = () =>
  request<{ unlocked: boolean }>('/exclusive/lock/', {
    method: 'POST',
    credentials: 'same-origin',
  });

export const getExclusiveProducts = () =>
  request<{ unlocked: boolean; products: ExclusiveProduct[] }>('/exclusive/products/', {
    credentials: 'same-origin',
  });

export const getExclusiveProductDetail = (slug: string) =>
  request<{ unlocked: boolean; product: ExclusiveProduct; related_products: ExclusiveProduct[] }>(
    `/exclusive/products/${encodeURIComponent(slug)}/`,
    { credentials: 'same-origin' },
  );

export type AdminExclusiveSettings = {
  configured: boolean;
  source: 'admin' | 'env' | 'none';
  has_admin_override: boolean;
  updated_at?: string;
};

export const getAdminExclusiveSettings = (token: string) =>
  request<AdminExclusiveSettings>('/admin/exclusive-settings/', undefined, token);

export const updateAdminExclusiveSettings = (token: string, access_code: string) =>
  request<{ ok: boolean; configured: boolean; source: 'admin' | 'env' | 'none'; has_admin_override: boolean }>(
    '/admin/exclusive-settings/',
    { method: 'PUT', body: JSON.stringify({ access_code }) },
    token,
  );





