import { ArrowLeft, ArrowUpRight, KeyRound, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent, type MouseEvent } from 'react';
import { usePageMeta } from '@/lib/seo';
import {
  formatWhatsAppUrl,
  getExclusiveProductDetail,
  getExclusiveProducts,
  getExclusiveStatus,
  lockExclusive,
  resolveMediaUrl,
  unlockExclusive,
  type ExclusiveProduct,
} from '@/lib/store-api';
import { useStore } from '@/lib/store-context';

export function ExclusivePage({ productSlug }: { productSlug?: string }) {
  const { navigate, brand } = useStore();
  const [checking, setChecking] = useState(true);
  const [unlocked, setUnlocked] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [unlockBusy, setUnlockBusy] = useState(false);
  const [unlockError, setUnlockError] = useState('');

  const [products, setProducts] = useState<ExclusiveProduct[]>([]);
  const [detail, setDetail] = useState<ExclusiveProduct | null>(null);
  const [related, setRelated] = useState<ExclusiveProduct[]>([]);
  const [activeImage, setActiveImage] = useState('');
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [catalogError, setCatalogError] = useState('');

  usePageMeta({
    title:
      unlocked && detail
        ? `${detail.name} — Exclusive Collection | MANZOOR`
        : 'Exclusive Collection — By Invitation Only | MANZOOR',
    description: 'Exclusive Collection — By invitation only. Private jewelry salon by MANZOOR, Gulshan, Dhaka.',
    canonicalPath: productSlug ? `/exclusive/${productSlug}` : '/exclusive',
    noindex: true,
    jsonLd: null,
  });

  const loadUnlockedData = useCallback(async () => {
    setLoadingCatalog(true);
    setCatalogError('');
    try {
      if (productSlug) {
        const res = await getExclusiveProductDetail(productSlug);
        setDetail(res.product);
        setRelated(res.related_products ?? []);
        setActiveImage(res.product.image);
      } else {
        setDetail(null);
        setRelated([]);
        const res = await getExclusiveProducts();
        setProducts(res.products ?? []);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load Exclusive Collection.';
      if (/invitation|401|required/i.test(msg)) {
        setUnlocked(false);
        setProducts([]);
        setDetail(null);
      } else {
        setCatalogError(msg);
      }
    } finally {
      setLoadingCatalog(false);
    }
  }, [productSlug]);

  useEffect(() => {
    let active = true;
    setChecking(true);
    getExclusiveStatus()
      .then((res) => {
        if (!active) return;
        setUnlocked(Boolean(res.unlocked));
        if (res.unlocked) {
          void loadUnlockedData();
        }
      })
      .catch(() => {
        if (active) setUnlocked(false);
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [loadUnlockedData]);

  async function handleUnlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const candidate = codeInput.trim();
    if (!candidate) return;
    setUnlockBusy(true);
    setUnlockError('');
    try {
      const res = await unlockExclusive(candidate);
      if (res.unlocked) {
        setCodeInput('');
        setUnlocked(true);
        await loadUnlockedData();
      }
    } catch (err) {
      setUnlockError(err instanceof Error ? err.message : 'Invalid invitation code.');
    } finally {
      setUnlockBusy(false);
    }
  }

  async function handleLock() {
    try {
      await lockExclusive();
    } finally {
      setUnlocked(false);
      setProducts([]);
      setDetail(null);
      setRelated([]);
    }
  }

  function go(event: MouseEvent<HTMLAnchorElement>, to: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(to);
  }

  const whatsappNumber = brand.whatsapp_number || '+8801534643289';
  const requestAccessWhatsApp = formatWhatsAppUrl(
    whatsappNumber,
    'Assalamu Alaikum MANZOOR, I would like to request private access to the Exclusive Collection.',
  );

  // Loading session check
  if (checking) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-xl items-center justify-center px-5 py-16">
        <div className="w-full border border-[#24483d] bg-[#041d17] p-10 text-center">
          <div className="mx-auto grid h-12 w-12 animate-pulse place-items-center rounded-full border border-[#d3b46e]/40 text-[#d3b46e]">
            <Lock size={20} strokeWidth={1.5} />
          </div>
          <p className="mt-4 mono text-[10px] uppercase tracking-[.22em] text-[#9ea79d]">
            Verifying private access…
          </p>
        </div>
      </div>
    );
  }

  // LOCKED STATE — strictly NO product previews, NO images, NO blurred thumbnails
  if (!unlocked) {
    return (
      <section className="mx-auto flex min-h-[76vh] max-w-[1440px] items-center justify-center px-5 py-16 sm:px-8 lg:px-12">
        <div className="w-full max-w-lg border border-[#d3b46e]/45 bg-[#041d17] p-8 text-center shadow-[0_24px_64px_rgba(2,14,11,0.6)] sm:p-12">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-[#d3b46e]/60 bg-[#082c23] text-[#e3c88f]">
            <Lock size={22} strokeWidth={1.5} />
          </div>

          <p className="mono mt-6 text-[9px] uppercase tracking-[.24em] text-[#d0ae68]">
            MANZOOR · Gulshan Private Salon
          </p>
          <h1 className="serif mt-2 text-[36px] leading-[1.08] tracking-[-.02em] text-[#f3eddf] sm:text-[46px]">
            Exclusive Collection
          </h1>
          <p className="mt-2 text-xs uppercase tracking-[.2em] text-[#e3c88f]">
            By invitation only
          </p>
          <p className="mx-auto mt-4 max-w-sm text-[13px] leading-[1.85] text-[#c5c3b6]">
            Our private jewelry archive is reserved for invited guests and private studio consultations. Enter your
            invitation code below or request access from our Gulshan concierge.
          </p>

          <form onSubmit={handleUnlock} className="mt-8 space-y-3 text-left">
            <label className="block text-[10px] uppercase tracking-[.16em] text-[#d0cbbb]">
              Invitation Code
              <div className="relative mt-2">
                <KeyRound size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9ea79d]" />
                <input
                  required
                  type="password"
                  autoComplete="off"
                  value={codeInput}
                  onChange={(e) => {
                    setCodeInput(e.target.value);
                    setUnlockError('');
                  }}
                  placeholder="Enter private access code"
                  className="w-full border border-[#315348] bg-[#062a22] py-3 pl-10 pr-3 text-xs normal-case text-[#f3eddf] outline-none transition focus:border-[#d3b46e]"
                />
              </div>
            </label>

            {unlockError && (
              <p role="alert" className="text-xs text-[#f0a69b]">
                {unlockError}
              </p>
            )}

            <button
              type="submit"
              disabled={unlockBusy}
              className="w-full border border-[#d3b46e] bg-[#d3b46e] py-3 text-[10px] font-semibold uppercase tracking-[.18em] text-[#031c17] transition hover:bg-[#e2c47f] disabled:opacity-50"
            >
              {unlockBusy ? 'Verifying…' : 'Enter Private Collection'}
            </button>
          </form>

          <div className="my-6 flex items-center gap-3 text-[10px] uppercase tracking-[.18em] text-[#7a8f85]">
            <span className="h-px flex-1 bg-[#24483d]" />
            <span>or</span>
            <span className="h-px flex-1 bg-[#24483d]" />
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            {requestAccessWhatsApp && (
              <a
                href={requestAccessWhatsApp}
                target="_blank"
                rel="noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-2 border border-[#d3b46e]/60 bg-[#082f26] px-5 py-3 text-[10px] font-semibold uppercase tracking-[.16em] text-[#e3c88f] transition hover:border-[#d3b46e] hover:bg-[#0e3e33]"
              >
                Request Access <ArrowUpRight size={13} />
              </a>
            )}
            <a
              href="/#contact"
              onClick={(e) => go(e, '/#contact')}
              className="inline-flex flex-1 items-center justify-center border border-[#315348] bg-transparent px-5 py-3 text-[10px] font-semibold uppercase tracking-[.16em] text-[#d0cbbb] transition hover:border-[#d3b46e] hover:text-[#f3eddf]"
            >
              Contact Studio
            </a>
          </div>
        </div>
      </section>
    );
  }

  // UNLOCKED DETAIL VIEW (/exclusive/:slug) — NO price, NO Add to Cart, only "Price on request" + "Inquire"
  if (productSlug) {
    if (loadingCatalog) {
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

    if (catalogError || !detail) {
      return (
        <div className="mx-auto max-w-xl px-5 py-20 text-center">
          <h1 className="serif text-4xl text-[#f3eddf]">Piece not found</h1>
          <p className="mt-3 text-sm text-[#b8b8ac]">{catalogError || 'This exclusive piece is unavailable.'}</p>
          <a
            href="/exclusive"
            onClick={(e) => go(e, '/exclusive')}
            className="mt-6 inline-flex items-center gap-2 border border-[#d3b46e] bg-[#d3b46e] px-5 py-3 text-[10px] font-semibold uppercase tracking-[.16em] text-[#031c17]"
          >
            <ArrowLeft size={14} /> Return to Exclusive Collection
          </a>
        </div>
      );
    }

    const gallery = detail.gallery.length ? detail.gallery : [detail.image];
    const inquireWhatsApp = formatWhatsAppUrl(
      whatsappNumber,
      `Assalamu Alaikum MANZOOR, I am inquiring about the Exclusive piece "${detail.name}" (SKU: ${detail.sku}). Please share private pricing and viewing availability.`,
    );

    return (
      <div className="mx-auto max-w-[1440px] px-5 py-10 sm:px-8 sm:py-14 lg:px-12">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <a
            href="/exclusive"
            onClick={(e) => go(e, '/exclusive')}
            className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[.16em] text-[#d0ae68] hover:text-white"
          >
            <ArrowLeft size={13} /> Back to Exclusive Collection
          </a>
          <button
            type="button"
            onClick={() => void handleLock()}
            className="inline-flex items-center gap-1.5 border border-[#315348] bg-[#041d17] px-3 py-1.5 text-[10px] uppercase tracking-[.15em] text-[#d0cbbb] hover:border-[#d3b46e] hover:text-[#e3c88f]"
          >
            <Lock size={11} /> Lock Salon
          </button>
        </div>

        <div className="grid gap-10 lg:grid-cols-[1.02fr_.98fr] lg:gap-14">
          <div>
            <div className="aspect-[3/4] overflow-hidden border border-[#24483d] bg-[#0c392f]">
              <img
                src={resolveMediaUrl(activeImage || detail.image)}
                alt={detail.image_alt || detail.name}
                className="h-full w-full object-cover"
              />
            </div>
            {gallery.length > 1 && (
              <div className="mt-3 flex gap-2.5 overflow-x-auto">
                {gallery.map((img) => (
                  <button
                    key={img}
                    type="button"
                    onClick={() => setActiveImage(img)}
                    className={`h-20 w-16 shrink-0 overflow-hidden border transition ${
                      (activeImage || detail.image) === img ? 'border-[#d3b46e]' : 'border-[#24483d] opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={resolveMediaUrl(img)} alt={detail.name} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col justify-start">
            <div className="flex items-center justify-between gap-4">
              <span className="mono text-[10px] uppercase tracking-[.22em] text-[#d0ae68]">
                Exclusive · By Invitation
              </span>
              <span className="font-mono text-[10px] text-[#8d9c92]">SKU: {detail.sku}</span>
            </div>

            <h1 className="serif mt-2 text-[38px] leading-[1.04] tracking-[-.03em] text-[#f3eddf] sm:text-[52px]">
              {detail.name}
            </h1>
            {detail.subtitle && <p className="mt-2 text-sm text-[#c8c8bc]">{detail.subtitle}</p>}

            {/* Strictly Price on request — NO numeric price tag */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-y border-[#24483d] py-4">
              <span className="serif text-2xl italic text-[#e3c88f]">Price on request</span>
              <span className="mono text-[9px] uppercase tracking-[.18em] text-[#d0ae68]">
                Private Consultation Only
              </span>
            </div>

            <p className="mt-5 text-[13px] leading-[1.9] text-[#d0cbbb]">{detail.description}</p>

            <dl className="mt-6 grid gap-4 border border-[#24483d] bg-[#082f26] p-4 text-xs sm:grid-cols-2">
              {detail.material && (
                <div>
                  <dt className="mono text-[9px] uppercase tracking-[.18em] text-[#d0ae68]">Material &amp; Craft</dt>
                  <dd className="mt-1 leading-relaxed text-[#e8e3d8]">{detail.material}</dd>
                </div>
              )}
              {detail.dimensions && (
                <div>
                  <dt className="mono text-[9px] uppercase tracking-[.18em] text-[#d0ae68]">Dimensions &amp; Fit</dt>
                  <dd className="mt-1 leading-relaxed text-[#e8e3d8]">{detail.dimensions}</dd>
                </div>
              )}
              <div className="border-t border-[#24483d] pt-3 sm:col-span-2">
                <dt className="mono text-[9px] uppercase tracking-[.18em] text-[#d0ae68]">Private Acquisition</dt>
                <dd className="mt-1 leading-relaxed text-[#d0cbbb]">
                  Every Exclusive piece is presented in our archival keepsake box with complimentary lifetime finish care.
                  Online direct checkout is disabled for private jewelry creations.
                </dd>
              </div>
            </dl>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              {inquireWhatsApp && (
                <a
                  href={inquireWhatsApp}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 border border-[#d3b46e] bg-[#d3b46e] px-6 text-[10px] font-semibold uppercase tracking-[.18em] text-[#031c17] transition hover:bg-[#e2c47f]"
                >
                  Inquire <ArrowUpRight size={14} />
                </a>
              )}
              <a
                href="/#contact"
                onClick={(e) => go(e, '/#contact')}
                className="inline-flex h-12 items-center justify-center border border-[#315348] bg-[#041f19] px-6 text-[10px] font-semibold uppercase tracking-[.16em] text-[#e3c88f] transition hover:border-[#d3b46e]"
              >
                Request Private Viewing
              </a>
            </div>

            <div className="mt-5 flex items-start gap-2.5 border border-[#2b5245] bg-[#041f19] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#d0cbbb]">
              <ShieldCheck size={15} className="mt-0.5 shrink-0 text-[#b9d9ba]" />
              <span>
                Private viewing available by appointment in Gulshan, Dhaka or via live video consultation with our studio concierge.
              </span>
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <section className="mt-16 border-t border-[#24483d] pt-12">
            <p className="mono text-[9px] uppercase tracking-[.2em] text-[#d0ae68]">More from Exclusive</p>
            <h2 className="serif mt-2 text-[32px] leading-none text-[#f3eddf] sm:text-[40px]">
              Private Archive Pieces
            </h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <ExclusiveCard key={item.slug} product={item} whatsappNumber={whatsappNumber} onOpen={(s) => navigate(`/exclusive/${s}`)} />
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  // UNLOCKED LISTING VIEW (/exclusive) — All jewelry, NO prices, NO Add to Cart
  return (
    <div className="mx-auto max-w-[1440px] px-5 py-10 sm:px-8 sm:py-14 lg:px-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#24483d] pb-8">
        <div>
          <p className="mono inline-flex items-center gap-1.5 text-[9px] uppercase tracking-[.22em] text-[#d0ae68]">
            <Sparkles size={11} /> Private Invitation Access · Gulshan Studio
          </p>
          <h1 className="serif mt-2 text-[42px] leading-none tracking-[-.03em] text-[#f3eddf] sm:text-[58px]">
            Exclusive Collection
          </h1>
          <p className="mt-3 max-w-2xl text-[13px] leading-relaxed text-[#c5c3b6]">
            Our private jewelry salon—crafted in 18k champagne-gold vermeil and natural pearls. All pieces are offered
            exclusively by private inquiry with price on request.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleLock()}
          className="inline-flex items-center gap-1.5 border border-[#315348] bg-[#041d17] px-4 py-2 text-[10px] font-semibold uppercase tracking-[.15em] text-[#e3c88f] transition hover:border-[#d3b46e]"
        >
          <Lock size={12} /> Lock Collection
        </button>
      </div>

      {catalogError && (
        <div className="mt-6 border border-[#a8514a] bg-[#361614] px-4 py-3 text-xs text-[#f8c4be]">
          {catalogError}
        </div>
      )}

      {loadingCatalog ? (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="aspect-[3/4] animate-pulse bg-[#0c392f]" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="mt-10 border border-[#24483d] bg-[#082f26] p-12 text-center">
          <p className="serif text-3xl text-[#f3eddf]">Private archive preparing</p>
          <p className="mt-2 text-xs text-[#b8b8ac]">
            Contact our Gulshan studio for private commissions and viewing appointments.
          </p>
        </div>
      ) : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((item) => (
            <ExclusiveCard
              key={item.slug}
              product={item}
              whatsappNumber={whatsappNumber}
              onOpen={(slug) => navigate(`/exclusive/${slug}`)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ExclusiveCard({
  product,
  whatsappNumber,
  onOpen,
}: {
  product: ExclusiveProduct;
  whatsappNumber: string;
  onOpen: (slug: string) => void;
}) {
  const detailHref = `/exclusive/${product.slug}`;
  const inquireUrl = formatWhatsAppUrl(
    whatsappNumber,
    `Assalamu Alaikum MANZOOR, I would like to inquire about "${product.name}" (SKU: ${product.sku}) from the Exclusive Collection.`,
  );

  return (
    <article className="group flex flex-col border border-[#24483d] bg-[#082f26] transition duration-500 hover:border-[#c7a361]/70">
      <a
        href={detailHref}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          onOpen(product.slug);
        }}
        className="relative block aspect-[3/4] overflow-hidden bg-[#0c392f]"
      >
        <img
          src={resolveMediaUrl(product.image)}
          alt={product.image_alt || product.name}
          width={640}
          height={853}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
        />
        <span className="absolute left-3 top-3 bg-[#031c17]/85 px-2.5 py-1 mono text-[9px] uppercase tracking-[.18em] text-[#e3c88f]">
          Exclusive
        </span>
      </a>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <p className="mono text-[9px] uppercase tracking-[.2em] text-[#d0ae68]">Private Jewelry</p>
          <a
            href={detailHref}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              onOpen(product.slug);
            }}
            className="mt-1.5 block"
          >
            <h3 className="serif text-[23px] leading-snug text-[#f3eddf] transition group-hover:text-[#e3c88f]">
              {product.name}
            </h3>
          </a>
          {product.subtitle && (
            <p className="mt-1 line-clamp-1 text-[11px] text-[#b8b8ac]">{product.subtitle}</p>
          )}
        </div>

        {/* Strictly "Price on request" + "Inquire" — NO numeric price, NO Add to Cart */}
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#24483d] pt-3.5">
          <span className="serif text-[16px] italic text-[#e3c88f]">Price on request</span>

          {inquireUrl ? (
            <a
              href={inquireUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 border border-[#d3b46e]/60 bg-[#05241d] px-3.5 py-1.5 text-[9.5px] font-semibold uppercase tracking-[.15em] text-[#e3c88f] transition hover:border-[#d3b46e] hover:bg-[#d3b46e] hover:text-[#031c17]"
            >
              Inquire <ArrowUpRight size={12} />
            </a>
          ) : (
            <button
              type="button"
              onClick={() => onOpen(product.slug)}
              className="inline-flex items-center gap-1.5 border border-[#d3b46e]/60 bg-[#05241d] px-3.5 py-1.5 text-[9.5px] font-semibold uppercase tracking-[.15em] text-[#e3c88f] transition hover:border-[#d3b46e] hover:bg-[#d3b46e] hover:text-[#031c17]"
            >
              Inquire
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
