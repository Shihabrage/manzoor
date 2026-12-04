import { ArrowLeft, ArrowUpRight, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import type { MouseEvent } from 'react';
import { usePageMeta } from '@/lib/seo';
import { formatWhatsAppUrl } from '@/lib/store-api';
import { useStore } from '@/lib/store-context';

export type BrandPageSlug = 'craft' | 'care' | 'shipping-returns' | 'privacy';

const PAGE_COPY: Record<
  BrandPageSlug,
  {
    eyebrow: string;
    title: string;
    intro: string;
    metaTitle: string;
    metaDescription: string;
    sections: Array<{ heading: string; body: string }>;
  }
> = {
  craft: {
    eyebrow: 'Craftsmanship · Gulshan, Dhaka',
    title: 'Crafted in Small Batches for Enduring Grace.',
    intro:
      'Rooted in Gulshan, Dhaka and inspired by centuries of Bengal artistry, MANZOOR pairs European full-grain leathercraft with Narayanganj pit-loom Jamdani silk and hand-forged metalwork.',
    metaTitle: 'Our Craft & Gulshan Studio | MANZOOR',
    metaDescription:
      'Discover MANZOOR craftsmanship: LWG Gold-rated Italian calfskin, Narayanganj pit-loom Jamdani silk, 18k gold vermeil, and private viewings in Gulshan, Dhaka.',
    sections: [
      {
        heading: 'Heirloom Material Selection',
        body: 'Every structured handbag is cut from LWG Gold-rated full-grain Italian and Tuscan calfskin chosen for natural grain depth and lasting character. Our jewelry pieces are crafted in 2.5-micron 18k antique-gold vermeil over recycled 925 sterling silver with hand-selected natural baroque pearls.',
      },
      {
        heading: 'Bengal Weaving & Modest Hijab Heritage',
        body: 'Our Jamdani silk and cashmere hijabs and scarves are woven on traditional pit looms in Narayanganj and tailored for breathable, effortless modest drape for Bangladeshi women—from everyday poise to festive dawats.',
      },
      {
        heading: 'Private Viewings in Gulshan',
        body: 'We welcome private studio appointments in Gulshan, Dhaka as well as live WhatsApp video viewings for clients across Bangladesh and abroad. Message our client care team to inspect leather grain, proportion, and hijab drape before ordering.',
      },
    ],
  },
  care: {
    eyebrow: 'Complimentary Lifetime Service',
    title: 'Lifetime Care & Preservation.',
    intro:
      'A MANZOOR creation is made to be carried for decades and passed down. Every piece arrives in archival presentation packaging with complimentary lifetime care from our Gulshan studio.',
    metaTitle: 'Lifetime Care & Archival Preservation | MANZOOR',
    metaDescription:
      'Complimentary lifetime leather conditioning, brass & vermeil polishing, and archival silk & cashmere hijab care from MANZOOR in Gulshan, Dhaka.',
    sections: [
      {
        heading: 'Full-Grain Calfskin & Small Leather Goods',
        body: 'Store your handbag upright inside its breathable cotton dust bag away from direct humidity and heat. Bring or courier your piece to our Gulshan studio anytime for complimentary conditioning, edge-paint touch-ups, and brushed-brass clasp servicing.',
      },
      {
        heading: '18K Antique-Gold Vermeil & Natural Pearls',
        body: 'Apply fragrance and cosmetics before wearing pearl and vermeil pieces. Wipe gently with a soft dry cloth after evening wear and store individually in your suede-lined keepsake pouch. Complimentary ultrasonic cleaning and finish care are available through our studio.',
      },
      {
        heading: 'Silk & Cashmere Hijabs and Scarves',
        body: 'Use magnetic hijab pins to protect delicate mulberry silk and Jamdani weaves. Air gently after wear and store folded with acid-free tissue inside your archival box; professional dry cleaning recommended.',
      },
    ],
  },
  'shipping-returns': {
    eyebrow: 'Client Care · White-Glove Service',
    title: 'Delivery, Inspection & Exchange.',
    intro:
      'Every order is hand-inspected, dressed in MANZOOR archival presentation packaging, and dispatched with dedicated tracking across Bangladesh and worldwide.',
    metaTitle: 'White-Glove Delivery, Inspection & Exchange Policy | MANZOOR',
    metaDescription:
      'Complimentary white-glove delivery across Bangladesh, worldwide DHL/FedEx shipping, Dhaka open-box inspection, and 7-day unused exchange policy.',
    sections: [
      {
        heading: 'Complimentary White-Glove Delivery in Bangladesh',
        body: 'Inside Dhaka: complimentary delivery within 24–48 hours (same-day courier available upon request). Outside Dhaka: complimentary insured courier delivery nationwide within 3–5 business days.',
      },
      {
        heading: 'Worldwide Shipping for International Clients',
        body: 'We ship internationally to the UK, US, UAE, Canada, Australia, and Europe via insured DHL/FedEx Express (typically 5–7 business days after payment confirmation). Our client care team coordinates customs paperwork and tracking updates directly via WhatsApp and email.',
      },
      {
        heading: 'Open-Box Inspection & 7-Day Exchange',
        body: 'Dhaka clients may inspect their piece in the presence of our courier upon delivery. Unused items in original condition with all archival packaging, tags, and dust bags intact may be exchanged within 7 days of receipt by contacting hello@manzoorbd.com or our WhatsApp support.',
      },
    ],
  },
  privacy: {
    eyebrow: 'Client Discretion',
    title: 'Privacy & Data Protection.',
    intro:
      'At MANZOOR, client confidentiality is as essential as craft. We collect only the information required to fulfill your order, arrange private viewings, and provide lifetime care.',
    metaTitle: 'Client Privacy & Discretion | MANZOOR',
    metaDescription:
      'How MANZOOR protects client contact details, private messages, and order records with strict discretion.',
    sections: [
      {
        heading: 'What We Collect',
        body: 'When you place an order or contact our Dhaka studio, we collect only your name, delivery address, phone/WhatsApp number, and email address so our team can verify payment, coordinate delivery, and maintain your lifetime care record.',
      },
      {
        heading: 'Private Chat & Payment Security',
        body: 'Live chat sessions are isolated to your private browser session. International bank details are shared privately upon request and never exposed publicly. We never sell, rent, or share client details with third-party marketers.',
      },
      {
        heading: 'Data Requests',
        body: 'To update or delete your contact or order inquiry records, email hello@manzoorbd.com from your registered address and our team will assist promptly.',
      },
    ],
  },
};

export function MaisonPage({ slug }: { slug: BrandPageSlug }) {
  const { navigate, brand } = useStore();
  const page = PAGE_COPY[slug];
  const whatsappUrl = formatWhatsAppUrl(
    brand.whatsapp_number || '+8801534643289',
    'Assalamu Alaikum MANZOOR, I would like to book a private viewing in Gulshan or inquire about your collection.',
  );

  usePageMeta({
    title: page.metaTitle,
    description: page.metaDescription,
    canonicalPath: `/${slug}`,
  });

  function go(event: MouseEvent<HTMLAnchorElement>, to: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(to);
  }

  return (
    <div className="mx-auto max-w-[1060px] px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
      <a
        href="/"
        onClick={(e) => go(e, '/')}
        className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[.18em] text-[#d0ae68] hover:text-white"
      >
        <ArrowLeft size={13} /> Return Home
      </a>

      <header className="mt-6 border-b border-[#24483d] pb-8">
        <p className="mono text-[10px] uppercase tracking-[.22em] text-[#d0ae68]">{page.eyebrow}</p>
        <h1 className="serif mt-3 text-[40px] leading-[1.02] tracking-[-.03em] sm:text-[58px]">{page.title}</h1>
        <p className="mt-4 max-w-2xl text-[14px] leading-[1.9] text-[#c8c8bc]">{page.intro}</p>
      </header>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {page.sections.map((section, index) => (
          <article key={section.heading} className="border border-[#24483d] bg-[#082f26] p-6">
            <p className="mono text-[9px] uppercase tracking-[.2em] text-[#d0ae68]">0{index + 1}</p>
            <h2 className="serif mt-2 text-[26px] leading-snug text-[#f3eddf]">{section.heading}</h2>
            <p className="mt-3 text-[13px] leading-[1.85] text-[#c5c3b6]">{section.body}</p>
          </article>
        ))}
      </div>

      {/* Private Viewing Callout */}
      <section className="mt-12 border border-[#d3b46e]/40 bg-[#041f19] p-7 sm:p-9">
        <div className="grid gap-6 md:grid-cols-[1.2fr_.8fr] md:items-center">
          <div>
            <p className="mono text-[9px] uppercase tracking-[.2em] text-[#d0ae68]">Personal Assistance</p>
            <h2 className="serif mt-2 text-3xl text-[#f3eddf]">Book a Private Viewing or Video Consultation</h2>
            <p className="mt-2 text-xs leading-relaxed text-[#c5c3b6]">
              Visit our {brand.studio_address || 'Gulshan, Dhaka 1212'} studio by appointment or request a live WhatsApp video showing of any handbag, jewelry piece, or Jamdani silk textile.
            </p>
            <div className="mt-4 flex flex-wrap gap-4 text-[11px] text-[#d0cbbb]">
              <span className="inline-flex items-center gap-1.5">
                <Truck size={14} className="text-[#d0ae68]" /> Complimentary BD Delivery
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles size={14} className="text-[#d0ae68]" /> Lifetime Care
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-[#d0ae68]" /> Authentic Craft Guarantee
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 border border-[#d3b46e] bg-[#d3b46e] px-5 py-3 text-[10px] font-semibold uppercase tracking-[.16em] text-[#031c17] transition hover:bg-[#e2c47f]"
              >
                WhatsApp Support <ArrowUpRight size={14} />
              </a>
            )}
            <a
              href={`mailto:${brand.contact_email || 'hello@manzoorbd.com'}`}
              className="inline-flex items-center justify-center gap-2 border border-[#315348] bg-[#082f26] px-5 py-3 text-[10px] font-semibold uppercase tracking-[.16em] text-[#f1e7d2] transition hover:border-[#d3b46e]"
            >
              Email {brand.contact_email || 'hello@manzoorbd.com'}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
