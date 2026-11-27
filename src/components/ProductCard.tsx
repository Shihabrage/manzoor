import { Heart, ShoppingBag } from 'lucide-react';
import type { MouseEvent } from 'react';
import { formatBDT, resolveMediaUrl, type Product } from '@/lib/store-api';
import { useStore } from '@/lib/store-context';

export function ProductCard({ product }: { product: Product }) {
  const { navigate, addToCart, toggleWishlist, isWishlisted } = useStore();
  const detailHref = `/product/${product.category_slug}/${product.slug}`;
  const wishlisted = isWishlisted(product.slug);
  const hasDiscount = Boolean(product.compare_at_price && product.compare_at_price > product.price);
  const outOfStock = product.stock <= 0;

  function openDetail(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(detailHref);
  }

  return (
    <article className="group flex flex-col border border-[#24483d] bg-[#082f26] transition hover:border-[#c7a361]/60">
      <div className="relative aspect-[3/4] overflow-hidden bg-[#0c392f]">
        <a href={detailHref} onClick={openDetail} className="block h-full w-full">
          <img
            src={resolveMediaUrl(product.image)}
            alt={product.image_alt || product.name}
            width={640}
            height={853}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
          />
        </a>

        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1.5">
          {hasDiscount && (
            <span className="bg-[#d3b46e] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[.14em] text-[#031c17]">
              Save {Math.round(((product.compare_at_price! - product.price) / product.compare_at_price!) * 100)}%
            </span>
          )}
          {outOfStock && (
            <span className="bg-[#3b1c1c] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[.14em] text-[#f5d0cb]">
              Sold Out
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => toggleWishlist(product.slug)}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className={`absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full border backdrop-blur-sm transition ${
            wishlisted
              ? 'border-[#d3b46e] bg-[#d3b46e] text-[#031c17]'
              : 'border-white/30 bg-[#031c17]/65 text-[#f3eddf] hover:border-[#d3b46e] hover:text-[#e3c88f]'
          }`}
        >
          <Heart size={15} strokeWidth={1.7} fill={wishlisted ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <p className="mono text-[9px] uppercase tracking-[.16em] text-[#d0ae68]">
            {product.category_name || product.category_slug}
          </p>
          <a href={detailHref} onClick={openDetail} className="mt-1 block">
            <h3 className="serif text-[21px] leading-snug text-[#f3eddf] transition group-hover:text-[#e3c88f]">
              {product.name}
            </h3>
          </a>
          {product.subtitle && (
            <p className="mt-1 line-clamp-1 text-[11px] text-[#b8b8ac]">{product.subtitle}</p>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#24483d] pt-3">
          <div className="flex items-baseline gap-2">
            <span className="text-[14px] font-semibold text-[#f3eddf]">{formatBDT(product.price)}</span>
            {hasDiscount && (
              <span className="text-[11px] text-[#8d9a90] line-through">{formatBDT(product.compare_at_price!)}</span>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToCart(product, 1, false)}
            className="inline-flex items-center gap-1.5 border border-[#d3b46e]/80 bg-[#d3b46e]/10 px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[.14em] text-[#f1e7d2] transition hover:bg-[#d3b46e] hover:text-[#031c17] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ShoppingBag size={13} strokeWidth={1.6} />
            {outOfStock ? 'Sold Out' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  );
}
