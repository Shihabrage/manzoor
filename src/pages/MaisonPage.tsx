import { ArrowLeft, ArrowUpRight, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import type { MouseEvent } from 'react';
import { usePageMeta } from '@/lib/seo';
import { formatWhatsAppUrl } from '@/lib/store-api';
import { useStore } from '@/lib/store-context';

export type MaisonSlug = 'atelier' | 'care' | 'shipping-returns' | 'privacy';

const PAGE_COPY: Record<
  MaisonSlug,
  {
    eyebrow: string;
    title: string;
    intro: string;
    metaTitle: string;
    metaDescription: string;
    sections: Array<{ heading: string; body: string }>;
  }
> = {
  atelier: {
    eyebrow: 'Savoir-Faire · Dhaka Atelier',
    title: 'Crafted in Small Batches for Enduring Grace.',
    intro:
      'Rooted in Banani, Dhaka and inspired by centuries of Bengal artistry, MANZOOR pairs European full-grain leathercraft with Narayanganj pit-loom Jamdani silk and hand-forged metalwork.',
    metaTitle: 'The Dhaka Atelier & Savoir-Faire | MANZOOR',
    metaDescription:
      'Discover MANZOOR savoir-faire: LWG Gold-rated Italian calfskin, Narayanganj pit-loom Jamdani silk, 18k gold vermeil, and private viewings in Banani, Dhaka.',
    sections: [
      {
        heading: 'Heirloom Material Selection',
        body: 'Every structured handbag is cut from LWG Gold-rated full-grain Italian and Tuscan calfskin chosen for natural grain depth and patina longevity. Our jewelry pieces are crafted in 2.5-micron 18k antique-gold vermeil over recycled 925 sterling silver with hand-selected natural baroque pearls.',
      },
      {
        heading: 'Bengal Weaving Heritage',
        body: 'Our Jamdani silk scarves are woven over multiple weeks on traditional pit looms in Narayanganj by third-generation master weavers, honoring Bangladesh’s UNESCO-recognized textile heritage in restrained, contemporary palettes.',
      },
      {
        heading: 'Private Atelier Viewings in Banani',
        body: 'We welcome private studio appointments in Banani, Dhaka as well as live WhatsApp video viewings for clients across Bangladesh and abroad. Message our concierge to inspect leather grain, proportion, and drape before ordering.',
      },
    ],
  },
  care: {
    eyebrow: 'Complimentary Lifetime Service',
    title: 'Lifetime Atelier Care & Preservation.',
    intro:
      'A MANZOOR creation is made to be carried for decades and passed down. Every piece is accompanied by archival presentation packaging and complimentary lifetime care from our Dhaka atelier.',
    metaTitle: 'Lifetime Atelier Care & Archival Preservation | MANZOOR',
    metaDescription:
      'Complimentary lifetime leather conditioning, brass & vermeil polishing, and archival Jamdani silk preservation from MANZOOR Dhaka Atelier.',
    sections: [
      {
        heading: 'Full-Grain Calfskin & Small Leather Goods',
        body: 'Store your handbag upright inside its breathable cotton dust bag away from direct humidity and heat. Bring or courier your piece to our Banani atelier anytime for complimentary conditioning, edge-paint touch-ups, and brushed-brass clasp servicing.',
      },
      {
        heading: '18K Antique-Gold Vermeil & Natural Pearls',
        body: 'Apply fragrance and cosmetics before wearing pearl and vermeil pieces. Wipe gently with a soft dry cloth after evening wear and store individually in your suede-lined keepsake pouch. Complimentary ultrasonic cleaning and finish care are available through our atelier.',
      },
      {
        heading: 'Handwoven Jamdani Silk & Grade-A Cashmere',
        body: 'Air textiles gently after wear and store folded with acid-free tissue inside your archival box. Professional dry cleaning only; avoid direct steam on zari metallic threads.',
      },
    ],
  },
  'shipping-returns': {
    eyebrow: 'Client Care · White-Glove Service',
    title: 'Delivery, Inspection & Exchange.',
    intro:
      'Every order is hand-inspected, dressed in MANZOOR archival presentation packaging, and dispatched with full concierge tracking across Bangladesh and worldwide.',
    metaTitle: 'White-Glove Delivery, Inspection & Exchange Policy | MANZOOR',
    metaDescription:
      'Complimentary white-glove delivery across Bangladesh, worldwide DHL/FedEx shipping, Dhaka open-box inspection, and 7-day unused exchange policy.',
    sections: [
      {
        heading: 'Complimentary White-Glove Delivery in Bangladesh',
        body: 'Inside Dhaka: complimentary delivery within 24–48 hours (same-day courier available upon concierge request). Outside Dhaka: complimentary insured courier delivery nationwide within 3–5 business days.',
      },
      {
        heading: 'Worldwide Shipping for International Clients',
        body: 'We ship internationally to the UK, US, UAE, Canada, Australia, and Europe via insured DHL/FedEx Express (typically 5–7 business days after payment confirmation). Our concierge coordinates customs paperwork and tracking updates directly via WhatsApp and email.',
      },
      {
        heading: 'Open-Box Inspection & 7-Day Exchange',
        body: 'Dhaka clients may inspect their piece in the presence of our courier upon delivery. Unused items in original condition with all archival packaging, tags, and dust bags intact may be exchanged within 7 days of receipt by contacting hello@manzoorbd.com or our WhatsApp concierge.',
      },
    ],
  },
  privacy: {
    eyebrow: 'Client Discretion',
    title: 'Privacy & Data Protection.',
    intro:
      'At MANZOOR, client confidentiality is as essential as craft. We collect only the information required to fulfill your order, arrange private viewings, and provide lifetime atelier care.',
    metaTitle: 'Client Privacy & Discretion | MANZOOR',
    metaDescription:
      'How MANZOOR protects client contact details, private concierge messages, and order records with strict discretion.',
    sections: [
      {
        heading: 'What We Collect',
        body: 'When you place an order or contact our atelier, we collect only your name, delivery address, phone/WhatsApp number, and email address so our team can verify payment, coordinate delivery, and maintain your lifetime care record.',
      },
      {
        heading: 'Private Concierge & Payment Security',
        body: 'Live chat sessions are isolated to your private browser session. International bank details are shared privately upon request and never exposed publicly. We never sell, rent, or share client details with third-party marketers.',
      },
      {
        heading: 'Data Requests',
        body: 'To update or delete your contact or order inquiry records, email hello@manzoorbd.com from your registered address and our team will assist promptly.',
      },
    ],
  },
};

export function MaisonPage({ slug }: { slug: MaisonSlug }) {
  const { navigate, brand } = useStore();
  const page = PAGE_COPY[slug];
  const whatsappUrl = formatWhatsAppUrl(
    brand.whatsapp_number || brand.contact_phone,
    'Assalamu Alaikum MANZOOR Atelier, I would like to book a private viewing / inquire about your collection.',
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

      {/* Atelier Concierge Callout */}
      <section className="mt-12 border border-[#d3b46e]/40 bg-[#041f19] p-7 sm:p-9">
        <div className="grid gap-6 md:grid-cols-[1.2fr_.8fr] md:items-center">
          <div>
            <p className="mono text-[9px] uppercase tracking-[.2em] text-[#d0ae68]">Personal Concierge</p>
            <h2 className="serif mt-2 text-3xl text-[#f3eddf]">Book a Private Viewing or Consultation</h2>
            <p className="mt-2 text-xs leading-relaxed text-[#c5c3b6]">
              Visit our {brand.studio_address || 'Banani, Dhaka'} atelier by appointment or request a live WhatsApp video showing of any handbag, jewelry piece, or Jamdani silk textile.
            </p>
            <div className="mt-4 flex flex-wrap gap-4 text-[11px] text-[#d0cbbb]">
              <span className="inline-flex items-center gap-1.5">
                <Truck size={14} className="text-[#d0ae68]" /> Complimentary BD Delivery
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles size={14} className="text-[#d0ae68]" /> Lifetime Atelier Care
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
                WhatsApp Concierge <ArrowUpRight size={14} />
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
