import { ArrowLeft, CheckCircle2, Copy, CreditCard, ShieldCheck, Truck } from 'lucide-react';
import { useState, type FormEvent, type MouseEvent } from 'react';
import { createOrder, formatBDT, resolveMediaUrl, type OrderRecord } from '@/lib/store-api';
import { useStore } from '@/lib/store-context';

export function CheckoutPage() {
  const { navigate, brand, cart, cartSubtotal, clearCart, refreshCatalog, showToast } = useStore();
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [deliveryZone, setDeliveryZone] = useState<'inside_dhaka' | 'outside_dhaka'>('inside_dhaka');
  const [shippingAddress, setShippingAddress] = useState('');
  const [orderNote, setOrderNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'bkash'>('cod');
  const [bkashSender, setBkashSender] = useState('');
  const [bkashTrxId, setBkashTrxId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  const bkashNumber = brand.bkash_number || '01762049799';
  const deliveryCharge = deliveryZone === 'outside_dhaka' ? brand.delivery_outside_dhaka : brand.delivery_inside_dhaka;
  const grandTotal = cartSubtotal + (cart.length > 0 ? deliveryCharge : 0);

  function go(event: MouseEvent<HTMLAnchorElement>, to: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(to);
  }

  async function copyBkashNumber() {
    try {
      await navigator.clipboard.writeText(bkashNumber);
      showToast(`bKash number ${bkashNumber} copied!`);
    } catch {
      showToast(`bKash number: ${bkashNumber}`);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (cart.length === 0) return;
    setSubmitting(true);
    setError('');
    try {
      const order = await createOrder({
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_email: customerEmail || undefined,
        delivery_zone: deliveryZone,
        shipping_address: shippingAddress,
        order_note: orderNote || undefined,
        payment_method: paymentMethod,
        bkash_sender: paymentMethod === 'bkash' ? bkashSender : undefined,
        bkash_trx_id: paymentMethod === 'bkash' ? bkashTrxId : undefined,
        items: cart.map((item) => ({ slug: item.slug, quantity: item.quantity })),
      });
      setConfirmedOrder(order);
      clearCart();
      void refreshCatalog();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Order could not be placed. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-14 sm:px-8">
        <div className="border border-[#d3b46e]/70 bg-[#082f26] p-7 sm:p-10">
          <div className="flex items-center gap-3 text-[#b9d9ba]">
            <CheckCircle2 size={28} />
            <p className="mono text-[10px] uppercase tracking-[.18em]">Order Confirmed · অর্ডার গৃহীত হয়েছে</p>
          </div>
          <h1 className="serif mt-3 text-4xl sm:text-5xl">Thank you, {confirmedOrder.customer_name}.</h1>
          <p className="mt-3 text-sm leading-relaxed text-[#c5c3b6]">
            Your order <strong className="text-[#f3eddf]">{confirmedOrder.order_number}</strong> has been received by our Dhaka atelier.
            {confirmedOrder.payment_method === 'bkash'
              ? ` Our team is verifying your bKash TrxID (${confirmedOrder.bkash_trx_id}) and will confirm shortly.`
              : ' Please keep the exact amount ready for Cash on Delivery.'}
          </p>

          <dl className="mt-6 grid gap-3 border-y border-[#24483d] py-5 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-[#9ea79d]">Order Number</dt>
              <dd className="mt-1 font-semibold text-[#e3c88f]">{confirmedOrder.order_number}</dd>
            </div>
            <div>
              <dt className="text-[#9ea79d]">Payment Method</dt>
              <dd className="mt-1 font-semibold">
                {confirmedOrder.payment_method === 'bkash'
                  ? `bKash Send Money (TrxID: ${confirmedOrder.bkash_trx_id})`
                  : 'Cash on Delivery (COD)'}
              </dd>
            </div>
            <div>
              <dt className="text-[#9ea79d]">Mobile</dt>
              <dd className="mt-1">{confirmedOrder.customer_phone}</dd>
            </div>
            <div>
              <dt className="text-[#9ea79d]">Delivery Address</dt>
              <dd className="mt-1">{confirmedOrder.shipping_address}</dd>
            </div>
          </dl>

          <ul className="mt-5 space-y-2.5 text-xs">
            {confirmedOrder.items.map((it) => (
              <li key={it.product_slug} className="flex items-center justify-between gap-3">
                <span>
                  {it.product_name} × {it.quantity}
                </span>
                <span className="font-medium">{formatBDT(it.line_total)}</span>
              </li>
            ))}
          </ul>

          <div className="mt-5 space-y-1 border-t border-[#24483d] pt-4 text-xs">
            <div className="flex justify-between text-[#b8b8ac]">
              <span>Subtotal</span>
              <span>{formatBDT(confirmedOrder.subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#b8b8ac]">
              <span>Delivery</span>
              <span>{formatBDT(confirmedOrder.delivery_charge)}</span>
            </div>
            <div className="flex justify-between pt-2 text-base font-semibold text-[#e3c88f]">
              <span>Total</span>
              <span>{formatBDT(confirmedOrder.total)}</span>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="/product/all"
              onClick={(e) => go(e, '/product/all')}
              className="border border-[#d3b46e] bg-[#d3b46e] px-5 py-3 text-[10px] font-semibold uppercase tracking-[.16em] text-[#031c17]"
            >
              Continue Shopping
            </a>
            <a
              href="/"
              onClick={(e) => go(e, '/')}
              className="border border-[#315348] px-5 py-3 text-[10px] font-semibold uppercase tracking-[.16em] text-[#f1e7d2] hover:border-[#d3b46e]"
            >
              Back to Home
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-5 py-20 text-center">
        <h1 className="serif text-4xl">Your bag is empty</h1>
        <p className="mt-3 text-sm text-[#b8b8ac]">Add pieces to your bag before proceeding to checkout.</p>
        <a
          href="/product/all"
          onClick={(e) => go(e, '/product/all')}
          className="mt-6 inline-flex items-center gap-2 border border-[#d3b46e] bg-[#d3b46e] px-6 py-3 text-[10px] font-semibold uppercase tracking-[.16em] text-[#031c17]"
        >
          <ArrowLeft size={14} /> Explore Collection
        </a>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-5 py-10 sm:px-8 sm:py-14 lg:px-12">
      <a
        href="/product/all"
        onClick={(e) => go(e, '/product/all')}
        className="mb-6 inline-flex items-center gap-2 text-[10px] uppercase tracking-[.15em] text-[#d0ae68] hover:text-white"
      >
        <ArrowLeft size={13} /> Continue Shopping
      </a>

      <h1 className="serif text-[40px] leading-none sm:text-[52px]">Checkout</h1>
      <p className="mt-2 text-xs text-[#b8b8ac]">Cash on Delivery & bKash Send Money across Bangladesh</p>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1.25fr_.75fr]">
        {/* Checkout Form */}
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* 1. Delivery Details */}
          <div className="border border-[#24483d] bg-[#082f26] p-6">
            <h2 className="serif text-2xl text-[#f3eddf]">1. Delivery Information</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
                Full Name *
                <input
                  required
                  maxLength={100}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nusrat Jahan"
                  className="mt-2 w-full border border-[#315348] bg-[#041f19] px-3 py-2.5 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
                />
              </label>
              <label className="text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
                Mobile Number *
                <input
                  required
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="mt-2 w-full border border-[#315348] bg-[#041f19] px-3 py-2.5 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
                />
              </label>
              <label className="text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
                Email (optional)
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-2 w-full border border-[#315348] bg-[#041f19] px-3 py-2.5 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
                />
              </label>
              <label className="text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
                Delivery Area *
                <select
                  value={deliveryZone}
                  onChange={(e) => setDeliveryZone(e.target.value as 'inside_dhaka' | 'outside_dhaka')}
                  className="mt-2 w-full border border-[#315348] bg-[#041f19] px-3 py-2.5 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
                >
                  <option value="inside_dhaka">Inside Dhaka ({formatBDT(brand.delivery_inside_dhaka)})</option>
                  <option value="outside_dhaka">Outside Dhaka ({formatBDT(brand.delivery_outside_dhaka)})</option>
                </select>
              </label>
              <label className="text-[10px] uppercase tracking-[.14em] text-[#d0cbbb] sm:col-span-2">
                Full Shipping Address *
                <textarea
                  required
                  minLength={8}
                  rows={3}
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="House, Road, Block/Area, Thana, District"
                  className="mt-2 w-full border border-[#315348] bg-[#041f19] px-3 py-2.5 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
                />
              </label>
              <label className="text-[10px] uppercase tracking-[.14em] text-[#d0cbbb] sm:col-span-2">
                Order Note (optional)
                <input
                  type="text"
                  maxLength={300}
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                  placeholder="Gift wrap note or preferred delivery time"
                  className="mt-2 w-full border border-[#315348] bg-[#041f19] px-3 py-2.5 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
                />
              </label>
            </div>
          </div>

          {/* 2. Payment Method */}
          <div className="border border-[#24483d] bg-[#082f26] p-6">
            <h2 className="serif text-2xl text-[#f3eddf]">2. Payment Method</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('cod')}
                className={`flex items-start gap-3 border p-4 text-left transition ${
                  paymentMethod === 'cod'
                    ? 'border-[#d3b46e] bg-[#0e3e32]'
                    : 'border-[#315348] bg-[#041f19] hover:border-[#6a8a7d]'
                }`}
              >
                <Truck size={20} className="mt-0.5 shrink-0 text-[#d3b46e]" />
                <div>
                  <p className="text-sm font-semibold text-[#f3eddf]">Cash on Delivery</p>
                  <p className="mt-1 text-[11px] text-[#b8b8ac]">
                    Pay in cash when our rider delivers your package.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('bkash')}
                className={`flex items-start gap-3 border p-4 text-left transition ${
                  paymentMethod === 'bkash'
                    ? 'border-[#e2136e] bg-[#2a1220]'
                    : 'border-[#315348] bg-[#041f19] hover:border-[#e2136e]/60'
                }`}
              >
                <CreditCard size={20} className="mt-0.5 shrink-0 text-[#f26aa6]" />
                <div>
                  <p className="text-sm font-semibold text-[#f3eddf]">bKash Send Money</p>
                  <p className="mt-1 text-[11px] text-[#d9c7cf]">
                    Send <strong className="text-white">{formatBDT(grandTotal)}</strong> to <strong className="text-white">{bkashNumber}</strong> & enter TrxID.
                  </p>
                </div>
              </button>
            </div>

            {paymentMethod === 'bkash' && (
              <div className="mt-5 border border-[#e2136e]/60 bg-[#1e0d17] p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="mono text-[9px] uppercase tracking-[.16em] text-[#f26aa6]">
                      bKash Personal · Send Money (সেন্ড মানি)
                    </p>
                    <p className="mt-1 text-xl font-bold tracking-wider text-white">{bkashNumber}</p>
                  </div>
                  <button
                    type="button"
                    onClick={copyBkashNumber}
                    className="inline-flex items-center gap-1.5 border border-[#f26aa6]/60 bg-[#e2136e]/20 px-3 py-2 text-[10px] font-semibold uppercase tracking-[.14em] text-white hover:bg-[#e2136e]"
                  >
                    <Copy size={13} /> Copy Number
                  </button>
                </div>

                <ol className="mt-4 list-decimal space-y-1 pl-4 text-xs text-[#e5d2dc]">
                  <li>Open bKash app or dial <strong>*247#</strong> and choose <strong>Send Money</strong>.</li>
                  <li>
                    Send exact amount <strong className="text-[#f3eddf]">{formatBDT(grandTotal)}</strong> to{' '}
                    <strong className="text-[#f3eddf]">{bkashNumber}</strong>.
                  </li>
                  <li>Enter your bKash sender number and the <strong>Transaction ID (TrxID)</strong> below.</li>
                </ol>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className="text-[10px] uppercase tracking-[.14em] text-[#f0d8e4]">
                    Your bKash Number *
                    <input
                      required
                      type="tel"
                      value={bkashSender}
                      onChange={(e) => setBkashSender(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="mt-1.5 w-full border border-[#e2136e]/50 bg-[#12070e] px-3 py-2.5 text-xs normal-case text-white outline-none focus:border-[#f26aa6]"
                    />
                  </label>
                  <label className="text-[10px] uppercase tracking-[.14em] text-[#f0d8e4]">
                    bKash Transaction ID (TrxID) *
                    <input
                      required
                      minLength={6}
                      maxLength={20}
                      value={bkashTrxId}
                      onChange={(e) => setBkashTrxId(e.target.value.toUpperCase())}
                      placeholder="e.g. BKA8H29KLP"
                      className="mt-1.5 w-full border border-[#e2136e]/50 bg-[#12070e] px-3 py-2.5 font-mono text-xs uppercase text-white outline-none focus:border-[#f26aa6]"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          {error && (
            <p role="alert" className="border border-[#a84a42] bg-[#3b1c1c] p-3.5 text-xs text-[#f5d0cb]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 border border-[#d3b46e] bg-[#d3b46e] px-6 py-4 text-[11px] font-semibold uppercase tracking-[.18em] text-[#031c17] transition hover:bg-[#e2c47f] disabled:cursor-wait disabled:opacity-60"
          >
            <ShieldCheck size={16} />
            {submitting ? 'Confirming your order…' : `Place Order · ${formatBDT(grandTotal)}`}
          </button>
        </form>

        {/* Order Summary */}
        <aside className="h-fit border border-[#24483d] bg-[#041f19] p-6">
          <h2 className="serif text-2xl">Order Summary</h2>
          <ul className="mt-5 space-y-4">
            {cart.map((item) => (
              <li key={item.slug} className="flex gap-3 border-b border-[#1c3d33] pb-3.5">
                <img
                  src={resolveMediaUrl(item.image)}
                  alt={item.image_alt}
                  className="h-16 w-14 shrink-0 object-cover"
                />
                <div className="flex-1 text-xs">
                  <p className="font-medium text-[#f3eddf]">{item.name}</p>
                  <p className="mt-0.5 text-[#9ea79d]">Qty {item.quantity} × {formatBDT(item.price)}</p>
                </div>
                <span className="text-xs font-semibold">{formatBDT(item.price * item.quantity)}</span>
              </li>
            ))}
          </ul>

          <div className="mt-5 space-y-2 text-xs">
            <div className="flex justify-between text-[#c5c3b6]">
              <span>Subtotal</span>
              <span>{formatBDT(cartSubtotal)}</span>
            </div>
            <div className="flex justify-between text-[#c5c3b6]">
              <span>Delivery ({deliveryZone === 'inside_dhaka' ? 'Inside Dhaka' : 'Outside Dhaka'})</span>
              <span>{formatBDT(deliveryCharge)}</span>
            </div>
            <div className="flex justify-between border-t border-[#24483d] pt-3 text-base font-semibold text-[#e3c88f]">
              <span>Total</span>
              <span>{formatBDT(grandTotal)}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
