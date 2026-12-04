import { Heart, Menu, ShoppingBag, X } from 'lucide-react';
import { useEffect, useState, type MouseEvent } from 'react';
import { ManzoorLogo } from '@/components/ManzoorLogo';
import type { CurrencyCode } from '@/lib/store-api';
import { useStore } from '@/lib/store-context';

export function Navbar() {
  const {
    pathname,
    navigate,
    brand,
    categories,
    currency,
    setCurrency,
    cartCount,
    wishlist,
    setCartOpen,
    setWishlistOpen,
  } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  function go(event: MouseEvent<HTMLAnchorElement>, to: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setMenuOpen(false);
    navigate(to);
  }

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-300 ${
        scrolled
          ? 'border-b border-[#d3b46e]/35 bg-[#041f19]/92 shadow-[0_12px_32px_rgba(2,18,14,0.52)] backdrop-blur-lg'
          : 'border-b border-[#24483d] bg-[#062a22]/95 backdrop-blur-md'
      }`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-[#d3b46e] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-[#031c17]"
      >
        Skip to main content
      </a>

      <div
        className={`flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-[#031c17] px-4 text-center text-[9px] uppercase tracking-[.18em] text-[#e3c88f] transition-all duration-300 sm:text-[10px] ${
          scrolled ? 'min-h-6 py-1' : 'min-h-8 py-1.5'
        }`}
      >
        <span>{brand.announcement}</span>
        {brand.bangla_tagline && (
          <span className="hidden text-[#c8c8bc] sm:inline">· {brand.bangla_tagline}</span>
        )}
      </div>

      <div
        className={`mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-5 transition-all duration-300 sm:px-8 lg:px-12 ${
          scrolled ? 'py-2' : 'py-3'
        }`}
      >
        <a
          href="/"
          onClick={(e) => go(e, '/')}
          className="flex shrink-0 items-center py-0.5 transition hover:opacity-90"
          aria-label="MANZOOR home"
        >
          <ManzoorLogo compact={scrolled} />
        </a>

        <nav
          className="hidden items-center gap-5 whitespace-nowrap text-[12px] font-medium uppercase tracking-[.15em] text-[#d0cbbb] lg:flex xl:gap-6"
          aria-label="Main navigation"
        >
          <a
            href="/product/all"
            onClick={(e) => go(e, '/product/all')}
            className={`transition hover:text-[#e3c88f] ${pathname === '/product/all' ? 'text-[#e3c88f]' : ''}`}
          >
            Shop All
          </a>
          {categories.map((cat) => {
            const href = `/product/${cat.slug}`;
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <a
                key={cat.slug}
                href={href}
                onClick={(e) => go(e, href)}
                className={`transition hover:text-[#e3c88f] ${active ? 'text-[#e3c88f]' : ''}`}
              >
                {cat.name}
              </a>
            );
          })}
          <a
            href="/craft"
            onClick={(e) => go(e, '/craft')}
            className={`transition hover:text-[#e3c88f] ${pathname === '/craft' || pathname === '/atelier' ? 'text-[#e3c88f]' : ''}`}
          >
            Our Craft
          </a>
          <a
            href="/care"
            onClick={(e) => go(e, '/care')}
            className={`transition hover:text-[#e3c88f] ${pathname === '/care' ? 'text-[#e3c88f]' : ''}`}
          >
            Lifetime Care
          </a>
          <a
            href="/track-order"
            onClick={(e) => go(e, '/track-order')}
            className={`transition hover:text-[#e3c88f] ${pathname === '/track-order' ? 'text-[#e3c88f]' : ''}`}
          >
            Track Order
          </a>
          <a href="/#contact" onClick={(e) => go(e, '/#contact')} className="transition hover:text-[#e3c88f]">
            Contact
          </a>
        </nav>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Currency Preview Selector for Bangladesh & NRB Clients */}
          <label className="hidden items-center sm:inline-flex" aria-label="Display currency">
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="h-9 cursor-pointer rounded-full border border-[#315348] bg-[#041f19] px-2.5 text-[10px] font-medium uppercase tracking-[.12em] text-[#e3c88f] outline-none transition hover:border-[#d3b46e]"
            >
              <option value="BDT">BDT ৳</option>
              <option value="USD">USD $</option>
              <option value="GBP">GBP £</option>
            </select>
          </label>

          <button
            type="button"
            onClick={() => setWishlistOpen(true)}
            className="relative grid h-9 w-9 place-items-center rounded-full border border-[#315348] text-[#e3c88f] transition hover:border-[#d3b46e] hover:bg-[#0c3a2f] sm:h-10 sm:w-10"
            aria-label={`Wishlist (${wishlist.length} saved items)`}
          >
            <Heart size={16} strokeWidth={1.6} />
            {wishlist.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#d3b46e] px-1 text-[9px] font-bold text-[#031c17]">
                {wishlist.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="relative flex h-9 items-center gap-2 rounded-full border border-[#d3b46e]/70 bg-[#0a3329] px-3 text-[10px] font-semibold uppercase tracking-[.14em] text-[#f3eddf] transition hover:border-[#d3b46e] hover:bg-[#124538] sm:h-10 sm:px-3.5"
            aria-label={`Shopping bag (${cartCount} items)`}
          >
            <ShoppingBag size={15} strokeWidth={1.6} className="text-[#e3c88f]" />
            <span className="hidden sm:inline">Bag</span>
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#d3b46e] px-1.5 text-[10px] font-bold text-[#031c17]">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            className="grid h-9 w-9 place-items-center rounded-full border border-[#315348] lg:hidden sm:h-10 sm:w-10"
            aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? (
              <X size={18} strokeWidth={1.6} className="text-[#e3c88f]" />
            ) : (
              <Menu size={18} strokeWidth={1.6} className="text-[#e3c88f]" />
            )}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          className="grid gap-3 border-t border-[#24483d] bg-[#041f19] px-5 py-5 text-[13px] font-medium uppercase tracking-[.14em] text-[#d0cbbb] lg:hidden"
          aria-label="Mobile navigation"
        >
          <a href="/product/all" onClick={(e) => go(e, '/product/all')} className="py-1 hover:text-[#e3c88f]">
            Shop All
          </a>
          {categories.map((cat) => (
            <a
              key={cat.slug}
              href={`/product/${cat.slug}`}
              onClick={(e) => go(e, `/product/${cat.slug}`)}
              className="flex items-center justify-between py-1 hover:text-[#e3c88f]"
            >
              <span>{cat.name}</span>
              <span className="text-[9px] text-[#9aa89e]">{cat.product_count}</span>
            </a>
          ))}
          <div className="my-1 border-t border-[#1e3d33]" />
          <a href="/craft" onClick={(e) => go(e, '/craft')} className="py-1 hover:text-[#e3c88f]">
            Our Craft
          </a>
          <a href="/care" onClick={(e) => go(e, '/care')} className="py-1 hover:text-[#e3c88f]">
            Lifetime Care
          </a>
          <a href="/shipping-returns" onClick={(e) => go(e, '/shipping-returns')} className="py-1 hover:text-[#e3c88f]">
            Delivery &amp; Exchange
          </a>
          <a href="/track-order" onClick={(e) => go(e, '/track-order')} className="py-1 hover:text-[#e3c88f]">
            Track Order
          </a>
          <a href="/#contact" onClick={(e) => go(e, '/#contact')} className="py-1 hover:text-[#e3c88f]">
            Contact
          </a>
          <div className="flex items-center justify-between border-t border-[#1e3d33] pt-3">
            <span className="text-[10px] text-[#9ea79d]">Currency Preview</span>
            <div className="flex gap-1.5">
              {(['BDT', 'USD', 'GBP'] as CurrencyCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setCurrency(code)}
                  className={`border px-2.5 py-1 text-[10px] ${
                    currency === code
                      ? 'border-[#d3b46e] bg-[#d3b46e] font-semibold text-[#031c17]'
                      : 'border-[#315348] text-[#d0cbbb]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
          </div>
          <a href="/checkout" onClick={(e) => go(e, '/checkout')} className="py-1 text-[#e3c88f]">
            Checkout ({cartCount})
          </a>
        </nav>
      )}
    </header>
  );
}
