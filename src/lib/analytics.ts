import { generateEventId, getAttributionPayload, getMetaCookies } from '@/lib/attribution';
import type { OrderRecord, Product, PublicTrackingConfig } from '@/lib/store-api';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
    clarity?: (...args: unknown[]) => void;
  }
}

const SESSION_KEY = 'manzoor_analytics_sid_v1';
const ADMIN_BROWSER_KEY = 'manzoor_is_admin_browser';

const ENV_GA4_ID = (import.meta.env.VITE_GA4_ID || '').trim();
const ENV_META_PIXEL_ID = (import.meta.env.VITE_META_PIXEL_ID || '').trim();
const ENV_CLARITY_ID = (import.meta.env.VITE_CLARITY_ID || '').trim();

let initialized = false;
let activeMetaPixelId = ENV_META_PIXEL_ID;
let activeGa4Id = ENV_GA4_ID;
let activeGtmId = '';
const loadedScripts = new Set<string>();

export function markAdminBrowser(isAdmin: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (isAdmin) {
      window.localStorage.setItem(ADMIN_BROWSER_KEY, '1');
    } else {
      window.localStorage.removeItem(ADMIN_BROWSER_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function isAdminBrowserSession(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.location.pathname.startsWith('/admin')) return true;
  try {
    return window.localStorage.getItem(ADMIN_BROWSER_KEY) === '1';
  } catch {
    return false;
  }
}

export function getAnalyticsSessionId(): string {
  if (typeof window === 'undefined') return 'ssr';
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const generated = `sid_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(SESSION_KEY, generated);
    return generated;
  } catch {
    return `sid_${Date.now().toString(36)}`;
  }
}

export function getDeviceType(): 'mobile' | 'desktop' {
  if (typeof window === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  if (/Mobile|Android|iPhone|iPad|iPod/i.test(ua) || window.innerWidth < 768) {
    return 'mobile';
  }
  return 'desktop';
}

function injectGa4(measurementId: string): void {
  if (!measurementId || loadedScripts.has(`ga4:${measurementId}`)) return;
  loadedScripts.add(`ga4:${measurementId}`);
  activeGa4Id = measurementId;

  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  document.head.appendChild(s);

  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
  }
  window.gtag('js', new Date());
  window.gtag('config', measurementId, { send_page_view: false });
}

function injectGtm(containerId: string): void {
  if (!containerId || loadedScripts.has(`gtm:${containerId}`)) return;
  loadedScripts.add(`gtm:${containerId}`);
  activeGtmId = containerId;

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(containerId)}`;
  document.head.appendChild(s);
}

function injectMetaPixel(pixelId: string): void {
  if (!pixelId || loadedScripts.has(`meta:${pixelId}`)) return;
  loadedScripts.add(`meta:${pixelId}`);
  activeMetaPixelId = pixelId;

  if (!window.fbq) {
    const fbScript = document.createElement('script');
    fbScript.async = true;
    fbScript.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(fbScript);

    const fbqShim = ((...args: unknown[]) => {
      const q = ((fbqShim as unknown as { queue?: unknown[] }).queue =
        (fbqShim as unknown as { queue?: unknown[] }).queue || []);
      q.push(args);
    }) as unknown as ((...args: unknown[]) => void) & {
      loaded?: boolean;
      version?: string;
      queue?: unknown[];
    };
    fbqShim.loaded = true;
    fbqShim.version = '2.0';
    window.fbq = fbqShim;
  }
  window.fbq('init', pixelId);
}

function injectClarity(projectId: string): void {
  if (!projectId || loadedScripts.has(`clarity:${projectId}`)) return;
  loadedScripts.add(`clarity:${projectId}`);

  const c = document.createElement('script');
  c.async = true;
  c.src = `https://www.clarity.ms/tag/${encodeURIComponent(projectId)}`;
  document.head.appendChild(c);
}

function injectCustomHeadScript(rawHtml: string): void {
  const trimmed = (rawHtml || '').trim();
  if (!trimmed || loadedScripts.has('custom_head_script')) return;
  loadedScripts.add('custom_head_script');

  try {
    const container = document.createElement('div');
    container.innerHTML = trimmed;
    const nodes = Array.from(container.childNodes);
    for (const node of nodes) {
      if (node.nodeName.toLowerCase() === 'script') {
        const orig = node as HTMLScriptElement;
        const scriptEl = document.createElement('script');
        for (const attr of Array.from(orig.attributes)) {
          scriptEl.setAttribute(attr.name, attr.value);
        }
        if (orig.textContent) {
          scriptEl.textContent = orig.textContent;
        }
        document.head.appendChild(scriptEl);
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        document.head.appendChild(node.cloneNode(true));
      }
    }
  } catch {
    // never let custom head script break storefront rendering
  }
}

function applyTrackingConfig(cfg: PublicTrackingConfig): void {
  if (cfg.ga4_enabled && cfg.ga4_measurement_id) {
    injectGa4(cfg.ga4_measurement_id);
  }
  if (cfg.gtm_enabled && cfg.gtm_container_id) {
    injectGtm(cfg.gtm_container_id);
  }
  if (cfg.meta_enabled && cfg.meta_pixel_id) {
    injectMetaPixel(cfg.meta_pixel_id);
  }
  if (cfg.clarity_enabled && cfg.clarity_project_id) {
    injectClarity(cfg.clarity_project_id);
  }
  if (cfg.custom_head_script) {
    injectCustomHeadScript(cfg.custom_head_script);
  }
}

export function initAnalytics(): void {
  if (initialized || typeof window === 'undefined' || typeof document === 'undefined') return;
  initialized = true;

  // Never load marketing tags or track admin browsing sessions
  if (isAdminBrowserSession()) return;

  if (ENV_GA4_ID) injectGa4(ENV_GA4_ID);
  if (ENV_META_PIXEL_ID) injectMetaPixel(ENV_META_PIXEL_ID);
  if (ENV_CLARITY_ID) injectClarity(ENV_CLARITY_ID);

  // Asynchronously fetch admin-configured tags without blocking initial paint
  void fetch('/api/v1/tracking/public-config', { headers: { Accept: 'application/json' } })
    .then((res) => (res.ok ? (res.json() as Promise<PublicTrackingConfig>) : null))
    .then((cfg) => {
      if (cfg && !isAdminBrowserSession()) {
        applyTrackingConfig(cfg);
      }
    })
    .catch(() => {
      // non-blocking telemetry fallback
    });
}

type ServerTrackingPayload = {
  event_type: string;
  event_id: string;
  product_id?: number;
  product_slug?: string;
  product_name?: string;
  path?: string;
  dwell_seconds?: number;
  value?: number;
  content_ids?: string[];
  useBeacon?: boolean;
};

function sendServerEvent(payload: ServerTrackingPayload): void {
  if (typeof window === 'undefined' || isAdminBrowserSession()) return;

  const attribution = getAttributionPayload();
  const metaCookies = getMetaCookies();
  const bodyObj = {
    event_type: payload.event_type,
    event_id: payload.event_id,
    session_id: getAnalyticsSessionId(),
    product_id: payload.product_id,
    product_slug: payload.product_slug || '',
    product_name: payload.product_name || '',
    path: payload.path || window.location.pathname || '/',
    dwell_seconds: payload.dwell_seconds ?? 0,
    value: payload.value ?? 0,
    utm_source: attribution.utm_source || 'direct',
    utm_medium: attribution.utm_medium || 'direct',
    utm_campaign: attribution.utm_campaign || '',
    device_type: getDeviceType(),
    fbp: metaCookies.fbp || '',
    fbc: metaCookies.fbc || '',
    source_url: window.location.href,
    content_ids: payload.content_ids,
  };

  const jsonBody = JSON.stringify(bodyObj);

  try {
    if (payload.useBeacon && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([jsonBody], { type: 'application/json' });
      if (navigator.sendBeacon('/api/tracking/event', blob)) {
        return;
      }
    }
    void fetch('/api/tracking/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: jsonBody,
      keepalive: true,
    }).catch(() => {
      // non-blocking
    });
  } catch {
    // non-blocking
  }
}

export function trackPageView(path: string, title?: string): void {
  if (typeof window === 'undefined' || isAdminBrowserSession()) return;
  const eventId = generateEventId('pv');

  if ((activeGa4Id || activeGtmId) && window.gtag) {
    window.gtag('event', 'page_view', {
      page_path: path,
      page_location: window.location.href,
      page_title: title || document.title,
    });
  }
  if (activeMetaPixelId && window.fbq) {
    window.fbq('track', 'PageView', {}, { eventID: eventId });
  }
  sendServerEvent({
    event_type: 'page_view',
    event_id: eventId,
    path,
  });
}

export function trackViewItem(product: Product): void {
  if (typeof window === 'undefined' || isAdminBrowserSession()) return;
  const eventId = generateEventId('vc');
  const itemKey = product.sku || product.slug;

  if ((activeGa4Id || activeGtmId) && window.gtag) {
    window.gtag('event', 'view_item', {
      currency: 'BDT',
      value: product.price,
      items: [
        {
          item_id: itemKey,
          item_name: product.name,
          item_category: product.category_name || product.category_slug,
          price: product.price,
          quantity: 1,
        },
      ],
    });
  }
  if (activeMetaPixelId && window.fbq) {
    window.fbq(
      'track',
      'ViewContent',
      {
        content_ids: [itemKey],
        content_name: product.name,
        content_category: product.category_name || product.category_slug,
        content_type: 'product',
        currency: 'BDT',
        value: product.price,
      },
      { eventID: eventId },
    );
  }

  sendServerEvent({
    event_type: 'view_content',
    event_id: eventId,
    product_id: product.id > 0 ? product.id : undefined,
    product_slug: product.slug,
    product_name: product.name,
    value: product.price,
    content_ids: [itemKey],
  });
}

export function trackProductDwell(product: Product, dwellSeconds: number): void {
  if (typeof window === 'undefined' || isAdminBrowserSession()) return;
  const rounded = Math.round(dwellSeconds);
  if (rounded < 1) return;

  sendServerEvent({
    event_type: 'dwell',
    event_id: generateEventId('dwell'),
    product_id: product.id > 0 ? product.id : undefined,
    product_slug: product.slug,
    product_name: product.name,
    dwell_seconds: Math.min(1800, rounded),
    value: product.price,
    useBeacon: true,
  });
}

export function trackAddToCart(product: Product, quantity = 1): void {
  if (typeof window === 'undefined' || isAdminBrowserSession()) return;
  const value = product.price * quantity;
  const eventId = generateEventId('atc');
  const itemKey = product.sku || product.slug;

  if ((activeGa4Id || activeGtmId) && window.gtag) {
    window.gtag('event', 'add_to_cart', {
      currency: 'BDT',
      value,
      items: [
        {
          item_id: itemKey,
          item_name: product.name,
          item_category: product.category_name || product.category_slug,
          price: product.price,
          quantity,
        },
      ],
    });
  }
  if (activeMetaPixelId && window.fbq) {
    window.fbq(
      'track',
      'AddToCart',
      {
        content_ids: [itemKey],
        content_name: product.name,
        content_type: 'product',
        currency: 'BDT',
        value,
      },
      { eventID: eventId },
    );
  }

  sendServerEvent({
    event_type: 'add_to_cart',
    event_id: eventId,
    product_id: product.id > 0 ? product.id : undefined,
    product_slug: product.slug,
    product_name: product.name,
    value,
    content_ids: [itemKey],
  });
}

export function trackBeginCheckout(items: Array<{ product: Product; quantity: number }>, total: number): void {
  if (typeof window === 'undefined' || isAdminBrowserSession()) return;
  const eventId = generateEventId('ic');
  const contentIds = items.map(({ product }) => product.sku || product.slug);

  if ((activeGa4Id || activeGtmId) && window.gtag) {
    window.gtag('event', 'begin_checkout', {
      currency: 'BDT',
      value: total,
      items: items.map(({ product, quantity }) => ({
        item_id: product.sku || product.slug,
        item_name: product.name,
        item_category: product.category_name || product.category_slug,
        price: product.price,
        quantity,
      })),
    });
  }
  if (activeMetaPixelId && window.fbq) {
    window.fbq(
      'track',
      'InitiateCheckout',
      {
        content_ids: contentIds,
        num_items: items.reduce((sum, i) => sum + i.quantity, 0),
        currency: 'BDT',
        value: total,
      },
      { eventID: eventId },
    );
  }

  sendServerEvent({
    event_type: 'initiate_checkout',
    event_id: eventId,
    product_slug: items[0]?.product.slug || '',
    product_name: items[0]?.product.name || '',
    value: total,
    content_ids: contentIds,
  });
}

export function trackPurchase(order: OrderRecord, eventId?: string): void {
  if (typeof window === 'undefined' || isAdminBrowserSession()) return;
  const sharedEventId = eventId || generateEventId('purchase');

  if ((activeGa4Id || activeGtmId) && window.gtag) {
    window.gtag('event', 'purchase', {
      transaction_id: order.order_number,
      currency: 'BDT',
      value: order.total,
      payment_type: order.payment_method,
      items: (order.items || []).map((item) => ({
        item_id: item.product_slug,
        item_name: item.product_name,
        item_category: item.category_slug,
        price: item.unit_price,
        quantity: item.quantity,
      })),
    });
  }
  if (activeMetaPixelId && window.fbq) {
    window.fbq(
      'track',
      'Purchase',
      {
        content_ids: (order.items || []).map((item) => item.product_slug),
        content_type: 'product',
        currency: 'BDT',
        value: order.total,
        order_id: order.order_number,
      },
      { eventID: sharedEventId },
    );
  }
  // Note: Server-side Purchase analytics & CAPI/GA4 forwarding is dispatched directly from handleCreateOrder
  // using the same shared event_id so browser & server deduplicate cleanly without double-counting.
}

export function trackWhatsAppClick(
  context: string,
  productSlug?: string,
  productId?: number,
  productName?: string,
): void {
  if (typeof window === 'undefined' || isAdminBrowserSession()) return;
  const eventId = generateEventId('wa');

  if ((activeGa4Id || activeGtmId) && window.gtag) {
    window.gtag('event', 'whatsapp_click', {
      context,
      product_slug: productSlug || '',
    });
  }
  if (activeMetaPixelId && window.fbq) {
    window.fbq(
      'track',
      'Contact',
      {
        content_name: context,
        content_category: productSlug || 'concierge',
      },
      { eventID: eventId },
    );
  }

  sendServerEvent({
    event_type: 'whatsapp_click',
    event_id: eventId,
    product_id: productId && productId > 0 ? productId : undefined,
    product_slug: productSlug || '',
    product_name: productName || context,
    useBeacon: true,
  });
}
