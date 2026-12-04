import { ArrowDown, ArrowRight, ArrowUpRight, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { useState, type FormEvent, type MouseEvent } from 'react';
import { ProductCard } from '@/components/ProductCard';
import { usePageMeta } from '@/lib/seo';
import { resolveMediaUrl, submitContactInquiry, type ContactInquiry } from '@/lib/store-api';
import { useStore } from '@/lib/store-context';

export function HomePage() {
  const { navigate, brand, categories, products, loading } = useStore();
  usePageMeta({
    title: 'MANZOOR — Handbags, Hijab & Everyday Jewelry · Gulshan, Dhaka',
    description:
      brand.hero_description ||
      'MANZOOR — Luxury house rooted in Gulshan, Dhaka crafting heirloom calfskin handbags, modest hijabs, and everyday bracelets, leg payels & hand rings.',
    canonicalPath: '/',
  });
  const [inquiry, setInquiry] = useState<ContactInquiry>({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
    website: '',
  });
  const [inquiryBusy, setInquiryBusy] = useState(false);
  const [inquiryError, setInquiryError] = useState('');
  const [inquirySent, setInquirySent] = useState(false);

  const featuredProducts = (products.filter((p) => p.is_featured).length
    ? products.filter((p) => p.is_featured)
    : products
  ).slice(0, 8);

  const flagshipProduct = featuredProducts[0] ?? products[0];

  function go(event: MouseEvent<HTMLAnchorElement>, to: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(to);
  }

  async function sendInquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setInquiryBusy(true);
    setInquiryError('');
    try {
      await submitContactInquiry(inquiry);
      setInquirySent(true);
      setInquiry({ name: '', email: '', phone: '', subject: '', message: '', website: '' });
    } catch (error) {
      setInquiryError(error instanceof Error ? error.message : 'Your message could not be sent. Please try again.');
    } finally {
      setInquiryBusy(false);
    }
  }

  return (
    <>
      {/* Hero Section */}
      <section
        id="home"
        className="mx-auto grid max-w-[1440px] items-center gap-10 px-5 py-10 sm:px-8 sm:py-14 lg:grid-cols-[1fr_.92fr] lg:gap-16 lg:px-12 lg:py-16"
        aria-labelledby="hero-heading"
      >
        <div className="relative z-10 lg:py-6">
          <p className="mono mb-4 text-[9px] uppercase tracking-[.22em] text-[#d0ae68] sm:text-[10px]">
            {brand.hero_eyebrow}
          </p>
          <h1 id="hero-heading" className="serif max-w-[660px] text-[clamp(48px,7.5vw,96px)] leading-[.92] tracking-[-.04em]">
            {brand.hero_title} <em className="text-[#e2c47f]">{brand.hero_accent}</em>
          </h1>
          <p className="mt-6 max-w-[470px] text-[13px] leading-[1.9] text-[#c8c8bc] sm:text-[14px]">
            {brand.hero_description}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href="/product/all"
              onClick={(e) => go(e, '/product/all')}
              className="inline-flex items-center gap-3 border border-[#d3b46e] bg-[#d3b46e] px-6 py-3.5 text-[10px] font-semibold uppercase tracking-[.16em] text-[#031c17] transition hover:bg-[#e2c47f]"
            >
              Shop Collection <ArrowRight size={14} strokeWidth={1.6} />
            </a>
            <a
              href="#collection"
              className="inline-flex items-center gap-2 border-b border-[#c7a361] pb-2 text-[10px] font-semibold uppercase tracking-[.16em] text-[#f1e7d2] transition hover:gap-4"
            >
              Browse Categories <ArrowDown size={14} strokeWidth={1.5} />
            </a>
          </div>

          <div className="mt-10 grid gap-3 border-t border-[#315348] pt-5 text-[10px] text-[#c5c3b6] sm:grid-cols-3">
            <div className="flex items-center gap-2">
              <Truck size={15} className="shrink-0 text-[#d0ae68]" />
              <span>Complimentary BD Delivery &amp; Worldwide Shipping</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck size={15} className="shrink-0 text-[#d0ae68]" />
              <span>Complimentary Lifetime Care</span>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles size={15} className="shrink-0 text-[#d0ae68]" />
              <span>{brand.bangla_tagline || 'যত্নে গড়া আভিজাত্য'}</span>
            </div>
          </div>
        </div>

        <a
          href={flagshipProduct ? `/product/${flagshipProduct.category_slug}/${flagshipProduct.slug}` : '/product/handbags'}
          onClick={(e) =>
            go(e, flagshipProduct ? `/product/${flagshipProduct.category_slug}/${flagshipProduct.slug}` : '/product/handbags')
          }
          className="group relative mx-auto block w-full max-w-[540px] lg:ml-auto"
        >
          <div className="absolute -right-3 -top-3 h-[78%] w-[75%] bg-[#17483a] sm:-right-5 sm:-top-5" />
          <div className="relative aspect-[3/4] overflow-hidden bg-[#0b352b]">
            <img
              src={resolveMediaUrl(brand.hero_image)}
              alt={brand.hero_image_alt}
              width={720}
              height={960}
              fetchPriority="high"
              className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-[#031c17]/90 via-[#031c17]/35 to-transparent px-5 pb-5 pt-20 text-white sm:px-7 sm:pb-7">
              <div>
                <p className="mono text-[8px] uppercase tracking-[.19em] text-[#e8d8ba]">Signature Piece</p>
                <p className="serif mt-1 text-[24px] italic sm:text-[30px]">
                  {flagshipProduct ? flagshipProduct.name : 'A lasting impression.'}
                </p>
              </div>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/60 transition group-hover:border-[#d3b46e] group-hover:bg-[#d3b46e] group-hover:text-[#031c17]">
                <ArrowUpRight size={16} />
              </span>
            </div>
          </div>
          <span className="absolute -bottom-4 -left-2 bg-[#0a3329] px-3 py-2 text-[8px] uppercase tracking-[.17em] text-[#e1d7c3] sm:-left-5 sm:px-4 sm:text-[9px]">
            MANZOOR · Gulshan, Dhaka
          </span>
        </a>
      </section>

      {/* Categories Section — Every Card Clickable to /product/{category} */}
      <section id="collection" className="scroll-mt-24 border-y border-[#315348] bg-[#0a3329]">
        <div className="mx-auto max-w-[1440px] px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
          <div className="mb-9 flex flex-col gap-4 sm:mb-12 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mono mb-3 text-[9px] uppercase tracking-[.2em] text-[#d0ae68]">{brand.collection_eyebrow}</p>
              <h2 className="serif text-[40px] leading-none tracking-[-.03em] sm:text-[56px]">{brand.collection_heading}</h2>
            </div>
            <div className="flex flex-col items-start gap-3 sm:items-end">
              <p className="max-w-[320px] text-[12px] leading-[1.8] text-[#c8c8bc] sm:text-right">
                {brand.collection_description}
              </p>
              <a
                href="/product/all"
                onClick={(e) => go(e, '/product/all')}
                className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.16em] text-[#e3c88f] hover:text-white"
              >
                View All Creations <ArrowRight size={13} />
              </a>
            </div>
          </div>

          <div
            className={`grid gap-6 sm:grid-cols-2 ${
              categories.length <= 2
                ? 'mx-auto max-w-[960px] lg:grid-cols-2'
                : categories.length === 3
                  ? 'lg:grid-cols-3'
                  : 'lg:grid-cols-4'
            }`}
          >
            {categories.map((cat) => (
              <a
                key={cat.slug}
                href={`/product/${cat.slug}`}
                onClick={(e) => go(e, `/product/${cat.slug}`)}
                className="group block"
              >
                <div className="relative aspect-[3/4] overflow-hidden bg-[#123b31]">
                  <img
                    src={resolveMediaUrl(cat.image)}
                    alt={cat.image_alt || cat.name}
                    width={540}
                    height={720}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
                  />
                  <span className="absolute left-4 top-4 mono bg-[#031c17]/75 px-2 py-0.5 text-[9px] tracking-[.12em] text-[#f1e7d2]">
                    {cat.number}
                  </span>
                  <span className="absolute bottom-3 right-3 bg-[#031c17]/80 px-2.5 py-1 text-[9px] uppercase tracking-[.14em] text-[#e3c88f]">
                    {cat.product_count} {cat.product_count === 1 ? 'piece' : 'pieces'}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-3 border-b border-[#315348] py-4">
                  <div>
                    <h3 className="serif text-[25px] leading-tight transition group-hover:text-[#e3c88f]">{cat.name}</h3>
                    <p className="mt-1.5 text-[10px] uppercase tracking-[.11em] text-[#b8b8ac]">{cat.note}</p>
                  </div>
                  <ArrowUpRight
                    size={17}
                    strokeWidth={1.5}
                    className="mt-1 shrink-0 text-[#d0ae68] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products on Homepage */}
      <section id="featured" className="mx-auto max-w-[1440px] px-5 py-14 sm:px-8 sm:py-20 lg:px-12" aria-labelledby="featured-heading">
        <div className="mb-9 flex flex-col gap-4 sm:mb-12 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mono mb-3 text-[9px] uppercase tracking-[.2em] text-[#d0ae68]">Curated in Gulshan, Dhaka</p>
            <h2 id="featured-heading" className="serif text-[40px] leading-none tracking-[-.03em] sm:text-[54px]">
              Featured pieces
            </h2>
          </div>
          <a
            href="/product/all"
            onClick={(e) => go(e, '/product/all')}
            className="inline-flex w-fit items-center gap-2 border-b border-[#c7a361] pb-1.5 text-[10px] font-semibold uppercase tracking-[.16em] text-[#f1e7d2] transition hover:gap-4"
          >
            Explore All Products <ArrowRight size={14} />
          </a>
        </div>

        {loading && featuredProducts.length === 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="aspect-[3/4] animate-pulse bg-[#0c392f]" />
            ))}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Optimized Signature Banner */}
      <section aria-label="MANZOOR brand signature" className="border-y border-[#315348] bg-[#041e18]">
        <img
          src={resolveMediaUrl('/images/manzoor-emerald-cover.webp')}
          alt="MANZOOR — Crafted for extraordinary women"
          width={1920}
          height={720}
          loading="lazy"
          decoding="async"
          className="block aspect-[2.05] w-full object-cover sm:aspect-[2.4] lg:aspect-[2.67]"
        />
      </section>

      {/* Brand Story Section */}
      <section id="story" className="scroll-mt-24 bg-[#031c17] text-[#f4f0e7]">
        <div className="mx-auto grid max-w-[1440px] gap-9 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[.85fr_1.15fr] lg:items-center lg:gap-20 lg:px-12">
          <div className="relative aspect-[4/5] overflow-hidden bg-[#0d392f]">
            <img
              src={resolveMediaUrl(brand.story_image || '/images/products/scarf-jamdani-silk.webp')}
              alt={brand.story_image_alt || 'MANZOOR heritage craftsmanship'}
              width={720}
              height={900}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
            <span className="absolute bottom-4 left-4 bg-[#031c17]/85 px-3 py-2 mono text-[8px] uppercase tracking-[.16em] text-[#e6d6b8]">
              A study in material & detail
            </span>
          </div>
          <div className="py-2 lg:py-8">
            <p className="mono mb-4 text-[9px] uppercase tracking-[.2em] text-[#d3b46e]">{brand.story_eyebrow}</p>
            <h2 className="serif max-w-[600px] text-[42px] leading-[1] tracking-[-.035em] sm:text-[64px]">
              {brand.story_heading}
            </h2>
            <p className="mt-6 max-w-[500px] text-[13px] leading-[2] text-[#c8c8bc]">
              {brand.story_body}
            </p>
            <div className="mt-7 grid max-w-[560px] gap-4 border-y border-[#1e4035] py-5 text-[11px] sm:grid-cols-3">
              <div>
                <p className="mono text-[9px] uppercase tracking-[.16em] text-[#d3b46e]">Heirloom Materials</p>
                <p className="mt-1.5 leading-relaxed text-[#b8b8ac]">
                  Full-grain Italian calfskin, brushed solid brass, Grade-A cashmere &amp; Narayanganj Jamdani silk.
                </p>
              </div>
              <div>
                <p className="mono text-[9px] uppercase tracking-[.16em] text-[#d3b46e]">Enduring Value</p>
                <p className="mt-1.5 leading-relaxed text-[#b8b8ac]">
                  Small-batch Gulshan studio pricing reflecting permanent craft and enduring value.
                </p>
              </div>
              <div>
                <p className="mono text-[9px] uppercase tracking-[.16em] text-[#d3b46e]">Lifetime Care</p>
                <p className="mt-1.5 leading-relaxed text-[#b8b8ac]">
                  Complimentary leather conditioning, finish polishing &amp; archival keepsake presentation.
                </p>
              </div>
            </div>
            <div className="mt-8 flex flex-wrap gap-6">
              <a
                href="/craft"
                onClick={(e) => go(e, '/craft')}
                className="inline-flex items-center gap-3 border-b border-[#d3b46e] pb-2 text-[10px] uppercase tracking-[.16em] text-[#f1e7d2] transition hover:gap-5"
              >
                Explore Our Craft <ArrowRight size={14} strokeWidth={1.5} />
              </a>
              <a
                href="/care"
                onClick={(e) => go(e, '/care')}
                className="inline-flex items-center gap-3 border-b border-[#426052] pb-2 text-[10px] uppercase tracking-[.16em] text-[#c8c8bc] transition hover:border-[#d3b46e] hover:text-[#f1e7d2]"
              >
                Lifetime Care Guide
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="scroll-mt-24 border-t border-[#315348] bg-[#0a3329]">
        <div className="mx-auto grid max-w-[1440px] gap-9 px-5 py-14 sm:px-8 sm:py-16 lg:grid-cols-[.8fr_1.2fr] lg:gap-16 lg:px-12">
          <div className="lg:py-4">
            <p className="mono mb-3 text-[9px] uppercase tracking-[.2em] text-[#d0ae68]">Client Care · Gulshan, Dhaka</p>
            <h2 className="serif max-w-[580px] text-[36px] leading-[1.05] tracking-[-.03em] sm:text-[49px]">
              {brand.contact_heading}
            </h2>
            <p className="mt-4 max-w-md text-[13px] leading-[1.9] text-[#c8c8bc]">{brand.contact_description}</p>
            <div className="mt-6 space-y-2.5 text-[12px] text-[#efe3c9]">
              <p>
                <span className="text-[#9ea79d]">WhatsApp / Phone: </span>
                <a
                  href={`tel:${brand.whatsapp_number || '+8801534643289'}`}
                  className="border-b border-[#c7a361] pb-0.5"
                >
                  {brand.whatsapp_number || '+8801534643289'}
                </a>
              </p>
              {brand.contact_email && (
                <p>
                  <span className="text-[#9ea79d]">Email: </span>
                  <a href={`mailto:${brand.contact_email}`} className="border-b border-[#c7a361] pb-0.5">
                    {brand.contact_email}
                  </a>
                </p>
              )}
              <p className="text-[#c5c3b6]">{brand.studio_address || 'Gulshan, Dhaka 1212, Bangladesh'}</p>
              {brand.facebook_url && (
                <p className="pt-1">
                  <span className="text-[#9ea79d]">Facebook: </span>
                  <a
                    href={brand.facebook_url}
                    target="_blank"
                    rel="noreferrer"
                    className="border-b border-[#c7a361] pb-0.5 hover:text-[#e3c88f]"
                  >
                    facebook.com/manzoorbdltd
                  </a>
                </p>
              )}
            </div>
          </div>

          <form
            onSubmit={sendInquiry}
            className="grid gap-4 border border-[#426052] bg-[#062a22] p-5 sm:grid-cols-2 sm:p-7"
            aria-label="Contact MANZOOR"
          >
            <label className="text-[9px] uppercase tracking-[.12em] text-[#d0cbbb]">
              Your name
              <input
                required
                maxLength={100}
                autoComplete="name"
                value={inquiry.name}
                onChange={(event) => {
                  setInquiry({ ...inquiry, name: event.target.value });
                  setInquirySent(false);
                }}
                className="mt-2 w-full border-b border-[#426052] bg-transparent px-0 py-2 text-[12px] normal-case tracking-normal text-[#f3eddf] outline-none focus:border-[#d3b46e]"
              />
            </label>
            <label className="text-[9px] uppercase tracking-[.12em] text-[#d0cbbb]">
              Email address
              <input
                required
                type="email"
                maxLength={254}
                autoComplete="email"
                value={inquiry.email}
                onChange={(event) => {
                  setInquiry({ ...inquiry, email: event.target.value });
                  setInquirySent(false);
                }}
                className="mt-2 w-full border-b border-[#426052] bg-transparent px-0 py-2 text-[12px] normal-case tracking-normal text-[#f3eddf] outline-none focus:border-[#d3b46e]"
              />
            </label>
            <label className="text-[9px] uppercase tracking-[.12em] text-[#d0cbbb]">
              Phone <span className="normal-case tracking-normal text-[#b8b8ac]">(optional)</span>
              <input
                type="tel"
                maxLength={32}
                autoComplete="tel"
                value={inquiry.phone}
                onChange={(event) => {
                  setInquiry({ ...inquiry, phone: event.target.value });
                  setInquirySent(false);
                }}
                className="mt-2 w-full border-b border-[#426052] bg-transparent px-0 py-2 text-[12px] normal-case tracking-normal text-[#f3eddf] outline-none focus:border-[#d3b46e]"
              />
            </label>
            <label className="text-[9px] uppercase tracking-[.12em] text-[#d0cbbb]">
              How may we help?
              <select
                value={inquiry.subject}
                onChange={(event) => {
                  setInquiry({ ...inquiry, subject: event.target.value });
                  setInquirySent(false);
                }}
                className="mt-2 w-full border-b border-[#426052] bg-transparent px-0 py-2 text-[12px] normal-case tracking-normal text-[#f3eddf] outline-none focus:border-[#d3b46e]"
              >
                <option value="">Select a topic</option>
                <option value="Collection enquiry">Collection enquiry</option>
                <option value="Order assistance">Order assistance</option>
                <option value="Press">Press</option>
                <option value="Partnership">Partnership</option>
                <option value="Other">Other</option>
              </select>
            </label>
            <label className="text-[9px] uppercase tracking-[.12em] text-[#d0cbbb] sm:col-span-2">
              Your message
              <textarea
                required
                minLength={5}
                maxLength={3000}
                rows={4}
                value={inquiry.message}
                onChange={(event) => {
                  setInquiry({ ...inquiry, message: event.target.value });
                  setInquirySent(false);
                }}
                className="mt-2 w-full resize-y border-b border-[#426052] bg-transparent px-0 py-2 text-[12px] normal-case leading-relaxed tracking-normal text-[#f3eddf] outline-none focus:border-[#d3b46e]"
              />
            </label>
            <div className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
              <label>
                Leave this field empty
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={inquiry.website}
                  onChange={(event) => setInquiry({ ...inquiry, website: event.target.value })}
                />
              </label>
            </div>
            {(inquiryError || inquirySent) && (
              <p
                className={`text-[11px] leading-relaxed sm:col-span-2 ${inquiryError ? 'text-[#f0a69b]' : 'text-[#b9d9ba]'}`}
                role={inquiryError ? 'alert' : 'status'}
              >
                {inquiryError || 'Thank you for reaching out. Our team will be in touch.'}
              </p>
            )}
            <button
              type="submit"
              disabled={inquiryBusy}
              className="inline-flex w-fit items-center gap-3 border border-[#d3b46e] bg-[#d3b46e] px-5 py-3 text-[9px] font-semibold uppercase tracking-[.16em] text-[#031c17] transition hover:bg-[#e2c47f] disabled:cursor-wait disabled:opacity-60 sm:col-span-2"
            >
              {inquiryBusy ? 'Sending…' : 'Send your note'} <ArrowUpRight size={14} strokeWidth={1.5} />
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
