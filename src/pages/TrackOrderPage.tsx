import { ArrowLeft, ArrowUpRight, CheckCircle2, Clock, Package, Search, Truck } from 'lucide-react';
import { useState, type FormEvent, type MouseEvent } from 'react';
import { usePageMeta } from '@/lib/seo';
import { formatBDT, formatWhatsAppUrl, resolveMediaUrl, trackOrder, type TrackedOrder } from '@/lib/store-api';
import { useStore } from '@/lib/store-context';

const STEPS: Array<{ key: TrackedOrder['status']; label: string }> = [
  { key: 'pending', label: 'Order Received' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'processing', label: 'Preparing & Packaging' },
  { key: 'shipped', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
];

export function TrackOrderPage() {
  const { navigate, brand } = useStore();
  usePageMeta({
    title: 'Track Your Order | MANZOOR',
    description: 'Check live preparation and white-glove delivery status for your MANZOOR order.',
    canonicalPath: '/track-order',
  });

  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<TrackedOrder | null>(null);

  function go(event: MouseEvent<HTMLAnchorElement>, to: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(to);
  }

  async function handleLookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const data = await trackOrder(orderNumber, phone);
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to locate this order right now.');
    } finally {
      setLoading(false);
    }
  }

  const activeStepIndex = result ? STEPS.findIndex((s) => s.key === result.status) : -1;
  const whatsappHelpUrl = formatWhatsAppUrl(
    brand.whatsapp_number || '+8801534643289',
    result
      ? `Assalamu Alaikum MANZOOR, I would like an update on my order ${result.order_number}.`
      : 'Assalamu Alaikum MANZOOR, I need assistance tracking my order.',
  );

  return (
    <div className="mx-auto max-w-[920px] px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
      <a
        href="/"
        onClick={(e) => go(e, '/')}
        className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[.18em] text-[#d0ae68] hover:text-white"
      >
        <ArrowLeft size={13} /> Return Home
      </a>

      <header className="mt-6 border-b border-[#24483d] pb-8">
        <p className="mono text-[10px] uppercase tracking-[.22em] text-[#d0ae68]">Client Care · Live Status</p>
        <h1 className="serif mt-3 text-[40px] leading-[1.02] tracking-[-.03em] sm:text-[54px]">Track Your Order</h1>
        <p className="mt-3 max-w-xl text-[13px] leading-[1.85] text-[#c8c8bc]">
          Enter your MANZOOR order number and the mobile number used at checkout to view live preparation and delivery updates.
        </p>
      </header>

      <form onSubmit={handleLookup} className="mt-8 border border-[#24483d] bg-[#082f26] p-6 sm:p-8">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-[10px] uppercase tracking-[.16em] text-[#d0cbbb]">
            Order Number *
            <input
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
              placeholder="e.g. MZ-260301-ABCD"
              className="mt-2 w-full border border-[#315348] bg-[#041f19] px-3.5 py-2.5 font-mono text-xs uppercase text-[#f3eddf] outline-none focus:border-[#d3b46e]"
            />
          </label>
          <label className="text-[10px] uppercase tracking-[.16em] text-[#d0cbbb]">
            Checkout Phone Number *
            <input
              required
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01XXXXXXXXX"
              className="mt-2 w-full border border-[#315348] bg-[#041f19] px-3.5 py-2.5 text-xs text-[#f3eddf] outline-none focus:border-[#d3b46e]"
            />
          </label>
        </div>

        {error && (
          <p role="alert" className="mt-4 border border-[#a84a42] bg-[#3b1c1c] p-3 text-xs text-[#f5d0cb]">
            {error}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 border border-[#d3b46e] bg-[#d3b46e] px-6 py-3 text-[10px] font-semibold uppercase tracking-[.16em] text-[#031c17] transition hover:bg-[#e2c47f] disabled:opacity-60"
          >
            <Search size={14} /> {loading ? 'Checking…' : 'Check Order Status'}
          </button>
          {whatsappHelpUrl && (
            <a
              href={whatsappHelpUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[.16em] text-[#d0ae68] hover:text-[#f3eddf]"
            >
              Ask on WhatsApp (+8801534643289) <ArrowUpRight size={13} />
            </a>
          )}
        </div>
      </form>

      {result && (
        <section className="mt-8 border border-[#d3b46e]/60 bg-[#041f19] p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#24483d] pb-5">
            <div>
              <p className="mono text-[9px] uppercase tracking-[.2em] text-[#d0ae68]">Order {result.order_number}</p>
              <h2 className="serif mt-1.5 text-3xl text-[#f3eddf]">{result.customer_name}</h2>
              <p className="mt-1 text-xs text-[#9ea79d]">
                Placed {new Date(result.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} ·{' '}
                {result.delivery_zone === 'inside_dhaka'
                  ? 'Complimentary Dhaka Delivery'
                  : result.delivery_zone === 'outside_dhaka'
                    ? 'Complimentary Nationwide Delivery'
                    : `Worldwide Shipping (${result.country})`}
              </p>
            </div>
            <div className="text-right">
              <span className="inline-flex items-center gap-1.5 border border-[#d3b46e]/60 bg-[#082f26] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.16em] text-[#e3c88f]">
                {result.status === 'delivered' ? (
                  <CheckCircle2 size={13} />
                ) : result.status === 'shipped' ? (
                  <Truck size={13} />
                ) : result.status === 'processing' ? (
                  <Package size={13} />
                ) : (
                  <Clock size={13} />
                )}
                {result.status}
              </span>
              <p className="mt-2 text-sm font-semibold text-[#f3eddf]">{formatBDT(result.total)}</p>
            </div>
          </div>

          {result.status !== 'cancelled' && (
            <ol className="mt-6 grid gap-3 sm:grid-cols-5">
              {STEPS.map((step, idx) => {
                const done = idx <= activeStepIndex;
                return (
                  <li
                    key={step.key}
                    className={`border p-3 text-center text-[10px] uppercase tracking-[.12em] ${
                      done
                        ? 'border-[#d3b46e] bg-[#0b382e] text-[#f3eddf]'
                        : 'border-[#1d3e34] bg-[#06241d] text-[#7f9188]'
                    }`}
                  >
                    <span className="block font-semibold text-[#d0ae68]">0{idx + 1}</span>
                    <span className="mt-1 block">{step.label}</span>
                  </li>
                );
              })}
            </ol>
          )}

          <ul className="mt-6 space-y-3 border-t border-[#24483d] pt-5">
            {result.items.map((item) => (
              <li key={item.product_slug} className="flex items-center gap-3 text-xs">
                <img
                  src={resolveMediaUrl(item.product_image)}
                  alt={item.product_name}
                  className="h-14 w-12 shrink-0 object-cover border border-[#24483d]"
                />
                <div className="flex-1">
                  <p className="font-medium text-[#f3eddf]">{item.product_name}</p>
                  <p className="text-[#9ea79d]">Qty {item.quantity}</p>
                </div>
                <span className="font-semibold text-[#e3c88f]">{formatBDT(item.line_total)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
