import { useEffect } from 'react';

const ORIGIN = 'https://manzoorbd.com';

export function usePageMeta(meta: {
  title: string;
  description: string;
  canonicalPath: string;
  noindex?: boolean;
  jsonLd?: Record<string, unknown> | null;
}) {
  useEffect(() => {
    document.title = meta.title;

    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', meta.description);

    const robotsValue = meta.noindex ? 'noindex, nofollow' : 'index, follow';
    let robotsEl = document.querySelector('meta[name="robots"]');
    if (!robotsEl) {
      robotsEl = document.createElement('meta');
      robotsEl.setAttribute('name', 'robots');
      document.head.appendChild(robotsEl);
    }
    robotsEl.setAttribute('content', robotsValue);

    const canonicalUrl = `${ORIGIN}${meta.canonicalPath.startsWith('/') ? meta.canonicalPath : `/${meta.canonicalPath}`}`;
    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) canonicalEl.setAttribute('href', canonicalUrl);

    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', meta.title);

    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', meta.description);

    const ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.setAttribute('content', canonicalUrl);

    const existingScript = document.getElementById('manzoor-dynamic-jsonld');
    if (meta.jsonLd) {
      const script = existingScript ?? document.createElement('script');
      script.id = 'manzoor-dynamic-jsonld';
      script.setAttribute('type', 'application/ld+json');
      script.textContent = JSON.stringify(meta.jsonLd);
      if (!existingScript) document.head.appendChild(script);
    } else if (existingScript) {
      existingScript.remove();
    }

    return () => {
      const el = document.getElementById('manzoor-dynamic-jsonld');
      if (el) el.remove();
    };
  }, [meta.title, meta.description, meta.canonicalPath, meta.noindex, meta.jsonLd]);
}
