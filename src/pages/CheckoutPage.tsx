import { ArrowLeft, ArrowUpRight, CheckCircle2, Copy, CreditCard, Gift, Globe, Mail, Send, ShieldCheck, Truck } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import {
  getAnalyticsSessionId,
  getDeviceType,
  isAdminBrowserSession,
  trackBeginCheckout,
  trackPurchase,
} from '@/lib/analytics';
import { generateEventId, getAttributionPayload, getMetaCookies } from '@/lib/attribution';
import { usePageMeta } from '@/lib/seo';
import {
  createOrder,
  formatBDT,
  formatWhatsAppUrl,
  resolveMediaUrl,
  savePartialLead,
  sendCustomerMessage,
  type OrderRecord,
} from '@/lib/store-api';
import { useStore } from '@/lib/store-context';

export function CheckoutPage() {
  const { navigate, brand, cart, cartSubtotal, clearCart, refreshCatalog, showToast } = useStore();
  usePageMeta({
    title: 'Checkout | MANZOOR',
    description: 'Complimentary white-glove delivery across Bangladesh and worldwide insured shipping from MANZOOR.',
    canonicalPath: '/checkout',
  });
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [deliveryZone, setDeliveryZone] = useState<'inside_dhaka' | 'outside_dhaka' | 'international'>('inside_dhaka');
  const [country, setCountry] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [orderNote, setOrderNote] = useState('');
  const [giftNoteEnabled, setGiftNoteEnabled] = useState(false);
  const [giftMessage, setGiftMessage] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'bkash' | 'international'>('cod');
  const [bkashSender, setBkashSender] = useState('');
  const [bkashTrxId, setBkashTrxId] = useState('');
  const [paymentReference, setPaymentReference] = useState('');
  const [bankContactPref, setBankContactPref] = useState<'both' | 'whatsapp' | 'email'>('both');
  const [requestingBank, setRequestingBank] = useState(false);
  const [bankRequested, setBankRequested] = useState(false);
  const [bankRequestError, setBankRequestError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const trackedCheckoutRef = useRef(false);
  const lastLeadSnapshotRef = useRef('');

  const bkashNumber = brand.bkash_number || '01762049799';
  const grandTotal = cartSubtotal;

  useEffect(() => {
    if (trackedCheckoutRef.current || cart.length === 0) return;
    trackedCheckoutRef.current = true;
    trackBeginCheckout(
      cart.map((item) => ({
        product: {
          id: 0,
          slug: item.slug,
          sku: item.slug,
          category_slug: item.category_slug,
          category_name: item.category_slug,
          name: item.name,
          subtitle: '',
          description: '',
          material: '',
          dimensions: '',
          price: item.price,
          compare_at_price: null,
          stock: item.stock,
          image: item.image,
          image_alt: item.image_alt,
          gallery: [item.image],
          is_featured: false,
          is_published: true,
          sort_order: 0,
        },
        quantity: item.quantity,
      })),
      grandTotal,
    );
  }, [cart, grandTotal]);

  function capturePartialLeadNow() {
    if (confirmedOrder || cart.length === 0 || isAdminBrowserSession()) return;
    const phoneTrim = customerPhone.trim();
    const emailTrim = customerEmail.trim();
    const phoneDigits = phoneTrim.replace(/\D/g, '');
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim);
    if (phoneDigits.length < 7 && !emailValid) return;

    const attribution = getAttributionPayload();
    const payload = {
      session_id: getAnalyticsSessionId(),
      customer_name: customerName.trim(),
      customer_phone: phoneTrim,
      customer_email: emailTrim,
      shipping_address: shippingAddress.trim(),
      cart_items: cart.map((item) => ({
        slug: item.slug,
        name: item.name,
        quantity: item.quantity,
        price: item.price,
      })),
      cart_value: grandTotal,
      utm_source: attribution.utm_source || 'direct',
    };
    const snapshot = JSON.stringify(payload);
    if (snapshot === lastLeadSnapshotRef.current) return;
    lastLeadSnapshotRef.current = snapshot;
    void savePartialLead(payload);
  }

  // Debounced partial lead capture when user types into checkout fields
  useEffect(() => {
    if (confirmedOrder || cart.length === 0) return;
    const phoneDigits = customerPhone.replace(/\D/g, '');
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim());
    if (phoneDigits.length < 7 && !emailValid) return;

    const timer = window.setTimeout(() => {
      capturePartialLeadNow();
    }, 900);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerName, customerPhone, customerEmail, shippingAddress, cart, grandTotal, confirmedOrder]);

  function handleZoneChange(nextZone: 'inside_dhaka' | 'outside_dhaka' | 'international') {
    setDeliveryZone(nextZone);
    if (nextZone === 'international' && paymentMethod === 'cod') {
      setPaymentMethod('international');
    }
  }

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

  async function requestBankAccountDetails() {
    setBankRequestError('');
    if (!customerName.trim()) {
      setBankRequestError('Please enter your Full Name above before requesting bank details.');
      return;
    }
    if (!customerPhone.trim()) {
      setBankRequestError('Please enter your Phone / WhatsApp number above so we can reach you.');
      return;
    }
    if ((bankContactPref === 'email' || bankContactPref === 'both') && !customerEmail.trim()) {
      setBankRequestError('Please enter your Email address above to receive bank details by email.');
      return;
    }

    setRequestingBank(true);
    try {
      const itemsText = cart.map((it) => `${it.name} x${it.quantity} (${formatBDT(it.price * it.quantity)})`).join(', ');
      const channelLabel =
        bankContactPref === 'whatsapp'
          ? 'WhatsApp'
          : bankContactPref === 'email'
            ? 'Email'
            : 'WhatsApp & Email';
      const msg = [
        '[INTERNATIONAL BANK ACCOUNT REQUEST]',
        `Client: ${customerName.trim()}`,
        `WhatsApp/Phone: ${customerPhone.trim()}`,
        customerEmail.trim() ? `Email: ${customerEmail.trim()}` : null,
        `Country: ${country.trim() || (deliveryZone === 'international' ? 'Not specified' : 'Bangladesh')}`,
        `Preferred Channel: ${channelLabel}`,
        `Cart Items: ${itemsText}`,
        `Order Total: ${formatBDT(grandTotal)}`,
        'Please send MANZOOR bank account details to complete international payment.',
      ]
        .filter(Boolean)
        .join('\n');

      await sendCustomerMessage({
        phone: customerPhone.trim(),
        customer_name: customerName.trim(),
        message: msg,
        internal_only: true,
      });
      setBankRequested(true);
      showToast('Bank account request sent to MANZOOR Admin');
    } catch (err) {
      setBankRequestError(err instanceof Error ? err.message : 'Could not send request. Please check your phone number.');
    } finally {
      setRequestingBank(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (cart.length === 0) return;
    setSubmitting(true);
    setError('');
    try {
      const combinedNote = [
        orderNote.trim(),
        giftNoteEnabled
          ? `[COMPLIMENTARY GIFT WRAP${giftMessage.trim() ? `: "${giftMessage.trim()}"` : ' · Blank Gift Card'}]`
          : '',
      ]
        .filter(Boolean)
        .join(' | ');

      const attribution = getAttributionPayload();
      const metaCookies = getMetaCookies();
      const eventId = generateEventId('purchase');

      const order = await createOrder({
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_email: customerEmail || undefined,
        delivery_zone: deliveryZone,
        country: deliveryZone === 'international' ? country : 'Bangladesh',
        shipping_address: shippingAddress,
        order_note: combinedNote || undefined,
        payment_method: paymentMethod,
        bkash_sender: paymentMethod === 'bkash' ? bkashSender : undefined,
        bkash_trx_id: paymentMethod === 'bkash' ? bkashTrxId : undefined,
        payment_reference: paymentMethod === 'international' ? paymentReference || undefined : undefined,
        items: cart.map((item) => ({ slug: item.slug, quantity: item.quantity })),
        ...attribution,
        ...metaCookies,
        event_id: eventId,
        session_id: getAnalyticsSessionId(),
        device_type: getDeviceType(),
      });
      trackPurchase(order, eventId);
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
    const waItems = confirmedOrder.items
      .map((it) => `• ${it.product_name} × ${it.quantity} (${formatBDT(it.line_total)})`)
      .join('\n');
    const waOrderMessage = [
      `Assalamu Alaikum MANZOOR, I just placed order ${confirmedOrder.order_number}.`,
      `Name: ${confirmedOrder.customer_name}`,
      `Phone: ${confirmedOrder.customer_phone}`,
      `Items:\n${waItems}`,
      `Total: ${formatBDT(confirmedOrder.total)} (${confirmedOrder.payment_method.toUpperCase()})`,
    ].join('\n');
    const whatsappConfirmUrl = formatWhatsAppUrl(brand.whatsapp_number || '+8801534643289', waOrderMessage);

    return (
      <div className="mx-auto max-w-2xl px-5 py-14 sm:px-8">
        <div className="border border-[#d3b46e]/70 bg-[#082f26] p-7 sm:p-10">
          <div className="flex items-center gap-3 text-[#b9d9ba]">
            <CheckCircle2 size={28} />
            <p className="mono text-[10px] uppercase tracking-[.18em]">Order Confirmed · অর্ডার গৃহীত হয়েছে</p>
          </div>
          <h1 className="serif mt-3 text-4xl sm:text-5xl">Thank you, {confirmedOrder.customer_name}.</h1>
          <p className="mt-3 text-sm leading-relaxed text-[#c5c3b6]">
            Your order <strong className="text-[#f3eddf]">{confirmedOrder.order_number}</strong> has been received by our Gulshan studio.
            {confirmedOrder.payment_method === 'bkash'
              ? ` Our team is verifying your bKash TrxID (${confirmedOrder.bkash_trx_id}) and will confirm shortly.`
              : confirmedOrder.payment_method === 'international'
                ? ' A bank account request has been sent to our team. We will send our bank account details to your WhatsApp or Email shortly so you can complete your transfer.'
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
                  : confirmedOrder.payment_method === 'international'
                    ? `International Payment${confirmedOrder.payment_reference ? ` (Ref: ${confirmedOrder.payment_reference})` : ''}`
                    : 'Cash on Delivery (COD)'}
              </dd>
            </div>
            <div>
              <dt className="text-[#9ea79d]">Phone / WhatsApp</dt>
              <dd className="mt-1">{confirmedOrder.customer_phone}</dd>
            </div>
            <div>
              <dt className="text-[#9ea79d]">Delivery Address</dt>
              <dd className="mt-1">
                {confirmedOrder.shipping_address}
                {confirmedOrder.country && confirmedOrder.country !== 'Bangladesh' ? `, ${confirmedOrder.country}` : ''}
              </dd>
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
            <div className="flex justify-between pt-1 text-base font-semibold text-[#e3c88f]">
              <span>Total</span>
              <span>{formatBDT(confirmedOrder.total)}</span>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            {whatsappConfirmUrl && (
              <a
                href={whatsappConfirmUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 border border-[#d3b46e] bg-[#d3b46e] px-5 py-3 text-[10px] font-semibold uppercase tracking-[.16em] text-[#031c17] transition hover:bg-[#e2c47f]"
              >
                Confirm via WhatsApp <ArrowUpRight size={14} />
              </a>
            )}
            <a
              href="/track-order"
              onClick={(e) => go(e, '/track-order')}
              className="border border-[#d3b46e]/60 px-5 py-3 text-[10px] font-semibold uppercase tracking-[.16em] text-[#e3c88f] hover:border-[#d3b46e]"
            >
              Track Order
            </a>
            <a
              href="/product/all"
              onClick={(e) => go(e, '/product/all')}
              className="border border-[#315348] px-5 py-3 text-[10px] font-semibold uppercase tracking-[.16em] text-[#f1e7d2] hover:border-[#d3b46e]"
            >
              Continue Shopping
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
      <p className="mt-2 text-xs text-[#b8b8ac]">National &amp; International Delivery · Cash on Delivery, bKash &amp; International Payment</p>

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
                  onBlur={capturePartialLeadNow}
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
                  onBlur={capturePartialLeadNow}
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
                  onBlur={capturePartialLeadNow}
                  placeholder="you@example.com"
                  className="mt-2 w-full border border-[#315348] bg-[#041f19] px-3 py-2.5 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
                />
              </label>
              <label className="text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
                Delivery Area *
                <select
                  value={deliveryZone}
                  onChange={(e) => handleZoneChange(e.target.value as 'inside_dhaka' | 'outside_dhaka' | 'international')}
                  className="mt-2 w-full border border-[#315348] bg-[#041f19] px-3 py-2.5 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
                >
                  <option value="inside_dhaka">Inside Dhaka (Bangladesh)</option>
                  <option value="outside_dhaka">Outside Dhaka (Bangladesh)</option>
                  <option value="international">International Delivery (Worldwide)</option>
                </select>
              </label>
              {deliveryZone === 'international' && (
                <label className="text-[10px] uppercase tracking-[.14em] text-[#d0cbbb] sm:col-span-2">
                  Destination Country *
                  <input
                    required
                    maxLength={80}
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="e.g. United Kingdom, United States, UAE, Canada, Australia"
                    className="mt-2 w-full border border-[#315348] bg-[#041f19] px-3 py-2.5 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
                  />
                </label>
              )}
              <label className="text-[10px] uppercase tracking-[.14em] text-[#d0cbbb] sm:col-span-2">
                Full Shipping Address *
                <textarea
                  required
                  minLength={8}
                  rows={3}
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  onBlur={capturePartialLeadNow}
                  placeholder="House, Road, Block/Area, Thana, District"
                  className="mt-2 w-full border border-[#315348] bg-[#041f19] px-3 py-2.5 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
                />
              </label>
              <label className="text-[10px] uppercase tracking-[.14em] text-[#d0cbbb] sm:col-span-2">
                Delivery Note (optional)
                <input
                  type="text"
                  maxLength={300}
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                  placeholder="Preferred delivery window or gate instructions"
                  className="mt-2 w-full border border-[#315348] bg-[#041f19] px-3 py-2.5 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
                />
              </label>

              {/* Complimentary Luxury Gift Note Toggle */}
              <div className="border border-[#2b5245] bg-[#05231c] p-4 sm:col-span-2">
                <label className="flex cursor-pointer items-center gap-3 text-xs text-[#f3eddf]">
                  <input
                    type="checkbox"
                    checked={giftNoteEnabled}
                    onChange={(e) => setGiftNoteEnabled(e.target.checked)}
                    className="h-4 w-4 accent-[#d3b46e]"
                  />
                  <Gift size={15} className="shrink-0 text-[#d0ae68]" />
                  <span>Include complimentary keepsake ribbon &amp; handwritten MANZOOR gift card</span>
                </label>
                {giftNoteEnabled && (
                  <textarea
                    rows={2}
                    maxLength={220}
                    value={giftMessage}
                    onChange={(e) => setGiftMessage(e.target.value)}
                    placeholder="Write your personal message to be handwritten on our archival card..."
                    className="mt-3 w-full border border-[#315348] bg-[#041f19] px-3 py-2 text-xs text-[#f3eddf] outline-none focus:border-[#d3b46e]"
                  />
                )}
              </div>
            </div>
          </div>

          {/* 2. Payment Method */}
          <div className="border border-[#24483d] bg-[#082f26] p-6">
            <h2 className="serif text-2xl text-[#f3eddf]">2. Payment Method</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <button
                type="button"
                disabled={deliveryZone === 'international'}
                onClick={() => setPaymentMethod('cod')}
                className={`flex items-start gap-3 border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-45 ${
                  paymentMethod === 'cod'
                    ? 'border-[#d3b46e] bg-[#0e3e32]'
                    : 'border-[#315348] bg-[#041f19] hover:border-[#6a8a7d]'
                }`}
              >
                <Truck size={20} className="mt-0.5 shrink-0 text-[#d3b46e]" />
                <div>
                  <p className="text-sm font-semibold text-[#f3eddf]">Cash on Delivery</p>
                  <p className="mt-1 text-[11px] text-[#b8b8ac]">
                    {deliveryZone === 'international'
                      ? 'Available inside Bangladesh only.'
                      : 'Pay in cash when your package arrives.'}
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
                    Send <strong className="text-white">{formatBDT(grandTotal)}</strong> to <strong className="text-white">{bkashNumber}</strong> &amp; enter TrxID.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('international')}
                className={`flex items-start gap-3 border p-4 text-left transition ${
                  paymentMethod === 'international'
                    ? 'border-[#d3b46e] bg-[#143d32]'
                    : 'border-[#315348] bg-[#041f19] hover:border-[#d3b46e]/70'
                }`}
              >
                <Globe size={20} className="mt-0.5 shrink-0 text-[#e3c88f]" />
                <div>
                  <p className="text-sm font-semibold text-[#f3eddf]">International Payment</p>
                  <p className="mt-1 text-[11px] text-[#c5c3b6]">
                    Request bank account details via WhatsApp or Email for international transfer.
                  </p>
                </div>
              </button>
            </div>

            {paymentMethod === 'international' && (
              <div className="mt-5 border border-[#d3b46e]/60 bg-[#041f19] p-5">
                <p className="mono text-[9px] uppercase tracking-[.16em] text-[#d0ae68]">
                  International Bank Transfer · Request Account Details
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[#e8e3d8]">
                  For international orders, bank account details are shared privately by our admin team. Click{' '}
                  <strong className="text-[#f3eddf]">Request Bank Account Details</strong> below (or place your order directly)
                  and our team will send our bank account details to your <strong className="text-[#f3eddf]">WhatsApp</strong> or{' '}
                  <strong className="text-[#f3eddf]">Email</strong>.
                </p>

                <div className="mt-4">
                  <p className="text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
                    Where should we send our bank details?
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {[
                      { id: 'both', label: 'WhatsApp & Email' },
                      { id: 'whatsapp', label: 'WhatsApp Only' },
                      { id: 'email', label: 'Email Only' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setBankContactPref(opt.id as 'both' | 'whatsapp' | 'email')}
                        className={`border px-3 py-1.5 text-[10px] uppercase tracking-[.12em] transition ${
                          bankContactPref === opt.id
                            ? 'border-[#d3b46e] bg-[#d3b46e] font-semibold text-[#031c17]'
                            : 'border-[#315348] bg-[#031c17] text-[#c5c3b6] hover:border-[#d3b46e]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={requestingBank}
                    onClick={() => void requestBankAccountDetails()}
                    className="inline-flex items-center gap-2 border border-[#d3b46e] bg-[#d3b46e] px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[.15em] text-[#031c17] transition hover:bg-[#e2c47f] disabled:opacity-60"
                  >
                    <Send size={13} />
                    {requestingBank ? 'Sending Request…' : 'Request Bank Account Details'}
                  </button>
                  {brand.contact_email && (
                    <span className="inline-flex items-center gap-1.5 text-[11px] text-[#c5c3b6]">
                      <Mail size={13} className="text-[#d0ae68]" />
                      {brand.contact_email}
                    </span>
                  )}
                </div>

                {bankRequestError && (
                  <p role="alert" className="mt-3 text-xs text-[#f0a69b]">
                    {bankRequestError}
                  </p>
                )}

                {bankRequested && (
                  <div
                    role="status"
                    className="mt-3 flex items-start gap-2 border border-[#3d7053] bg-[#0b3322] p-3 text-xs text-[#b9d9ba]"
                  >
                    <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
                    <span>
                      Your bank account request has been sent to the MANZOOR Admin team! We will send our bank details via{' '}
                      <strong>
                        {bankContactPref === 'whatsapp'
                          ? 'WhatsApp'
                          : bankContactPref === 'email'
                            ? 'Email'
                            : 'WhatsApp & Email'}
                      </strong>{' '}
                      shortly. You may also place your order now to reserve these items.
                    </span>
                  </div>
                )}

                <label className="mt-4 block text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
                  Bank Transfer Reference (optional — enter if you already received bank details &amp; transferred)
                  <input
                    type="text"
                    maxLength={120}
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    placeholder="e.g. SWIFT / Bank Transfer Reference ID (optional)"
                    className="mt-1.5 w-full border border-[#315348] bg-[#031c17] px-3 py-2.5 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
                  />
                </label>
              </div>
            )}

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

          <div className="mt-5 space-y-2.5 text-xs">
            <div className="flex justify-between text-[#c8cec5]">
              <span>Subtotal</span>
              <span>{formatBDT(cartSubtotal)}</span>
            </div>
            <div className="flex justify-between text-[#c8cec5]">
              <span>{deliveryZone === 'international' ? 'Worldwide Shipping' : 'White-Glove Delivery'}</span>
              <span className="text-[#d3b46e]">{deliveryZone === 'international' ? 'Concierge Quote' : 'Complimentary'}</span>
            </div>
            <div className="flex justify-between border-t border-[#24483d] pt-3 text-base font-semibold text-[#e3c88f]">
              <span>Total</span>
              <span>{formatBDT(grandTotal)}</span>
            </div>
            <p className="pt-2 text-[11px] leading-relaxed text-[#9ea79d]">
              Includes open-box inspection on Dhaka deliveries, signature keepsake packaging, and 7-day exchange privilege.{' '}
              <a
                href="/shipping-returns"
                onClick={(e) => go(e, '/shipping-returns')}
                className="text-[#d3b46e] underline-offset-4 hover:underline"
              >
                Delivery &amp; Care Details
              </a>
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
