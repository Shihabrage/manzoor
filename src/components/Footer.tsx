import type { MouseEvent } from 'react';
import { resolveMediaUrl } from '@/lib/store-api';
import { useStore } from '@/lib/store-context';

export function Footer() {
  const { navigate, brand, categories } = useStore();

  function go(event: MouseEvent<HTMLAnchorElement>, to: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(to);
  }

  return (
    <footer className="border-t border-[#24483d] bg-[#031c17] text-[#e8e3d8]">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-12 sm:grid-cols-2 sm:px-8 lg:grid-cols-[1.2fr_.9fr_.9fr_1fr] lg:px-12">
        <div>
          <a href="/" onClick={(e) => go(e, '/')} aria-label="MANZOOR home" className="inline-block rounded-sm bg-[#f8f6ee] px-1.5 py-1">
            <img
              src={resolveMediaUrl('/images/manzoor-logo.webp')}
              alt="MANZOOR"
              width={110}
              height={52}
              loading="lazy"
              decoding="async"
              className="h-11 w-auto"
            />
          </a>
          <p className="mt-4 max-w-xs text-[12px] leading-relaxed text-[#c5c3b6]">
            {brand.bangla_tagline || 'ঢাকা, বাংলাদেশ · যত্নে গড়া আভিজাত্য'}
          </p>
          <p className="mt-2 text-[11px] text-[#9ea79d]">{brand.studio_address}</p>
        </div>

        <div>
          <h3 className="mono mb-3 text-[9px] uppercase tracking-[.18em] text-[#d0ae68]">Collections</h3>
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
          <h3 className="mono mb-3 text-[9px] uppercase tracking-[.18em] text-[#d0ae68]">Client Care</h3>
          <ul className="space-y-2 text-[12px] text-[#c5c3b6]">
            <li>
              <a href="/checkout" onClick={(e) => go(e, '/checkout')} className="transition hover:text-[#e3c88f]">
                Checkout (COD, bKash &amp; International)
              </a>
            </li>
            <li>
              <a href="/#story" onClick={(e) => go(e, '/#story')} className="transition hover:text-[#e3c88f]">
                Our Point of View
              </a>
            </li>
            <li>
              <a href="/#contact" onClick={(e) => go(e, '/#contact')} className="transition hover:text-[#e3c88f]">
                Contact Atelier
              </a>
            </li>
            <li>
              <a href="/admin" onClick={(e) => go(e, '/admin')} className="transition hover:text-[#e3c88f]">
                Admin Portal
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mono mb-3 text-[9px] uppercase tracking-[.18em] text-[#d0ae68]">Direct Concierge</h3>
          <div className="space-y-2 text-[12px] text-[#c5c3b6]">
            {brand.contact_phone && (
              <p>
                Phone / bKash:{' '}
                <a href={`tel:${brand.contact_phone}`} className="text-[#f1e7d2] underline decoration-[#c7a361]/60 underline-offset-4 hover:text-[#e3c88f]">
                  {brand.contact_phone}
                </a>
              </p>
            )}
            {brand.contact_email && (
              <p>
                Email:{' '}
                <a href={`mailto:${brand.contact_email}`} className="text-[#f1e7d2] underline decoration-[#c7a361]/60 underline-offset-4 hover:text-[#e3c88f]">
                  {brand.contact_email}
                </a>
              </p>
            )}
            <div className="flex flex-wrap gap-4 pt-2 text-[10px] uppercase tracking-[.14em]">
              {brand.whatsapp_number && (
                <a
                  href={`https://wa.me/88${brand.whatsapp_number.replace(/^0/, '0')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#d0ae68] hover:text-[#f1e7d2]"
                >
                  WhatsApp
                </a>
              )}
              {brand.instagram_url && (
                <a href={brand.instagram_url} target="_blank" rel="noreferrer" className="text-[#d0ae68] hover:text-[#f1e7d2]">
                  Instagram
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

      <div className="border-t border-[#18382f] px-5 py-4 text-center text-[9px] uppercase tracking-[.14em] text-[#9ea79d]">
        © {new Date().getFullYear()} MANZOOR · Crafted in Dhaka, Bangladesh · All Rights Reserved
      </div>
    </footer>
  );
}
