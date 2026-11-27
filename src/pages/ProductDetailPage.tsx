import { ArrowLeft, Check, ChevronRight, Heart, Minus, Plus, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import { useEffect, useState, type MouseEvent } from 'react';
import { ProductCard } from '@/components/ProductCard';
import { formatBDT, getProductDetail, resolveMediaUrl, type Product, type ProductDetailResponse } from '@/lib/store-api';
import { useStore } from '@/lib/store-context';

export function ProductDetailPage({ productSlug }: { categorySlug: string; productSlug: string }) {
  const { navigate, brand, addToCart, toggleWishlist, isWishlisted } = useStore();
  const [data, setData] = useState<ProductDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeImage, setActiveImage] = useState('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setQty(1);
    getProductDetail(productSlug)
      .then((res) => {
        if (!active) return;
        setData(res);
        setActiveImage(res.product.image);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Product not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [productSlug]);

  function go(event: MouseEvent<HTMLAnchorElement>, to: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(to);
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12">
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="aspect-[3/4] animate-pulse bg-[#0c392f]" />
          <div className="space-y-4">
            <div className="h-4 w-32 animate-pulse bg-[#0c392f]" />
            <div className="h-12 w-3/4 animate-pulse bg-[#0c392f]" />
            <div className="h-24 w-full animate-pulse bg-[#0c392f]" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-xl px-5 py-20 text-center">
        <h1 className="serif text-4xl">Piece not found</h1>
        <p className="mt-3 text-sm text-[#b8b8ac]">{error || 'This product may have been archived.'}</p>
        <a
          href="/product/all"
          onClick={(e) => go(e, '/product/all')}
          className="mt-6 inline-flex items-center gap-2 border border-[#d3b46e] bg-[#d3b46e] px-5 py-3 text-[10px] font-semibold uppercase tracking-[.16em] text-[#031c17]"
        >
          <ArrowLeft size={14} /> Return to Collection
        </a>
      </div>
    );
  }

  const product: Product = data.product;
  const gallery = product.gallery.length ? product.gallery : [product.image];
  const wishlisted = isWishlisted(product.slug);
  const hasDiscount = Boolean(product.compare_at_price && product.compare_at_price > product.price);
  const outOfStock = product.stock <= 0;

  return (
    <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 sm:py-12 lg:px-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[.14em] text-[#9ea79d]">
        <a href="/" onClick={(e) => go(e, '/')} className="hover:text-[#e3c88f]">
          Home
        </a>
        <ChevronRight size={12} />
        <a
          href={`/product/${product.category_slug}`}
          onClick={(e) => go(e, `/product/${product.category_slug}`)}
          className="hover:text-[#e3c88f]"
        >
          {product.category_name}
        </a>
        <ChevronRight size={12} />
        <span className="text-[#e3c88f]">{product.name}</span>
      </nav>

      {/* Main Product Grid */}
      <div className="grid gap-10 lg:grid-cols-[1.02fr_.98fr] lg:gap-14">
        {/* Gallery */}
        <div>
          <div className="relative aspect-[3/4] overflow-hidden border border-[#24483d] bg-[#0b352b]">
            <img
              src={resolveMediaUrl(activeImage || product.image)}
              alt={product.image_alt || product.name}
              width={860}
              height={1146}
              className="h-full w-full object-cover"
            />
            {hasDiscount && (
              <span className="absolute left-4 top-4 bg-[#d3b46e] px-3 py-1 text-[10px] font-semibold uppercase tracking-[.14em] text-[#031c17]">
                Save {formatBDT(product.compare_at_price! - product.price)}
              </span>
            )}
          </div>

          {gallery.length > 1 && (
            <div className="mt-4 flex gap-3 overflow-x-auto">
              {gallery.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(imgUrl)}
                  className={`h-24 w-20 shrink-0 overflow-hidden border transition ${
                    (activeImage || product.image) === imgUrl
                      ? 'border-[#d3b46e]'
                      : 'border-[#24483d] opacity-70 hover:opacity-100'
                  }`}
                >
                  <img
                    src={resolveMediaUrl(imgUrl)}
                    alt={`${product.name} view ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details & Actions */}
        <div className="flex flex-col justify-start">
          <div className="flex items-center justify-between gap-4">
            <a
              href={`/product/${product.category_slug}`}
              onClick={(e) => go(e, `/product/${product.category_slug}`)}
              className="mono text-[10px] uppercase tracking-[.18em] text-[#d0ae68] hover:underline"
            >
              {product.category_name}
            </a>
            <span className="mono text-[10px] text-[#8d9c92]">SKU: {product.sku}</span>
          </div>

          <h1 className="serif mt-2 text-[38px] leading-[1.02] tracking-[-.03em] sm:text-[52px]">
            {product.name}
          </h1>
          {product.subtitle && <p className="mt-2 text-sm text-[#c8c8bc]">{product.subtitle}</p>}

          <div className="mt-5 flex flex-wrap items-baseline gap-3 border-y border-[#24483d] py-4">
            <span className="text-2xl font-semibold text-[#f3eddf]">{formatBDT(product.price)}</span>
            {hasDiscount && (
              <span className="text-sm text-[#8d9c92] line-through">{formatBDT(product.compare_at_price!)}</span>
            )}
            <span
              className={`ml-auto inline-flex items-center gap-1 text-[10px] uppercase tracking-[.14em] ${
                outOfStock ? 'text-[#f0a69b]' : 'text-[#b9d9ba]'
              }`}
            >
              {!outOfStock && <Check size={13} />}
              {outOfStock ? 'Currently Sold Out' : `In Stock (${product.stock} available)`}
            </span>
          </div>

          <p className="mt-5 text-[13px] leading-[1.9] text-[#d0cbbb]">{product.description}</p>

          {/* Specifications */}
          <dl className="mt-6 grid gap-3 border border-[#24483d] bg-[#082f26] p-4 text-xs sm:grid-cols-2">
            {product.material && (
              <div>
                <dt className="mono text-[9px] uppercase tracking-[.15em] text-[#d0ae68]">Material & Craft</dt>
                <dd className="mt-1 text-[#e8e3d8]">{product.material}</dd>
              </div>
            )}
            {product.dimensions && (
              <div>
                <dt className="mono text-[9px] uppercase tracking-[.15em] text-[#d0ae68]">Dimensions</dt>
                <dd className="mt-1 text-[#e8e3d8]">{product.dimensions}</dd>
              </div>
            )}
          </dl>

          {/* Quantity + Buttons */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <div className="inline-flex h-12 items-center border border-[#315348] bg-[#041f19]">
              <button
                type="button"
                disabled={qty <= 1}
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="grid h-full w-10 place-items-center text-[#d0cbbb] hover:bg-[#0e3c31] disabled:opacity-40"
              >
                <Minus size={14} />
              </button>
              <span className="min-w-10 text-center text-sm font-medium">{qty}</span>
              <button
                type="button"
                disabled={outOfStock || qty >= product.stock}
                onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                aria-label="Increase quantity"
                className="grid h-full w-10 place-items-center text-[#d0cbbb] hover:bg-[#0e3c31] disabled:opacity-40"
              >
                <Plus size={14} />
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => addToCart(product, qty, true)}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 border border-[#d3b46e] bg-[#d3b46e] px-6 text-[10px] font-semibold uppercase tracking-[.16em] text-[#031c17] transition hover:bg-[#e2c47f] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ShoppingBag size={15} />
              {outOfStock ? 'Sold Out' : 'Add to Bag'}
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product.slug)}
              aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              className={`grid h-12 w-12 place-items-center border transition ${
                wishlisted
                  ? 'border-[#d3b46e] bg-[#d3b46e] text-[#031c17]'
                  : 'border-[#315348] bg-[#041f19] text-[#e3c88f] hover:border-[#d3b46e]'
              }`}
            >
              <Heart size={17} fill={wishlisted ? 'currentColor' : 'none'} />
            </button>
          </div>

          {!outOfStock && (
            <button
              type="button"
              onClick={() => {
                addToCart(product, qty, false);
                navigate('/checkout');
              }}
              className="mt-3 h-11 w-full border border-[#d3b46e]/70 bg-transparent text-[10px] font-semibold uppercase tracking-[.16em] text-[#f1e7d2] transition hover:border-[#d3b46e] hover:bg-[#0c3a2f]"
            >
              Buy Now · Proceed to Checkout
            </button>
          )}

          {/* Delivery & Payment Info */}
          <div className="mt-7 space-y-2.5 border-t border-[#24483d] pt-5 text-xs text-[#c5c3b6]">
            <div className="flex items-start gap-2.5">
              <Truck size={15} className="mt-0.5 shrink-0 text-[#d0ae68]" />
              <span>
                Inside Dhaka delivery: <strong className="text-[#f3eddf]">{formatBDT(brand.delivery_inside_dhaka)}</strong> (24–48h) ·
                Outside Dhaka: <strong className="text-[#f3eddf]">{formatBDT(brand.delivery_outside_dhaka)}</strong> (2–4 days)
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck size={15} className="mt-0.5 shrink-0 text-[#d0ae68]" />
              <span>
                Pay via <strong className="text-[#f3eddf]">Cash on Delivery</strong> or{' '}
                <strong className="text-[#f3eddf]">bKash Send Money ({brand.bkash_number})</strong> with TrxID verification.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products Section */}
      {data.related_products.length > 0 && (
        <section className="mt-16 border-t border-[#24483d] pt-12" aria-labelledby="related-heading">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="mono text-[9px] uppercase tracking-[.2em] text-[#d0ae68]">You may also appreciate</p>
              <h2 id="related-heading" className="serif mt-2 text-[34px] leading-none sm:text-[44px]">
                Related creations
              </h2>
            </div>
            <a
              href={`/product/${product.category_slug}`}
              onClick={(e) => go(e, `/product/${product.category_slug}`)}
              className="text-[10px] font-semibold uppercase tracking-[.15em] text-[#e3c88f] hover:text-white"
            >
              More in {product.category_name}
            </a>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {data.related_products.map((rel) => (
              <ProductCard key={rel.slug} product={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
