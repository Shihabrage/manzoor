export type AttributionData = {
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_content: string;
  landing_page: string;
  referrer: string;
  attribution_ref: string;
  fbclid?: string;
  gclid?: string;
  ttclid?: string;
  captured_at: number;
};

const STORAGE_KEY = 'manzoor_attribution_v1';
const TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function cleanSlugToken(value: string, maxLen = 18): string {
  return value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLen);
}

function inferFromReferrerAndClickIds(
  referrer: string,
  fbclid: string,
  gclid: string,
  ttclid: string,
): { source: string; medium: string } {
  if (fbclid) return { source: 'facebook', medium: 'paid_social' };
  if (gclid) return { source: 'google', medium: 'paid_search' };
  if (ttclid) return { source: 'tiktok', medium: 'paid_social' };

  if (referrer) {
    try {
      const host = new URL(referrer).hostname.toLowerCase().replace(/^www\./, '');
      if (host === 'manzoorbd.com' || host.endsWith('.manzoorbd.com')) {
        return { source: 'direct', medium: 'direct' };
      }
      if (host.includes('chatgpt.com') || host.includes('openai.com')) {
        return { source: 'chatgpt', medium: 'ai_search' };
      }
      if (host.includes('perplexity.ai')) {
        return { source: 'perplexity', medium: 'ai_search' };
      }
      if (host.includes('gemini.google.com')) {
        return { source: 'gemini', medium: 'ai_search' };
      }
      if (host.includes('claude.ai')) {
        return { source: 'claude', medium: 'ai_search' };
      }
      if (host.includes('facebook.com') || host.includes('fb.com') || host.includes('messenger.com')) {
        return { source: 'facebook', medium: 'organic_social' };
      }
      if (host.includes('instagram.com')) {
        return { source: 'instagram', medium: 'organic_social' };
      }
      if (host.includes('tiktok.com')) {
        return { source: 'tiktok', medium: 'organic_social' };
      }
      if (host.includes('youtube.com') || host.includes('youtu.be')) {
        return { source: 'youtube', medium: 'organic_social' };
      }
      if (host.includes('google.')) {
        return { source: 'google', medium: 'organic_search' };
      }
      if (host.includes('bing.com')) {
        return { source: 'bing', medium: 'organic_search' };
      }
      if (host.includes('whatsapp.com') || host.includes('wa.me')) {
        return { source: 'whatsapp', medium: 'owned_messaging' };
      }
      return { source: host.slice(0, 60), medium: 'referral' };
    } catch {
      // ignore malformed referrer
    }
  }
  return { source: 'direct', medium: 'direct' };
}

export function buildAttributionRef(
  source: string,
  medium: string,
  campaign = '',
): string {
  const srcLower = source.trim().toLowerCase();
  const medLower = medium.trim().toLowerCase();

  const srcCode =
    srcLower === 'facebook'
      ? 'FB'
      : srcLower === 'instagram'
        ? 'IG'
        : srcLower === 'tiktok'
          ? 'TT'
          : srcLower === 'google'
            ? 'GGL'
            : srcLower === 'whatsapp'
              ? 'WA'
              : srcLower === 'chatgpt'
                ? 'AI-GPT'
                : srcLower === 'perplexity'
                  ? 'AI-PPLX'
                  : srcLower === 'gemini'
                    ? 'AI-GEM'
                    : srcLower === 'claude'
                      ? 'AI-CLD'
                      : cleanSlugToken(srcLower || 'DIRECT', 10) || 'DIRECT';

  const medCode =
    medLower === 'paid_social' || medLower === 'paid_search' || medLower === 'cpc' || medLower === 'paid'
      ? 'PAID'
      : medLower === 'organic_social' || medLower === 'organic_search' || medLower === 'organic'
        ? 'ORG'
        : medLower === 'ai_search'
          ? ''
          : medLower === 'referral'
            ? 'REF'
            : medLower === 'direct'
              ? ''
              : cleanSlugToken(medLower, 8);

  const campCode = cleanSlugToken(campaign, 14);
  return [srcCode, medCode, campCode].filter(Boolean).join('-') || 'DIRECT';
}

export function readStoredAttribution(): AttributionData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AttributionData;
    if (!parsed || typeof parsed.captured_at !== 'number') return null;
    if (Date.now() - parsed.captured_at > TTL_MS) {
      window.localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function captureAttribution(): AttributionData {
  if (typeof window === 'undefined') {
    return {
      utm_source: 'direct',
      utm_medium: 'direct',
      utm_campaign: '',
      utm_content: '',
      landing_page: '/',
      referrer: '',
      attribution_ref: 'DIRECT',
      captured_at: Date.now(),
    };
  }

  const params = new URLSearchParams(window.location.search);
  const utmSource = (params.get('utm_source') || '').trim().toLowerCase().slice(0, 64);
  const utmMedium = (params.get('utm_medium') || '').trim().toLowerCase().slice(0, 64);
  const utmCampaign = (params.get('utm_campaign') || '').trim().slice(0, 120);
  const utmContent = (params.get('utm_content') || '').trim().slice(0, 120);
  const fbclid = (params.get('fbclid') || '').trim().slice(0, 120);
  const gclid = (params.get('gclid') || '').trim().slice(0, 120);
  const ttclid = (params.get('ttclid') || '').trim().slice(0, 120);

  const hasExplicitCampaign = Boolean(utmSource || utmMedium || utmCampaign || fbclid || gclid || ttclid);
  const referrer = (document.referrer || '').trim().slice(0, 300);
  const inferred = inferFromReferrerAndClickIds(referrer, fbclid, gclid, ttclid);
  const hasExternalReferrer = inferred.source !== 'direct';

  const existing = readStoredAttribution();
  // Preserve prior non-direct attribution if the user simply navigated directly back without new UTMs
  if (existing && !hasExplicitCampaign && !hasExternalReferrer) {
    return existing;
  }

  const finalSource = utmSource || inferred.source;
  const finalMedium = utmMedium || inferred.medium;
  const attributionRef = buildAttributionRef(finalSource, finalMedium, utmCampaign);

  const next: AttributionData = {
    utm_source: finalSource,
    utm_medium: finalMedium,
    utm_campaign: utmCampaign,
    utm_content: utmContent,
    landing_page: (window.location.pathname || '/').slice(0, 200),
    referrer,
    attribution_ref: attributionRef,
    ...(fbclid ? { fbclid } : {}),
    ...(gclid ? { gclid } : {}),
    ...(ttclid ? { ttclid } : {}),
    captured_at: Date.now(),
  };

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }

  return next;
}

export function getAttributionPayload() {
  const data = readStoredAttribution() ?? captureAttribution();
  return {
    utm_source: data.utm_source,
    utm_medium: data.utm_medium,
    utm_campaign: data.utm_campaign,
    utm_content: data.utm_content,
    landing_page: data.landing_page,
    referrer: data.referrer,
    attribution_ref: data.attribution_ref,
  };
}

export function getMetaCookies(): { fbp?: string; fbc?: string } {
  if (typeof document === 'undefined') return {};
  const cookies = document.cookie.split(';').reduce<Record<string, string>>((acc, pair) => {
    const idx = pair.indexOf('=');
    if (idx > 0) {
      const k = pair.slice(0, idx).trim();
      const v = pair.slice(idx + 1).trim();
      acc[k] = v;
    }
    return acc;
  }, {});
  const stored = readStoredAttribution();
  const fbc = cookies._fbc || (stored?.fbclid ? `fb.1.${stored.captured_at}.${stored.fbclid}` : undefined);
  return {
    ...(cookies._fbp ? { fbp: cookies._fbp } : {}),
    ...(fbc ? { fbc } : {}),
  };
}

export function generateEventId(prefix = 'mnz'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}
