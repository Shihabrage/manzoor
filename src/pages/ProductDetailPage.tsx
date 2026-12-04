import {
  ArrowLeft,
  ArrowUpRight,
  Box,
  Check,
  ChevronRight,
  Gift,
  Heart,
  Minus,
  Plus,
  Rotate3d,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  ZoomIn,
} from 'lucide-react';
import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import { ProductCard } from '@/components/ProductCard';
import { ProductInspectorModal, type InspectMode } from '@/components/ProductInspectorModal';
import { usePageMeta } from '@/lib/seo';
import {
  formatBDT,
  formatWhatsAppUrl,
  getProductDetail,
  resolveMediaUrl,
  type Product,
  type ProductDetailResponse,
} from '@/lib/store-api';
import { useStore } from '@/lib/store-context';

export function ProductDetailPage({ categorySlug, productSlug }: { categorySlug: string; productSlug: string }) {
  const { navigate, brand, currency, formatPrice, addToCart, toggleWishlist, isWishlisted } = useStore();
  const [data, setData] = useState<ProductDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeImage, setActiveImage] = useState('');
  const [inspectMode, setInspectMode] = useState<InspectMode | null>(null);
  const [qty, setQty] = useState(1);

  const requestedCategory = categorySlug.trim().toLowerCase();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setData(null);
    setQty(1);
    setInspectMode(null);

    const enforceCategory = requestedCategory && requestedCategory !== 'all' ? requestedCategory : undefined;

    getProductDetail(productSlug, enforceCategory)
      .then((res) => {
        if (!active) return;
        const actualCategory = res.product.category_slug.trim().toLowerCase();
        if (enforceCategory && actualCategory !== enforceCategory) {
          setError('This piece does not belong to this category.');
          setData(null);
          return;
        }

        const canonicalPath = `/product/${res.product.category_slug}/${res.product.slug}`;
        if (window.location.pathname !== canonicalPath) {
          window.history.replaceState({}, '', canonicalPath);
        }

        const isolatedRelated = (res.related_products ?? []).filter(
          (rel) =>
            rel.category_slug.trim().toLowerCase() === actualCategory && rel.slug !== res.product.slug,
        );

        setData({ ...res, related_products: isolatedRelated });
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
  }, [requestedCategory, productSlug]);

  const productJsonLd = useMemo(() => {
    if (!data?.product) return null;
    const p = data.product;
    const origin = 'https://manzoorbd.com';
    const absImage = /^https?:\/\//i.test(p.image) ? p.image : `${origin}${p.image}`;
    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Product',
          name: p.name,
          description: p.description,
          sku: p.sku,
          image: [absImage],
          brand: { '@type': 'Brand', name: 'MANZOOR' },
          category: p.category_name,
          material: p.material || undefined,
          offers: {
            '@type': 'Offer',
            url: `${origin}/product/${p.category_slug}/${p.slug}`,
            priceCurrency: 'BDT',
            price: p.price,
            availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
            seller: { '@type': 'Organization', name: 'MANZOOR' },
          },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
            { '@type': 'ListItem', position: 2, name: p.category_name, item: `${origin}/product/${p.category_slug}` },
            {
              '@type': 'ListItem',
              position: 3,
              name: p.name,
              item: `${origin}/product/${p.category_slug}/${p.slug}`,
            },
          ],
        },
      ],
    };
  }, [data]);

  usePageMeta({
    title: data?.product ? `${data.product.name} — ${formatBDT(data.product.price)} | MANZOOR` : 'MANZOOR Gulshan, Dhaka',
    description:
      data?.product?.description?.slice(0, 165) ||
      'Heirloom handcrafted luxury creations rooted in Gulshan, Dhaka by MANZOOR.',
    canonicalPath: data?.product
      ? `/product/${data.product.category_slug}/${data.product.slug}`
      : `/product/${requestedCategory}/${productSlug}`,
    jsonLd: productJsonLd,
  });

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
    const returnHref =
      requestedCategory && requestedCategory !== 'all' ? `/product/${requestedCategory}` : '/product/all';
    return (
      <div className="mx-auto max-w-xl px-5 py-20 text-center">
        <h1 className="serif text-4xl">Piece not found</h1>
        <p className="mt-3 text-sm text-[#b8b8ac]">{error || 'This product may have been archived.'}</p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <a
            href={returnHref}
            onClick={(e) => go(e, returnHref)}
            className="inline-flex items-center gap-2 border border-[#d3b46e] bg-[#d3b46e] px-5 py-3 text-[10px] font-semibold uppercase tracking-[.16em] text-[#031c17]"
          >
            <ArrowLeft size={14} /> Return to Collection
          </a>
          {returnHref !== '/product/all' && (
            <a
              href="/product/all"
              onClick={(e) => go(e, '/product/all')}
              className="inline-flex items-center gap-2 border border-[#315348] bg-[#082f26] px-5 py-3 text-[10px] font-semibold uppercase tracking-[.16em] text-[#f1e7d2] hover:border-[#d3b46e]"
            >
              Browse All Creations
            </a>
          )}
        </div>
      </div>
    );
  }

  const product: Product = data.product;
  const gallery = product.gallery.length ? product.gallery : [product.image];
  const wishlisted = isWishlisted(product.slug);
  const outOfStock = product.stock <= 0;
  const isLimited = product.stock > 0 && product.stock <= 3;
  const availabilityLabel = outOfStock
    ? 'Currently Reserved'
    : isLimited
      ? `Limited Edition · Only ${product.stock} Remaining`
      : 'Available in Gulshan Studio';
  const privateViewingUrl = formatWhatsAppUrl(
    brand.whatsapp_number || '+8801534643289',
    `Assalamu Alaikum MANZOOR, I would like to arrange a private viewing (Gulshan studio or live WhatsApp video) for ${product.name} (${formatBDT(product.price)}).`,
  );
  const relatedProducts = data.related_products.filter(
    (rel) => rel.category_slug.trim().toLowerCase() === product.category_slug.trim().toLowerCase() && rel.slug !== product.slug,
  );
  const displayedImage = resolveMediaUrl(activeImage || product.image);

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
        {/* Gallery with 360°, Isometric & Macro Inspection Studio */}
        <div>
          <button
            type="button"
            onClick={() => setInspectMode('360')}
            aria-label={`Inspect ${product.name} in 360° and isometric studio view`}
            className="group relative block aspect-[3/4] w-full overflow-hidden border border-[#24483d] bg-[#0b352b] text-left"
          >
            <img
              src={displayedImage}
              alt={product.image_alt || product.name}
              width={860}
              height={1146}
              className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]"
            />
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 border border-[#d3b46e]/60 bg-[#031c17]/85 px-3 py-1.5 text-[10px] uppercase tracking-[.16em] text-[#e3c88f] backdrop-blur-sm transition group-hover:border-[#d3b46e] group-hover:bg-[#052921]">
              <Rotate3d size={14} /> 360° · Isometric Inspect
            </span>
          </button>

          {/* Direct Inspection Mode Launchers */}
          <div className="mt-3 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setInspectMode('360')}
              className="flex items-center justify-center gap-1.5 border border-[#24483d] bg-[#082b23] px-2.5 py-2.5 text-[10px] uppercase tracking-[.14em] text-[#e3c88f] transition hover:border-[#d3b46e] hover:bg-[#0c392f]"
            >
              <Rotate3d size={14} className="shrink-0 text-[#d0ae68]" />
              <span>360° Orbit</span>
            </button>
            <button
              type="button"
              onClick={() => setInspectMode('isometric')}
              className="flex items-center justify-center gap-1.5 border border-[#24483d] bg-[#082b23] px-2.5 py-2.5 text-[10px] uppercase tracking-[.14em] text-[#e3c88f] transition hover:border-[#d3b46e] hover:bg-[#0c392f]"
            >
              <Box size={14} className="shrink-0 text-[#d0ae68]" />
              <span>Isometric View</span>
            </button>
            <button
              type="button"
              onClick={() => setInspectMode('macro')}
              className="flex items-center justify-center gap-1.5 border border-[#24483d] bg-[#082b23] px-2.5 py-2.5 text-[10px] uppercase tracking-[.14em] text-[#e3c88f] transition hover:border-[#d3b46e] hover:bg-[#0c392f]"
            >
              <ZoomIn size={14} className="shrink-0 text-[#d0ae68]" />
              <span>Macro Zoom</span>
            </button>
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
              className="mono text-[10px] uppercase tracking-[.2em] text-[#d0ae68] hover:underline"
            >
              {product.category_name}
            </a>
            <span className="font-mono text-[10px] text-[#8d9c92]">SKU: {product.sku}</span>
          </div>

          <h1 className="serif mt-2 text-[38px] leading-[1.02] tracking-[-.03em] sm:text-[52px]">
            {product.name}
          </h1>
          {product.subtitle && <p className="mt-2 text-sm text-[#c8c8bc]">{product.subtitle}</p>}

          <div className="mt-5 flex flex-wrap items-baseline gap-3 border-y border-[#24483d] py-4">
            <span className="text-2xl font-semibold text-[#f3eddf]">{formatPrice(product.price)}</span>
            {currency !== 'BDT' && (
              <span className="text-xs text-[#9ea79d]">({formatBDT(product.price)} billed)</span>
            )}
            <span className="mono text-[9px] uppercase tracking-[.18em] text-[#d0ae68]">
              Studio Direct · Heirloom Value
            </span>
            <span
              className={`ml-auto inline-flex items-center gap-1 text-[10px] uppercase tracking-[.14em] ${
                outOfStock ? 'text-[#f0a69b]' : isLimited ? 'text-[#e3c88f]' : 'text-[#b9d9ba]'
              }`}
            >
              {!outOfStock && <Check size={13} />}
              {availabilityLabel}
            </span>
          </div>

          <p className="mt-5 text-[13px] leading-[1.9] text-[#d0cbbb]">{product.description}</p>

          {/* Heirloom Material, Specifications, Sensory Fit & Lifetime Care */}
          <dl className="mt-6 grid gap-4 border border-[#24483d] bg-[#082f26] p-4 text-xs sm:grid-cols-2">
            {product.material && (
              <div>
                <dt className="mono text-[9px] uppercase tracking-[.18em] text-[#d0ae68]">Heirloom Material &amp; Craft</dt>
                <dd className="mt-1 leading-relaxed text-[#e8e3d8]">{product.material}</dd>
              </div>
            )}
            {product.dimensions && (
              <div>
                <dt className="mono text-[9px] uppercase tracking-[.18em] text-[#d0ae68]">Dimensions &amp; Fit</dt>
                <dd className="mt-1 leading-relaxed text-[#e8e3d8]">{product.dimensions}</dd>
              </div>
            )}
            <div className="border-t border-[#24483d] pt-3 sm:col-span-2">
              <dt className="mono text-[9px] uppercase tracking-[.18em] text-[#d0ae68]">How It Feels &amp; What Fits</dt>
              <dd className="mt-1 leading-relaxed text-[#e8e3d8]">
                {product.category_slug === 'handbags'
                  ? 'Structured yet balanced for effortless shoulder or hand carry without losing its line. Thoughtfully proportioned for your smartphone, wallet, sunglasses, and daily essentials from Gulshan meetings to evening dawats.'
                  : product.category_slug === 'scarves'
                    ? 'Breathable, feather-light weave designed to drape smoothly without slipping in Dhaka weather—tailored for effortless modest elegance across Eid, receptions, and refined evenings.'
                    : 'Feather-light, skin-kind 925 sterling silver beneath 2.5-micron 18k champagne-gold vermeil—crafted for quiet daily wear in Dhaka humidity and backed by complimentary lifetime re-polishing.'}
              </dd>
            </div>
            <div className="border-t border-[#24483d] pt-3 sm:col-span-2">
              <dt className="mono text-[9px] uppercase tracking-[.18em] text-[#d0ae68]">Lifetime Care</dt>
              <dd className="mt-1 leading-relaxed text-[#d0cbbb]">
                Every MANZOOR piece is crafted for permanence and arrives in archival presentation packaging with complimentary lifetime conditioning, hardware or finish care, and preservation guidance from our Gulshan studio.
              </dd>
            </div>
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
              {outOfStock ? 'Currently Reserved' : 'Add to Bag'}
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

          {/* Inline Zero-Regret Risk Reversal */}
          <div className="mt-3 flex items-start gap-2.5 border border-[#2b5245] bg-[#041f19] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#d0cbbb]">
            <ShieldCheck size={15} className="mt-0.5 shrink-0 text-[#b9d9ba]" />
            <span>
              <strong className="text-[#f3eddf]">Dhaka Open-Box Inspection:</strong> Check leather grain, drape, or finish in person before paying on Cash on Delivery · <strong className="text-[#f3eddf]">7-Day Effortless Exchange</strong>.
            </span>
          </div>

          {privateViewingUrl && (
            <a
              href={privateViewingUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 border border-[#315348] bg-[#041f19] text-[10px] font-medium uppercase tracking-[.16em] text-[#d0cbbb] transition hover:border-[#d3b46e] hover:text-[#e3c88f]"
            >
              Book a Private Viewing · Gulshan Studio or Live Video
              <ArrowUpRight size={13} />
            </a>
          )}

          {/* Inside Your MANZOOR Keepsake Box (Self-Gifting Unboxing Ritual) */}
          <div className="mt-6 border border-[#d3b46e]/35 bg-[#041f19] p-4">
            <div className="flex items-center gap-2">
              <Gift size={15} className="text-[#d0ae68]" />
              <p className="mono text-[9px] uppercase tracking-[.2em] text-[#d0ae68]">Inside Your MANZOOR Keepsake Box</p>
            </div>
            <ul className="mt-2.5 grid gap-1.5 text-[11px] text-[#d0cbbb] sm:grid-cols-2">
              <li className="flex items-center gap-1.5">
                <Check size={12} className="shrink-0 text-[#d0ae68]" /> Signature emerald keepsake box
              </li>
              <li className="flex items-center gap-1.5">
                <Check size={12} className="shrink-0 text-[#d0ae68]" />{' '}
                {product.category_slug === 'everyday-jewelry'
                  ? 'Suede-lined anti-tarnish jewel pouch'
                  : 'Breathable cotton dust bag & tissue'}
              </li>
              <li className="flex items-center gap-1.5">
                <Check size={12} className="shrink-0 text-[#d0ae68]" /> Authenticity &amp; lifetime care card
              </li>
              <li className="flex items-center gap-1.5">
                <Check size={12} className="shrink-0 text-[#d0ae68]" /> Optional handwritten gift note at checkout
              </li>
            </ul>
          </div>

          {/* Delivery, Care & Payment Info */}
          <div className="mt-7 space-y-2.5 border-t border-[#24483d] pt-5 text-xs text-[#c5c3b6]">
            <div className="flex items-start gap-2.5">
              <Sparkles size={15} className="mt-0.5 shrink-0 text-[#d0ae68]" />
              <span>
                <strong className="text-[#f3eddf]">Complimentary Lifetime Care</strong> &amp; archival dust bag / keepsake presentation.{' '}
                <a href="/care" onClick={(e) => go(e, '/care')} className="text-[#d0ae68] underline hover:text-white">
                  Care guide
                </a>
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <Truck size={15} className="mt-0.5 shrink-0 text-[#d0ae68]" />
              <span>
                <strong className="text-[#f3eddf]">Complimentary White-Glove Delivery in Bangladesh</strong> &amp; insured worldwide shipping.{' '}
                <a href="/shipping-returns" onClick={(e) => go(e, '/shipping-returns')} className="text-[#d0ae68] underline hover:text-white">
                  Delivery &amp; exchange
                </a>
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck size={15} className="mt-0.5 shrink-0 text-[#d0ae68]" />
              <span>
                Pay via <strong className="text-[#f3eddf]">Cash on Delivery</strong>,{' '}
                <strong className="text-[#f3eddf]">bKash ({brand.bkash_number})</strong>, or{' '}
                <strong className="text-[#f3eddf]">International Payment</strong>.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive 360°, Isometric & Macro Craft Inspection Studio */}
      {inspectMode && (
        <ProductInspectorModal
          product={product}
          gallery={gallery}
          initialImage={activeImage || product.image}
          initialMode={inspectMode}
          onClose={() => setInspectMode(null)}
        />
      )}

      {/* Same-Category Related Products Section */}
      {relatedProducts.length > 0 && (
        <section className="mt-16 border-t border-[#24483d] pt-12" aria-labelledby="related-heading">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="mono text-[9px] uppercase tracking-[.2em] text-[#d0ae68]">
                More from {product.category_name}
              </p>
              <h2 id="related-heading" className="serif mt-2 text-[34px] leading-none sm:text-[44px]">
                Related creations
              </h2>
            </div>
            <a
              href={`/product/${product.category_slug}`}
              onClick={(e) => go(e, `/product/${product.category_slug}`)}
              className="text-[10px] font-semibold uppercase tracking-[.15em] text-[#e3c88f] hover:text-white"
            >
              View all {product.category_name}
            </a>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.slug} product={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
