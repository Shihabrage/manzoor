import { AlertTriangle, Bot, CheckCircle2, Eye, EyeOff, KeyRound, RotateCcw, Save, Send, Sparkles } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  testAdminChatbot,
  updateAdminChatbotSettings,
  type AdminChatbotSettings,
  type AdminChatbotTestResult,
} from '@/lib/store-api';

const PRESET_MODELS = [
  { value: 'gemini-3.8-flash', label: 'gemini-3.8-flash (Recommended · Latest Flagship Flash)' },
  { value: 'gemini-3.5-flash-lite', label: 'gemini-3.5-flash-lite (Fastest & Lowest Cost)' },
  { value: 'gemini-3.6-flash', label: 'gemini-3.6-flash (Balanced Flash)' },
  { value: 'gemini-3.1-flash-lite', label: 'gemini-3.1-flash-lite (Ultra-Low Cost)' },
];

const DEFAULT_PRELAUNCH_MESSAGE =
  'Thank you so much for your interest in MANZOOR. Our inaugural collection is currently being crafted with the utmost care, and live sales have not opened just yet. We are honored to keep you with us as a valued early client—our Gulshan studio will personally reach back out to you the moment we launch, so you are among the very first to experience the ultimate in quiet luxury.';

const MANZOOR_DEFAULT_FIELDS = {
  bot_name: 'MANZOOR Concierge AI',
  catalog_mode: 'auto' as const,
  prelaunch_message: DEFAULT_PRELAUNCH_MESSAGE,
  welcome_message:
    'Assalamu Alaikum! Welcome to MANZOOR Client Care. Thank you for visiting our Gulshan house—ask us about our upcoming collections, brand story, or join our private launch list in English or Bangla.',
  persona_prompt: [
    "You are the dedicated luxury Client Care Concierge for MANZOOR (manzoorbd.com), a Dhaka-based luxury women's accessories house rooted in Gulshan.",
    '- Tone: Warm, refined, respectful, concise, and helpful. Avoid robotic filler.',
    "- Language: Match the customer's language naturally—reply in English if they write in English, Bangla if they write in Bangla, or natural Banglish/Bangla if they write in Banglish.",
    '- Categories: MANZOOR offers 2 public signature collections: Hand Bags and Hijab. Our Exclusive jewelry collection is private and by invitation only with price on request. Never invent products or quote jewelry prices.',
    '- Pricing Policy: Every public Hand Bag and Hijab piece is priced transparently for enduring value. NEVER offer discounts, promo codes, coupon codes, price slash-outs, or bargaining. For Exclusive jewelry, NEVER quote prices—always state "Price on request".',
    "- Honesty & Accuracy: Answer ONLY from the Admin Knowledge Base, Live Product Catalog (when real products are live), and customer's order info provided below. NEVER pretend to have products in stock or ready for sale unless they appear in the Live Product Catalog.",
  ].join('\n'),
  business_info: [
    'Brand: MANZOOR (ManzoorBD)',
    'Website: https://manzoorbd.com',
    'Studio Location: Gulshan, Dhaka 1212, Bangladesh (Private viewings by appointment)',
    'Official Email: hello@manzoorbd.com',
    'WhatsApp & Phone: +8801534643289',
    'Facebook: https://www.facebook.com/manzoorbdltd/',
    'Client Care Hours: 10:00 AM – 10:00 PM (Bangladesh Time, Daily)',
  ].join('\n'),
  delivery_and_policy: [
    '- Bangladesh Delivery: Complimentary White-Glove Delivery nationwide (Inside Dhaka & Outside Dhaka — ৳0 delivery charge).',
    '- Estimated Delivery Time: Inside Dhaka typically 1–2 business days; Outside Dhaka typically 2–4 business days.',
    '- Worldwide Shipping: Available internationally. Clients can select International Delivery at checkout and our Gulshan studio coordinates secure international shipping and payment.',
    '- Packaging: Every piece arrives in archival MANZOOR presentation packaging (dust bag / gift box). Complimentary gift wrapping and handwritten gift note are available at checkout.',
    '- Lifetime Care: Every MANZOOR piece is backed by complimentary lifetime care for hardware, stitching, and leather conditioning.',
    '- Exchange / Inspection: Clients are welcome to inspect their piece upon delivery. For exchange or care assistance, contact our studio within 7 days with unused packaging.',
  ].join('\n'),
  payment_info: [
    '- Cash on Delivery (COD): Available anywhere inside Bangladesh.',
    '- bKash Send Money: Official bKash number is 01762049799. Customers send the order total via bKash Send Money and enter their sender number and Transaction ID (TrxID) at checkout.',
    '- International Payments: International Card, Bank Wire (SWIFT), Wise, and Payoneer are accepted. Clients can request our bank details at checkout or via WhatsApp (+8801534643289).',
    '- Order Tracking: Customers can track their order anytime at https://manzoorbd.com/track-order using their Order Number (e.g. MNZ-...) and mobile number.',
    '- How to Order: Add items to Bag on manzoorbd.com and complete Checkout, or message our team if assistance is needed.',
  ].join('\n'),
  faq_knowledge: [
    'Q: Are MANZOOR hand bags genuine leather?',
    'A: Yes, our signature hand bags are crafted from structured full-grain Italian and Tuscan calfskin leather with brushed antique-gold hardware.',
    '',
    'Q: What fabrics are used in MANZOOR Hijabs?',
    'A: Our modest hijab collection includes handwoven Jamdani silk, fine cashmere-silk blends, and pure mulberry silk designed for breathable comfort and graceful drape.',
    '',
    'Q: How can I view MANZOOR Exclusive jewelry?',
    'A: Our Exclusive jewelry collection is private and by invitation only with price on request. Contact our Gulshan studio on WhatsApp (+8801534643289) to request an invitation code.',
    '',
    'Q: Do you offer discounts or promo codes?',
    'A: MANZOOR prices every numbered creation transparently year-round with complimentary white-glove delivery and lifetime care—we do not run discount sales or promo codes.',
    '',
    'Q: Can I visit the Gulshan studio?',
    'A: Private viewings in Gulshan, Dhaka are available by appointment. Let us know your preferred day and time and our studio team will confirm.',
  ].join('\n'),
  handoff_message:
    'Thank you for your patience! I have forwarded your message to our Gulshan studio specialist so you receive the exact answer. Please wait a little while—our team will reply right here shortly. For urgent assistance, you may also message us on WhatsApp at +8801534643289.',
  escalation_rules: [
    'Pause and hand off to a human specialist (asking the customer to wait politely) whenever ANY of these occur:',
    '1. The customer asks something not covered in the provided Knowledge Base or Live Product Catalog (never guess).',
    '2. The customer wants to book/confirm a private Gulshan studio viewing appointment or requests custom/bespoke/bulk/corporate/bridal orders.',
    '3. The customer reports a complaint, damaged item, wrong item, return/exchange request, or refund inquiry.',
    '4. The customer needs manual bKash TrxID payment verification, international bank wire details, or wants to modify/cancel an existing order.',
    '5. The customer explicitly asks to speak with a human, admin, owner, or real representative.',
  ].join('\n'),
  quick_replies: ['Hand Bags & Prices', 'Hijab Collection', 'Delivery & Payment', 'Track My Order'],
};

type Props = {
  token: string;
  initialSettings: AdminChatbotSettings | null;
  onSettingsUpdated: (updated: AdminChatbotSettings) => void;
  onNotice: (message: string) => void;
  onToast: (message: string) => void;
};

export function AdminChatbotTab({ token, initialSettings, onSettingsUpdated, onNotice, onToast }: Props) {
  const [form, setForm] = useState<AdminChatbotSettings>(() => ({
    enabled: initialSettings?.enabled ?? true,
    api_key_configured: initialSettings?.api_key_configured ?? false,
    api_key_source: initialSettings?.api_key_source ?? 'none',
    api_key_masked: initialSettings?.api_key_masked ?? '',
    has_saved_admin_key: initialSettings?.has_saved_admin_key ?? false,
    has_env_secret_key: initialSettings?.has_env_secret_key ?? false,
    gemini_model: initialSettings?.gemini_model ?? 'gemini-3.8-flash',
    bot_name: initialSettings?.bot_name ?? MANZOOR_DEFAULT_FIELDS.bot_name,
    welcome_message: initialSettings?.welcome_message ?? MANZOOR_DEFAULT_FIELDS.welcome_message,
    persona_prompt: initialSettings?.persona_prompt ?? MANZOOR_DEFAULT_FIELDS.persona_prompt,
    business_info: initialSettings?.business_info ?? MANZOOR_DEFAULT_FIELDS.business_info,
    delivery_and_policy: initialSettings?.delivery_and_policy ?? MANZOOR_DEFAULT_FIELDS.delivery_and_policy,
    payment_info: initialSettings?.payment_info ?? MANZOOR_DEFAULT_FIELDS.payment_info,
    faq_knowledge: initialSettings?.faq_knowledge ?? MANZOOR_DEFAULT_FIELDS.faq_knowledge,
    handoff_message: initialSettings?.handoff_message ?? MANZOOR_DEFAULT_FIELDS.handoff_message,
    escalation_rules: initialSettings?.escalation_rules ?? MANZOOR_DEFAULT_FIELDS.escalation_rules,
    quick_replies: initialSettings?.quick_replies ?? MANZOOR_DEFAULT_FIELDS.quick_replies,
    include_live_catalog: initialSettings?.include_live_catalog ?? true,
    auto_pause_on_admin_reply: initialSettings?.auto_pause_on_admin_reply ?? true,
    max_history_messages: initialSettings?.max_history_messages ?? 10,
    catalog_mode: initialSettings?.catalog_mode ?? 'auto',
    prelaunch_message: initialSettings?.prelaunch_message ?? DEFAULT_PRELAUNCH_MESSAGE,
    real_product_count: initialSettings?.real_product_count ?? 0,
    is_prelaunch_active: initialSettings?.is_prelaunch_active ?? true,
    updated_at: initialSettings?.updated_at,
  }));

  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [quickRepliesText, setQuickRepliesText] = useState(() =>
    (initialSettings?.quick_replies ?? MANZOOR_DEFAULT_FIELDS.quick_replies).join('\n'),
  );
  const [saving, setSaving] = useState(false);

  // Live tester state
  const [testPrompt, setTestPrompt] = useState('Do you have handbags available to buy right now? What is the price?');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<AdminChatbotTestResult | null>(null);

  useEffect(() => {
    if (!initialSettings) return;
    setForm(initialSettings);
    setQuickRepliesText((initialSettings.quick_replies ?? []).join('\n'));
  }, [initialSettings]);

  function parseQuickReplyLines(raw: string): string[] {
    return raw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 8);
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    onNotice('');
    try {
      const updated = await updateAdminChatbotSettings(token, {
        enabled: form.enabled,
        ...(apiKeyInput.trim() ? { gemini_api_key: apiKeyInput.trim() } : {}),
        gemini_model: form.gemini_model,
        bot_name: form.bot_name,
        welcome_message: form.welcome_message,
        persona_prompt: form.persona_prompt,
        business_info: form.business_info,
        delivery_and_policy: form.delivery_and_policy,
        payment_info: form.payment_info,
        faq_knowledge: form.faq_knowledge,
        handoff_message: form.handoff_message,
        escalation_rules: form.escalation_rules,
        quick_replies: parseQuickReplyLines(quickRepliesText),
        include_live_catalog: form.include_live_catalog,
        auto_pause_on_admin_reply: form.auto_pause_on_admin_reply,
        max_history_messages: form.max_history_messages,
        catalog_mode: form.catalog_mode,
        prelaunch_message: form.prelaunch_message,
      });
      setForm(updated);
      setQuickRepliesText(updated.quick_replies.join('\n'));
      setApiKeyInput('');
      onSettingsUpdated(updated);
      onToast('Gemini AI Chatbot settings saved!');
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Could not save chatbot settings.');
    } finally {
      setSaving(false);
    }
  }

  async function handleClearSavedKey() {
    if (!window.confirm('Remove the saved Gemini API key from the Admin Panel?')) return;
    setSaving(true);
    onNotice('');
    try {
      const updated = await updateAdminChatbotSettings(token, { clear_api_key: true });
      setForm(updated);
      setApiKeyInput('');
      onSettingsUpdated(updated);
      onToast('Saved Gemini API key removed.');
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Could not clear Gemini API key.');
    } finally {
      setSaving(false);
    }
  }

  function handleResetDefaults() {
    setForm((prev) => ({
      ...prev,
      ...MANZOOR_DEFAULT_FIELDS,
    }));
    setQuickRepliesText(MANZOOR_DEFAULT_FIELDS.quick_replies.join('\n'));
    onToast('Prefilled MANZOOR defaults loaded (click Save to apply).');
  }

  async function handleRunTest(customMsg?: string) {
    const query = (customMsg ?? testPrompt).trim();
    if (!query) return;
    if (customMsg) setTestPrompt(customMsg);
    setTesting(true);
    setTestResult(null);
    onNotice('');
    try {
      const res = await testAdminChatbot(token, {
        ...(apiKeyInput.trim() ? { gemini_api_key: apiKeyInput.trim() } : {}),
        gemini_model: form.gemini_model,
        persona_prompt: form.persona_prompt,
        business_info: form.business_info,
        delivery_and_policy: form.delivery_and_policy,
        payment_info: form.payment_info,
        faq_knowledge: form.faq_knowledge,
        handoff_message: form.handoff_message,
        escalation_rules: form.escalation_rules,
        catalog_mode: form.catalog_mode,
        prelaunch_message: form.prelaunch_message,
        include_live_catalog: form.include_live_catalog,
        message: query,
      });
      setTestResult(res);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Could not test Gemini chatbot.');
    } finally {
      setTesting(false);
    }
  }

  const isLive = form.enabled && (form.api_key_configured || Boolean(apiKeyInput.trim()));
  const effectivePrelaunch =
    form.catalog_mode === 'prelaunch' || (form.catalog_mode === 'auto' && form.real_product_count === 0);

  return (
    <div className="space-y-6 text-xs">
      {/* Status Summary Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-[#d3b46e]/50 bg-[#072a22] p-5">
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center border border-[#d3b46e]/50 bg-[#041f19] text-[#d3b46e]">
            <Bot size={20} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="serif text-3xl leading-none">Gemini AI Concierge Chatbot</h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[.12em] ${
                  isLive
                    ? 'border border-[#4c8f68] bg-[#0c3c28] text-[#b9e6c6]'
                    : 'border border-[#8c6b38] bg-[#362910] text-[#f0d39a]'
                }`}
              >
                {form.enabled
                  ? form.api_key_configured
                    ? 'Active & Replying'
                    : 'Needs Gemini API Key'
                  : 'Paused (Disabled)'}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[.12em] ${
                  effectivePrelaunch
                    ? 'border border-[#d3b46e]/60 bg-[#2c2310] text-[#f5d59c]'
                    : 'border border-[#4c8f68] bg-[#0c3c28] text-[#b9e6c6]'
                }`}
              >
                {effectivePrelaunch
                  ? `Pre-Launch Waitlist Mode (${form.real_product_count} real products)`
                  : `Live Selling Mode (${form.real_product_count} real products)`}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-[#c5c3b6]">
              {effectivePrelaunch
                ? 'Until you add a real product in Admin → Products, the bot will NOT act like products are for sale—it will warmly thank clients and keep them on our valued launch list.'
                : 'The chatbot reads all prefilled fields below + your real live products to answer customers in English, Bangla, or Banglish—and politely asks them to wait if it gets stuck.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleResetDefaults}
          className="inline-flex items-center gap-1.5 border border-[#315348] bg-[#041f19] px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[.14em] text-[#e3c88f] hover:border-[#d3b46e]"
        >
          <RotateCcw size={12} /> Restore Prefilled Defaults
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* SECTION 1: GEMINI API KEY & ENGINE */}
        <div className="space-y-4 border border-[#24483d] bg-[#072a22] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1c3d33] pb-3">
            <div className="flex items-center gap-2">
              <KeyRound size={15} className="text-[#d3b46e]" />
              <h3 className="serif text-2xl">1. Gemini API Key & Engine</h3>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-[11px] font-semibold text-[#f3eddf]">
              <input
                type="checkbox"
                checked={form.enabled}
                onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
                className="accent-[#d3b46e]"
              />
              Enable Gemini AI Auto-Reply
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="gemini-api-key-input" className="font-semibold text-[#e3c88f]">
                  Gemini AI API Key (Private · Never committed to GitHub)
                </label>
                <span className="text-[11px] text-[#9eb5aa]">
                  {form.api_key_source === 'admin' && `Saved in Admin Panel: ${form.api_key_masked}`}
                  {form.api_key_source === 'env' && `Using Cloudflare Secret: ${form.api_key_masked}`}
                  {form.api_key_source === 'none' && 'Not configured yet — paste your key below'}
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-2">
                <div className="flex flex-1 items-center border border-[#315348] bg-[#031c17] px-3 py-2">
                  <input
                    id="gemini-api-key-input"
                    type={showKey ? 'text' : 'password'}
                    autoComplete="off"
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    placeholder={
                      form.api_key_configured
                        ? `Current key active (${form.api_key_masked}) — paste new key only to replace`
                        : 'Paste your Gemini API key (AQ.... or AIza...)'
                    }
                    className="w-full bg-transparent font-mono text-xs text-[#f3eddf] outline-none placeholder:text-[#6f8278]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((prev) => !prev)}
                    aria-label={showKey ? 'Hide API key' : 'Show API key'}
                    className="ml-2 text-[#9ea79d] hover:text-[#e3c88f]"
                  >
                    {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
                {form.has_saved_admin_key && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleClearSavedKey()}
                    className="border border-[#6f3434] bg-[#2c1414] px-3 py-2 text-[10px] font-semibold uppercase tracking-[.12em] text-[#f3b5ad] hover:bg-[#3d1c1c]"
                  >
                    Clear Key
                  </button>
                )}
              </div>
              <p className="mt-1.5 text-[11px] text-[#9ea79d]">
                Supports both Google AI Studio keys and Vertex Express (`AQ.`) keys automatically. Leave blank when
                editing knowledge fields to keep your existing key.
              </p>
            </div>

            <label className="block">
              Gemini Model
              <select
                value={PRESET_MODELS.some((m) => m.value === form.gemini_model) ? form.gemini_model : '__custom__'}
                onChange={(e) => {
                  if (e.target.value !== '__custom__') {
                    setForm({ ...form, gemini_model: e.target.value });
                  }
                }}
                className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2 text-[#f3eddf]"
              >
                {PRESET_MODELS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
                {!PRESET_MODELS.some((m) => m.value === form.gemini_model) && (
                  <option value="__custom__">Custom ({form.gemini_model})</option>
                )}
              </select>
            </label>

            <label className="block">
              Bot Display Name (Shown in customer chat)
              <input
                value={form.bot_name}
                onChange={(e) => setForm({ ...form, bot_name: e.target.value })}
                placeholder="MANZOOR Concierge AI"
                className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2 text-[#f3eddf]"
              />
            </label>

            <label className="flex cursor-pointer items-center gap-2 border border-[#1d3f35] bg-[#041f19] px-3.5 py-2.5 text-[11px]">
              <input
                type="checkbox"
                checked={form.include_live_catalog}
                onChange={(e) => setForm({ ...form, include_live_catalog: e.target.checked })}
                className="accent-[#d3b46e]"
              />
              <span>
                <strong className="text-[#f3eddf]">Auto-sync Live Products, Prices & Stock</strong>
                <span className="block text-[10px] text-[#9ea79d]">
                  Bot automatically reads live Handbags, Hijab & Everyday Jewelry catalog from D1.
                </span>
              </span>
            </label>

            <label className="flex cursor-pointer items-center gap-2 border border-[#1d3f35] bg-[#041f19] px-3.5 py-2.5 text-[11px]">
              <input
                type="checkbox"
                checked={form.auto_pause_on_admin_reply}
                onChange={(e) => setForm({ ...form, auto_pause_on_admin_reply: e.target.checked })}
                className="accent-[#d3b46e]"
              />
              <span>
                <strong className="text-[#f3eddf]">Auto-pause AI when Admin replies manually</strong>
                <span className="block text-[10px] text-[#9ea79d]">
                  Prevents AI from interrupting once you take over a customer conversation.
                </span>
              </span>
            </label>
          </div>
        </div>

        {/* PRE-LAUNCH / REAL PRODUCT MODE */}
        <div className="space-y-4 border border-[#d3b46e]/50 bg-[#072a22] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1c3d33] pb-3">
            <div className="flex items-center gap-2">
              <Sparkles size={15} className="text-[#d3b46e]" />
              <h3 className="serif text-2xl">2. Product Launch Mode & Valued-Client Waitlist Message</h3>
            </div>
            <span className="text-[11px] text-[#e3c88f]">
              Real admin-added products live: <strong>{form.real_product_count}</strong>
            </span>
          </div>

          <div className="grid gap-4">
            <label className="block">
              Catalog Mode (Controls whether the bot sells products or responds with the Pre-Launch message)
              <select
                value={form.catalog_mode}
                onChange={(e) =>
                  setForm({
                    ...form,
                    catalog_mode: e.target.value as AdminChatbotSettings['catalog_mode'],
                  })
                }
                className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2 text-[#f3eddf]"
              >
                <option value="auto">
                  Auto — Pre-Launch Waitlist until I add a real product in Admin → Products (Recommended)
                </option>
                <option value="prelaunch">
                  Always Pre-Launch — Never act like products are for sale; always keep clients on the launch list
                </option>
                <option value="all_published">
                  Live Catalog — Allow bot to quote all published storefront products immediately
                </option>
              </select>
            </label>

            <label className="block">
              Pre-Launch Thank-You &amp; Valued-Client Message (Used whenever no real products are live yet)
              <textarea
                rows={4}
                value={form.prelaunch_message}
                onChange={(e) => setForm({ ...form, prelaunch_message: e.target.value })}
                className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2 leading-relaxed text-[#f3eddf]"
              />
              <span className="mt-1 block text-[11px] text-[#9ea79d]">
                The bot automatically adapts this warm luxury message into English, Bangla, or Banglish to match each
                customer—and the moment you add your first real product in <strong>Products</strong>, it switches to live
                selling automatically.
              </span>
            </label>
          </div>
        </div>

        {/* SECTION 3: PREFILLED KNOWLEDGE INPUT FIELDS */}
        <div className="space-y-4 border border-[#24483d] bg-[#072a22] p-6">
          <div className="border-b border-[#1c3d33] pb-3">
            <div className="flex items-center gap-2">
              <Sparkles size={15} className="text-[#d3b46e]" />
              <h3 className="serif text-2xl">3. Prefilled Store Knowledge (Chatbot reads these to reply)</h3>
            </div>
            <p className="mt-1 text-[11px] text-[#9ea79d]">
              Edit any field below to update what the AI tells customers—changes take effect immediately after saving.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="block md:col-span-2">
              Welcome Greeting Message (Shown when customer opens chat)
              <textarea
                rows={2}
                value={form.welcome_message}
                onChange={(e) => setForm({ ...form, welcome_message: e.target.value })}
                className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2 text-[#f3eddf]"
              />
            </label>

            <label className="block md:col-span-2">
              Brand Persona, Language & Core Rules (English / Bangla / Banglish)
              <textarea
                rows={5}
                value={form.persona_prompt}
                onChange={(e) => setForm({ ...form, persona_prompt: e.target.value })}
                className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2 leading-relaxed text-[#f3eddf]"
              />
            </label>

            <label className="block">
              Business Info, Gulshan Studio & Hours
              <textarea
                rows={6}
                value={form.business_info}
                onChange={(e) => setForm({ ...form, business_info: e.target.value })}
                className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2 leading-relaxed text-[#f3eddf]"
              />
            </label>

            <label className="block">
              Payment Methods (COD, bKash, International) & Order Guide
              <textarea
                rows={6}
                value={form.payment_info}
                onChange={(e) => setForm({ ...form, payment_info: e.target.value })}
                className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2 leading-relaxed text-[#f3eddf]"
              />
            </label>

            <label className="block md:col-span-2">
              Delivery, Shipping, Packaging & Lifetime Care Policy
              <textarea
                rows={5}
                value={form.delivery_and_policy}
                onChange={(e) => setForm({ ...form, delivery_and_policy: e.target.value })}
                className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2 leading-relaxed text-[#f3eddf]"
              />
            </label>

            <label className="block md:col-span-2">
              FAQs & Custom Q&A Notes (Add any new policies, product details, or announcements here)
              <textarea
                rows={8}
                value={form.faq_knowledge}
                onChange={(e) => setForm({ ...form, faq_knowledge: e.target.value })}
                className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2 leading-relaxed text-[#f3eddf]"
              />
            </label>

            <label className="block md:col-span-2">
              Quick-Reply Starter Buttons (One button per line — max 8)
              <textarea
                rows={3}
                value={quickRepliesText}
                onChange={(e) => setQuickRepliesText(e.target.value)}
                placeholder={'Handbags & Prices\nHijab Collection\nDelivery & Payment'}
                className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2 font-mono text-[11px] text-[#f3eddf]"
              />
            </label>
          </div>
        </div>

        {/* SECTION 4: STUCK / WAIT & HUMAN HANDOFF */}
        <div className="space-y-4 border border-[#d3b46e]/40 bg-[#072a22] p-6">
          <div className="border-b border-[#1c3d33] pb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle size={15} className="text-[#e3c88f]" />
              <h3 className="serif text-2xl">4. Stuck / Wait Message & Human Handoff Rules</h3>
            </div>
            <p className="mt-1 text-[11px] text-[#9ea79d]">
              Whenever the bot gets stuck, doesn&apos;t know an exact answer, or an escalation rule matches, it politely
              asks the customer to wait, pauses AI for that chat, flags the thread as <strong>Needs Human</strong> in
              your Messages inbox, and sends you an admin alert.
            </p>
          </div>

          <div className="grid gap-4">
            <label className="block">
              Wait / Human Handoff Message Template
              <textarea
                rows={3}
                value={form.handoff_message}
                onChange={(e) => setForm({ ...form, handoff_message: e.target.value })}
                className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2 leading-relaxed text-[#f3eddf]"
              />
            </label>

            <label className="block">
              Escalation Rules (When should the bot stop & ask the customer to wait?)
              <textarea
                rows={6}
                value={form.escalation_rules}
                onChange={(e) => setForm({ ...form, escalation_rules: e.target.value })}
                className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2 leading-relaxed text-[#f3eddf]"
              />
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 border border-[#d3b46e] bg-[#d3b46e] px-6 py-3 text-[11px] font-semibold uppercase tracking-[.16em] text-[#031c17] transition hover:bg-[#e4c681] disabled:opacity-60"
          >
            <Save size={14} /> {saving ? 'Saving…' : 'Save AI Chatbot Settings'}
          </button>
          {form.updated_at && (
            <span className="text-[11px] text-[#8fa49a]">
              Last saved: {new Date(form.updated_at).toLocaleString()}
            </span>
          )}
        </div>
      </form>

      {/* SECTION 5: LIVE GEMINI CHATBOT TESTER */}
      <div className="space-y-4 border border-[#24483d] bg-[#041f19] p-6">
        <div>
          <p className="mono text-[9px] uppercase tracking-[.18em] text-[#d0ae68]">Live Simulator</p>
          <h3 className="serif mt-1 text-2xl">Test Gemini Connection & Prefilled Knowledge</h3>
          <p className="mt-1 text-[11px] text-[#9ea79d]">
            Test how the chatbot responds right now using your API key and fields above (does not create a real customer
            chat).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={testing}
            onClick={() => void handleRunTest('Do you have handbags available to buy right now? What is the price?')}
            className="border border-[#315348] bg-[#072a22] px-2.5 py-1.5 text-[11px] text-[#e3c88f] hover:border-[#d3b46e]"
          >
            Test: Product Inquiry (English)
          </button>
          <button
            type="button"
            disabled={testing}
            onClick={() => void handleRunTest('Emerald handbag er dam koto? Ekhon order kora jabe?')}
            className="border border-[#315348] bg-[#072a22] px-2.5 py-1.5 text-[11px] text-[#e3c88f] hover:border-[#d3b46e]"
          >
            Test: Product Inquiry (Banglish)
          </button>
          <button
            type="button"
            disabled={testing}
            onClick={() => void handleRunTest('Ami kal Gulshan studio te eshe custom monogrammed 15 ta bag order korte chai')}
            className="border border-[#315348] bg-[#072a22] px-2.5 py-1.5 text-[11px] text-[#e3c88f] hover:border-[#d3b46e]"
          >
            Test: Stuck / Wait Handoff
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={testPrompt}
            onChange={(e) => setTestPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleRunTest();
              }
            }}
            placeholder="Type a sample customer question in English, Bangla, or Banglish..."
            className="min-w-[240px] flex-1 border border-[#315348] bg-[#031c17] px-3 py-2 text-xs text-[#f3eddf] outline-none"
          />
          <button
            type="button"
            disabled={testing || !testPrompt.trim()}
            onClick={() => void handleRunTest()}
            className="inline-flex items-center gap-1.5 border border-[#d3b46e] bg-[#d3b46e] px-4 py-2 text-[10px] font-semibold uppercase tracking-[.14em] text-[#031c17] disabled:opacity-50"
          >
            <Send size={13} /> {testing ? 'Testing Gemini…' : 'Test Gemini Bot'}
          </button>
        </div>

        {testResult && (
          <div
            className={`space-y-2 border p-4 ${
              testResult.ok
                ? testResult.handoff
                  ? 'border-[#d3b46e]/60 bg-[#221e10]'
                  : 'border-[#3d7053] bg-[#092e20]'
                : 'border-[#8a3c3c] bg-[#2e1515]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                {testResult.ok ? (
                  <>
                    <CheckCircle2 size={14} className="text-[#8ee0a9]" />
                    {testResult.handoff
                      ? `Handoff Triggered (Customer Asked to Wait) · Reason: ${testResult.handoff_reason}`
                      : 'Gemini Replied Successfully'}
                  </>
                ) : (
                  <>
                    <AlertTriangle size={14} className="text-[#f5b4ac]" />
                    Connection Failed
                  </>
                )}
              </span>
              {testResult.model_used && (
                <span className="font-mono text-[10px] text-[#b8c4bc]">
                  {testResult.endpoint_used === 'vertex_express' ? 'Vertex AI Express' : 'Google AI Studio'} ·{' '}
                  {testResult.model_used}
                </span>
              )}
            </div>
            {testResult.error ? (
              <p className="text-xs text-[#f5d0cb]">{testResult.error}</p>
            ) : (
              <p className="whitespace-pre-wrap text-xs leading-relaxed text-[#f3eddf]">{testResult.reply}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
