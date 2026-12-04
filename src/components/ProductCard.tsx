import { ArrowUpRight, Heart } from 'lucide-react';
import type { MouseEvent } from 'react';
import { resolveMediaUrl, type Product } from '@/lib/store-api';
import { useStore } from '@/lib/store-context';

export function ProductCard({ product }: { product: Product }) {
  const { navigate, toggleWishlist, isWishlisted, formatPrice } = useStore();
  const detailHref = `/product/${product.category_slug}/${product.slug}`;
  const wishlisted = isWishlisted(product.slug);
  const outOfStock = product.stock <= 0;
  const secondaryImage =
    product.gallery && product.gallery.length > 1 && product.gallery[1] !== product.image
      ? product.gallery[1]
      : null;

  function openDetail(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(detailHref);
  }

  return (
    <article className="group flex flex-col border border-[#24483d] bg-[#082f26] transition duration-500 hover:border-[#c7a361]/70">
      <div className="relative aspect-[3/4] overflow-hidden bg-[#0c392f]">
        <a href={detailHref} onClick={openDetail} className="block h-full w-full">
          <img
            src={resolveMediaUrl(product.image)}
            alt={product.image_alt || product.name}
            width={640}
            height={853}
            loading="lazy"
            decoding="async"
            className={`h-full w-full object-cover transition duration-700 ${
              secondaryImage ? 'group-hover:opacity-0' : 'group-hover:scale-[1.04]'
            }`}
          />
          {secondaryImage && (
            <img
              src={resolveMediaUrl(secondaryImage)}
              alt={`${product.name} alternate angle`}
              width={640}
              height={853}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-700 group-hover:scale-[1.03] group-hover:opacity-100"
            />
          )}
        </a>

        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1.5">
          {outOfStock && (
            <span className="bg-[#031c17]/85 px-2.5 py-1 text-[9px] font-medium uppercase tracking-[.18em] text-[#e3c88f]">
              Reserved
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
              : 'border-white/25 bg-[#031c17]/60 text-[#f3eddf] hover:border-[#d3b46e] hover:text-[#e3c88f]'
          }`}
        >
          <Heart size={15} strokeWidth={1.7} fill={wishlisted ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <p className="mono text-[9px] uppercase tracking-[.2em] text-[#d0ae68]">
            {product.category_name || product.category_slug}
          </p>
          <a href={detailHref} onClick={openDetail} className="mt-1.5 block">
            <h3 className="serif text-[22px] leading-snug text-[#f3eddf] transition group-hover:text-[#e3c88f]">
              {product.name}
            </h3>
          </a>
          {product.subtitle && (
            <p className="mt-1 line-clamp-1 text-[11px] text-[#b8b8ac]">{product.subtitle}</p>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#24483d] pt-3.5">
          <span className="text-[14px] font-medium tracking-[.02em] text-[#f3eddf]">{formatPrice(product.price)}</span>

          <a
            href={detailHref}
            onClick={openDetail}
            className="inline-flex items-center gap-1 text-[9px] font-medium uppercase tracking-[.18em] text-[#d0ae68] transition group-hover:text-[#f3eddf]"
          >
            {outOfStock ? 'Inquire' : 'Discover'}
            <ArrowUpRight size={13} strokeWidth={1.6} className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
        </div>
      </div>
    </article>
  );
}
