import type { MouseEvent } from 'react';
import { ManzoorLogo } from '@/components/ManzoorLogo';
import { formatWhatsAppUrl } from '@/lib/store-api';
import { useStore } from '@/lib/store-context';

export function Footer() {
  const { navigate, brand, categories } = useStore();
  const whatsappNumber = brand.whatsapp_number || '+8801534643289';
  const whatsappHref = formatWhatsAppUrl(whatsappNumber);

  function go(event: MouseEvent<HTMLAnchorElement>, to: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(to);
  }

  return (
    <footer className="border-t border-[#24483d] bg-[#031c17] text-[#e8e3d8]">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-12 sm:grid-cols-2 sm:px-8 lg:grid-cols-[1.2fr_.9fr_.9fr_1fr] lg:px-12">
        <div>
          <a href="/" onClick={(e) => go(e, '/')} aria-label="MANZOOR home" className="inline-block transition hover:opacity-90">
            <ManzoorLogo compact />
          </a>
          <p className="mt-4 max-w-xs text-[12px] leading-relaxed text-[#c5c3b6]">
            {brand.bangla_tagline || 'যত্নে গড়া আভিজাত্য'}
          </p>
          <p className="mt-2 text-[11px] text-[#9ea79d]">{brand.studio_address || 'Gulshan, Dhaka 1212, Bangladesh'}</p>
        </div>

        <div>
          <h3 className="mono mb-3 text-[9px] uppercase tracking-[.2em] text-[#d0ae68]">Collections</h3>
          <ul className="space-y-2 text-[12px] text-[#c5c3b6]">
            <li>
              <a href="/product/all" onClick={(e) => go(e, '/product/all')} className="transition hover:text-[#e3c88f]">
                All Creations
              </a>
            </li>
            {categories.map((cat) => (
              <li key={cat.slug}>
                <a
                  href={`/product/${cat.slug}`}
                  onClick={(e) => go(e, `/product/${cat.slug}`)}
                  className="transition hover:text-[#e3c88f]"
                >
                  {cat.name}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mono mb-3 text-[9px] uppercase tracking-[.2em] text-[#d0ae68]">House &amp; Care</h3>
          <ul className="space-y-2 text-[12px] text-[#c5c3b6]">
            <li>
              <a href="/craft" onClick={(e) => go(e, '/craft')} className="transition hover:text-[#e3c88f]">
                Our Craft
              </a>
            </li>
            <li>
              <a href="/care" onClick={(e) => go(e, '/care')} className="transition hover:text-[#e3c88f]">
                Lifetime Care
              </a>
            </li>
            <li>
              <a href="/shipping-returns" onClick={(e) => go(e, '/shipping-returns')} className="transition hover:text-[#e3c88f]">
                Delivery &amp; Exchange
              </a>
            </li>
            <li>
              <a href="/track-order" onClick={(e) => go(e, '/track-order')} className="transition hover:text-[#e3c88f]">
                Track Your Order
              </a>
            </li>
            <li>
              <a href="/privacy" onClick={(e) => go(e, '/privacy')} className="transition hover:text-[#e3c88f]">
                Privacy &amp; Discretion
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mono mb-3 text-[9px] uppercase tracking-[.2em] text-[#d0ae68]">Client Care</h3>
          <div className="space-y-2 text-[12px] text-[#c5c3b6]">
            <p>
              WhatsApp / Call:{' '}
              <a href={`tel:${whatsappNumber}`} className="text-[#f1e7d2] underline decoration-[#c7a361]/60 underline-offset-4 hover:text-[#e3c88f]">
                {whatsappNumber}
              </a>
            </p>
            {brand.contact_email && (
              <p>
                Email:{' '}
                <a href={`mailto:${brand.contact_email}`} className="text-[#f1e7d2] underline decoration-[#c7a361]/60 underline-offset-4 hover:text-[#e3c88f]">
                  {brand.contact_email}
                </a>
              </p>
            )}
            <div className="flex flex-wrap gap-4 pt-2 text-[10px] uppercase tracking-[.16em]">
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#d0ae68] hover:text-[#f1e7d2]"
                >
                  WhatsApp
                </a>
              )}
              {brand.facebook_url && (
                <a href={brand.facebook_url} target="_blank" rel="noreferrer" className="text-[#d0ae68] hover:text-[#f1e7d2]">
                  Facebook
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-[#18382f] px-5 py-4 text-center text-[9px] uppercase tracking-[.16em] text-[#9ea79d]">
        <span>© {new Date().getFullYear()} MANZOOR (ManzoorBD) · Rooted in Gulshan, Dhaka · Quietly Yours</span>
        <span className="mx-2 text-[#426052]">·</span>
        <a
          href="/exclusive"
          onClick={(e) => go(e, '/exclusive')}
          className="text-[#9ea79d] transition hover:text-[#e3c88f]"
        >
          Exclusive
        </a>
      </div>
    </footer>
  );
}
