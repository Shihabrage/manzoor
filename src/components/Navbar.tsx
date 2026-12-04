import { Heart, Menu, ShoppingBag, X } from 'lucide-react';
import { useState, type MouseEvent } from 'react';
import { ManzoorLogo } from '@/components/ManzoorLogo';
import { useStore } from '@/lib/store-context';

export function Navbar() {
  const {
    pathname,
    navigate,
    brand,
    categories,
    cartCount,
    wishlist,
    setCartOpen,
    setWishlistOpen,
  } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);

  function go(event: MouseEvent<HTMLAnchorElement>, to: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setMenuOpen(false);
    navigate(to);
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[#24483d] bg-[#062a22]/95 backdrop-blur-md">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-[#d3b46e] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-[#031c17]"
      >
        Skip to main content
      </a>

      <div className="flex min-h-8 flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-[#031c17] px-4 py-1.5 text-center text-[9px] uppercase tracking-[.18em] text-[#e3c88f] sm:text-[10px]">
        <span>{brand.announcement}</span>
        {brand.bangla_tagline && (
          <span className="hidden text-[#c8c8bc] sm:inline">· {brand.bangla_tagline}</span>
        )}
      </div>

      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-5 py-3 sm:px-8 lg:px-12">
        <a
          href="/"
          onClick={(e) => go(e, '/')}
          className="flex shrink-0 items-center py-0.5 transition hover:opacity-90"
          aria-label="MANZOOR home"
        >
          <ManzoorLogo />
        </a>

        <nav
          className="hidden items-center gap-6 text-[10px] uppercase tracking-[.16em] text-[#d0cbbb] lg:flex"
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
            href="/atelier"
            onClick={(e) => go(e, '/atelier')}
            className={`transition hover:text-[#e3c88f] ${pathname === '/atelier' ? 'text-[#e3c88f]' : ''}`}
          >
            Atelier
          </a>
          <a
            href="/care"
            onClick={(e) => go(e, '/care')}
            className={`transition hover:text-[#e3c88f] ${pathname === '/care' ? 'text-[#e3c88f]' : ''}`}
          >
            Lifetime Care
          </a>
          <a href="/#contact" onClick={(e) => go(e, '/#contact')} className="transition hover:text-[#e3c88f]">
            Concierge
          </a>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setWishlistOpen(true)}
            className="relative grid h-10 w-10 place-items-center rounded-full border border-[#315348] text-[#e3c88f] transition hover:border-[#d3b46e] hover:bg-[#0c3a2f]"
            aria-label={`Wishlist (${wishlist.length} saved items)`}
          >
            <Heart size={17} strokeWidth={1.6} />
            {wishlist.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#d3b46e] px-1 text-[9px] font-bold text-[#031c17]">
                {wishlist.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="relative flex h-10 items-center gap-2 rounded-full border border-[#d3b46e]/70 bg-[#0a3329] px-3.5 text-[10px] font-semibold uppercase tracking-[.14em] text-[#f3eddf] transition hover:border-[#d3b46e] hover:bg-[#124538]"
            aria-label={`Shopping bag (${cartCount} items)`}
          >
            <ShoppingBag size={16} strokeWidth={1.6} className="text-[#e3c88f]" />
            <span className="hidden sm:inline">Bag</span>
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#d3b46e] px-1.5 text-[10px] font-bold text-[#031c17]">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-full border border-[#315348] lg:hidden"
            aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? (
              <X size={19} strokeWidth={1.6} className="text-[#e3c88f]" />
            ) : (
              <Menu size={19} strokeWidth={1.6} className="text-[#e3c88f]" />
            )}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          className="grid gap-3 border-t border-[#24483d] bg-[#041f19] px-5 py-5 text-[11px] uppercase tracking-[.14em] text-[#d0cbbb] lg:hidden"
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
          <a href="/atelier" onClick={(e) => go(e, '/atelier')} className="py-1 hover:text-[#e3c88f]">
            The Dhaka Atelier
          </a>
          <a href="/care" onClick={(e) => go(e, '/care')} className="py-1 hover:text-[#e3c88f]">
            Lifetime Care
          </a>
          <a href="/shipping-returns" onClick={(e) => go(e, '/shipping-returns')} className="py-1 hover:text-[#e3c88f]">
            Delivery &amp; Exchange
          </a>
          <a href="/#contact" onClick={(e) => go(e, '/#contact')} className="py-1 hover:text-[#e3c88f]">
            Concierge
          </a>
          <a href="/checkout" onClick={(e) => go(e, '/checkout')} className="py-1 text-[#e3c88f]">
            Checkout ({cartCount})
          </a>
        </nav>
      )}
    </header>
  );
}
