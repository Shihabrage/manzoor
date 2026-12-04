import type { OrderRecord, Product } from '@/lib/store-api';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
    clarity?: (...args: unknown[]) => void;
  }
}

const GA4_ID = (import.meta.env.VITE_GA4_ID || '').trim();
const META_PIXEL_ID = (import.meta.env.VITE_META_PIXEL_ID || '').trim();
const CLARITY_ID = (import.meta.env.VITE_CLARITY_ID || '').trim();

let initialized = false;

export function initAnalytics(): void {
  if (initialized || typeof window === 'undefined' || typeof document === 'undefined') return;
  initialized = true;

  // 1. Google Analytics 4 (loads only when VITE_GA4_ID is configured)
  if (GA4_ID) {
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA4_ID)}`;
    document.head.appendChild(s);

    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
    window.gtag('js', new Date());
    window.gtag('config', GA4_ID, { send_page_view: false });
  }

  // 2. Meta Pixel (loads only when VITE_META_PIXEL_ID is configured)
  if (META_PIXEL_ID) {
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
    window.fbq('init', META_PIXEL_ID);
  }

  // 3. Microsoft Clarity (loads only when VITE_CLARITY_ID is configured)
  if (CLARITY_ID) {
    const c = document.createElement('script');
    c.async = true;
    c.src = `https://www.clarity.ms/tag/${encodeURIComponent(CLARITY_ID)}`;
    document.head.appendChild(c);
  }
}

export function trackPageView(path: string, title?: string): void {
  if (typeof window === 'undefined') return;
  if (GA4_ID && window.gtag) {
    window.gtag('event', 'page_view', {
      page_path: path,
      page_location: window.location.href,
      page_title: title || document.title,
    });
  }
  if (META_PIXEL_ID && window.fbq) {
    window.fbq('track', 'PageView');
  }
}

export function trackViewItem(product: Product): void {
  if (GA4_ID && window.gtag) {
    window.gtag('event', 'view_item', {
      currency: 'BDT',
      value: product.price,
      items: [
        {
          item_id: product.sku || product.slug,
          item_name: product.name,
          item_category: product.category_name || product.category_slug,
          price: product.price,
          quantity: 1,
        },
      ],
    });
  }
  if (META_PIXEL_ID && window.fbq) {
    window.fbq('track', 'ViewContent', {
      content_ids: [product.sku || product.slug],
      content_name: product.name,
      content_category: product.category_name || product.category_slug,
      content_type: 'product',
      currency: 'BDT',
      value: product.price,
    });
  }
}

export function trackAddToCart(product: Product, quantity = 1): void {
  const value = product.price * quantity;
  if (GA4_ID && window.gtag) {
    window.gtag('event', 'add_to_cart', {
      currency: 'BDT',
      value,
      items: [
        {
          item_id: product.sku || product.slug,
          item_name: product.name,
          item_category: product.category_name || product.category_slug,
          price: product.price,
          quantity,
        },
      ],
    });
  }
  if (META_PIXEL_ID && window.fbq) {
    window.fbq('track', 'AddToCart', {
      content_ids: [product.sku || product.slug],
      content_name: product.name,
      content_type: 'product',
      currency: 'BDT',
      value,
    });
  }
}

export function trackBeginCheckout(items: Array<{ product: Product; quantity: number }>, total: number): void {
  if (GA4_ID && window.gtag) {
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
  if (META_PIXEL_ID && window.fbq) {
    window.fbq('track', 'InitiateCheckout', {
      content_ids: items.map(({ product }) => product.sku || product.slug),
      num_items: items.reduce((sum, i) => sum + i.quantity, 0),
      currency: 'BDT',
      value: total,
    });
  }
}

export function trackPurchase(order: OrderRecord, eventId?: string): void {
  if (GA4_ID && window.gtag) {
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
  if (META_PIXEL_ID && window.fbq) {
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
      eventId ? { eventID: eventId } : undefined,
    );
  }
}

export function trackWhatsAppClick(context: string, productSlug?: string): void {
  if (GA4_ID && window.gtag) {
    window.gtag('event', 'whatsapp_click', {
      context,
      product_slug: productSlug || '',
    });
  }
  if (META_PIXEL_ID && window.fbq) {
    window.fbq('track', 'Contact', {
      content_name: context,
      content_category: productSlug || 'concierge',
    });
  }
}
