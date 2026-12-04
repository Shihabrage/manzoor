import { Headphones, MessageCircle, Phone, RefreshCw, Send, Sparkles, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  formatWhatsAppUrl,
  getChatbotConfig,
  getCustomerMessages,
  sendCustomerMessage,
  type ChatMessage,
  type PublicChatbotConfig,
} from '@/lib/store-api';
import { useStore } from '@/lib/store-context';

const PHONE_KEY = 'manzoor_chat_phone_v1';
const NAME_KEY = 'manzoor_chat_name_v1';
const SESSION_KEY = 'manzoor_chat_session_v1';

const DEFAULT_CONFIG: PublicChatbotConfig = {
  enabled: true,
  ai_available: false,
  bot_name: 'MANZOOR Concierge AI',
  welcome_message:
    'Assalamu Alaikum! Welcome to MANZOOR Concierge. Ask us anything about products, sizing, delivery, or your order.',
  quick_replies: ['Handbags & Prices', 'Hijab Collection', 'Everyday Jewelry', 'Delivery & Payment', 'Track My Order'],
};

function getOrCreateSessionToken(): string {
  try {
    const existing = localStorage.getItem(SESSION_KEY);
    if (existing && /^[a-zA-Z0-9_-]{16,80}$/.test(existing)) return existing;
    const bytes = new Uint8Array(18);
    crypto.getRandomValues(bytes);
    const created = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(SESSION_KEY, created);
    return created;
  } catch {
    return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
  }
}

export function LiveChatWidget() {
  const { brand } = useStore();
  const [open, setOpen] = useState(false);
  const [sessionToken] = useState<string>(() => getOrCreateSessionToken());
  const [phoneInput, setPhoneInput] = useState(() => localStorage.getItem(PHONE_KEY) || '');
  const [nameInput, setNameInput] = useState(() => localStorage.getItem(NAME_KEY) || '');
  const [activePhone, setActivePhone] = useState(() => localStorage.getItem(PHONE_KEY) || '');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [botConfig, setBotConfig] = useState<PublicChatbotConfig>(DEFAULT_CONFIG);
  const [waitingForHuman, setWaitingForHuman] = useState(false);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void getChatbotConfig()
      .then((cfg) => {
        if (!cancelled) setBotConfig(cfg);
      })
      .catch(() => {
        // fallback to defaults
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const loadHistory = useCallback(
    async (phone: string, silent = false) => {
      if (!silent) setLoading(true);
      setError('');
      try {
        const res = await getCustomerMessages(phone, sessionToken);
        setActivePhone(res.phone);
        setPhoneInput(res.phone);
        setMessages(res.messages);
        if (res.thread_state) {
          setWaitingForHuman(Boolean(res.thread_state.needs_human || res.thread_state.ai_paused));
        }
        localStorage.setItem(PHONE_KEY, res.phone);
      } catch (err) {
        if (!silent) {
          setError(err instanceof Error ? err.message : 'Could not load messages.');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [sessionToken],
  );

  useEffect(() => {
    if (open && activePhone) {
      void loadHistory(activePhone);
    }
  }, [open, activePhone, loadHistory]);

  // Poll every 10s while open so human admin replies show up live
  useEffect(() => {
    if (!open || !activePhone) return;
    const id = setInterval(() => {
      void loadHistory(activePhone, true);
    }, 10000);
    return () => clearInterval(id);
  }, [open, activePhone, loadHistory]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open, sending]);

  async function handleConnectPhone(event: FormEvent) {
    event.preventDefault();
    const cleaned = phoneInput.trim();
    if (!cleaned) {
      setError('Please enter your phone number (e.g. 017XXXXXXXX).');
      return;
    }
    if (nameInput.trim()) {
      localStorage.setItem(NAME_KEY, nameInput.trim());
    }
    await loadHistory(cleaned);
  }

  async function sendTextMessage(text: string, requestHuman = false) {
    const cleaned = text.trim();
    if ((!cleaned && !requestHuman) || !activePhone || sending) return;

    const optimisticId = -Date.now();
    const displayText = cleaned || 'I would like to speak with a MANZOOR human team member.';
    const optimisticMsg: ChatMessage = {
      id: optimisticId,
      phone: activePhone,
      customer_name: nameInput.trim(),
      sender: 'customer',
      message: displayText,
      created_at: new Date().toISOString(),
    };

    setSending(true);
    setError('');
    setDraft('');
    setMessages((prev) => [...prev, optimisticMsg]);

    try {
      const res = await sendCustomerMessage({
        phone: activePhone,
        customer_name: nameInput.trim(),
        message: displayText,
        session_token: sessionToken,
        request_human: requestHuman,
      });

      const savedCustomerMsg: ChatMessage = {
        id: res.id,
        phone: res.phone,
        customer_name: res.customer_name,
        sender: res.sender,
        message: res.message,
        is_ai: res.is_ai,
        needs_human: res.needs_human,
        created_at: res.created_at,
      };

      setMessages((prev) => {
        const replaced = prev.map((m) => (m.id === optimisticId ? savedCustomerMsg : m));
        if (res.reply) {
          return [...replaced, res.reply];
        }
        return replaced;
      });

      if (res.handoff || res.ai_paused) {
        setWaitingForHuman(true);
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticId));
      setDraft(cleaned);
      setError(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setSending(false);
    }
  }

  async function handleSend(event: FormEvent) {
    event.preventDefault();
    await sendTextMessage(draft);
  }

  function switchNumber() {
    setActivePhone('');
    setMessages([]);
    setWaitingForHuman(false);
    setError('');
    localStorage.removeItem(PHONE_KEY);
  }

  const whatsappFallback = formatWhatsAppUrl(
    brand.whatsapp_number || brand.contact_phone || '+8801534643289',
    `Assalamu Alaikum MANZOOR, I was chatting on manzoorbd.com (${activePhone}) and need assistance.`,
  );

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open && (
        <div
          className="mb-3 flex h-[500px] w-[min(92vw,380px)] flex-col overflow-hidden border border-[#d3b46e]/60 bg-[#05241d] text-[#f3eddf] shadow-2xl"
          role="dialog"
          aria-label="MANZOOR Concierge Messages"
        >
          <div className="flex items-center justify-between border-b border-[#24483d] bg-[#031c17] px-4 py-3.5">
            <div>
              <div className="flex items-center gap-1.5">
                <p className="serif text-lg leading-none text-[#f3eddf]">MANZOOR Client Care</p>
                {botConfig.ai_available && !waitingForHuman && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#d3b46e]/40 bg-[#0d372c] px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[.12em] text-[#e3c88f]">
                    <Sparkles size={9} /> AI
                  </span>
                )}
              </div>
              <p className="mt-1 text-[10px] text-[#c5c3b6]">
                {activePhone
                  ? waitingForHuman
                    ? 'Connected to Gulshan Studio Team · Please wait'
                    : botConfig.ai_available
                      ? `${botConfig.bot_name} · Instant reply`
                      : `Private session · ${activePhone}`
                  : 'Direct Gulshan Studio Support'}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {activePhone && (
                <button
                  type="button"
                  onClick={() => void loadHistory(activePhone)}
                  aria-label="Refresh messages"
                  className="grid h-8 w-8 place-items-center rounded-full border border-[#315348] text-[#d0ae68] hover:border-[#d3b46e]"
                >
                  <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="grid h-8 w-8 place-items-center rounded-full border border-[#315348] text-[#e3c88f] hover:border-[#d3b46e]"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {!activePhone ? (
            <form onSubmit={handleConnectPhone} className="flex flex-1 flex-col justify-center gap-4 p-5">
              <div>
                <p className="mono text-[9px] uppercase tracking-[.18em] text-[#d0ae68]">
                  {botConfig.ai_available ? 'Instant AI Concierge · সরাসরি বার্তা' : 'Direct Support · সরাসরি বার্তা'}
                </p>
                <h3 className="serif mt-1.5 text-2xl">Speak with our Gulshan Studio</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#b8b8ac]">
                  Enter your mobile number to get instant answers about handbags, hijabs, jewelry, delivery, or your order.
                </p>
              </div>

              <label className="text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
                Mobile Number *
                <div className="mt-1.5 flex items-center gap-2 border border-[#315348] bg-[#031c17] px-3 py-2">
                  <Phone size={14} className="text-[#d0ae68]" />
                  <input
                    required
                    type="tel"
                    placeholder="017XXXXXXXX"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    className="w-full bg-transparent text-xs text-[#f3eddf] outline-none placeholder:text-[#6f8278]"
                  />
                </div>
              </label>

              <label className="text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
                Your Name (optional)
                <input
                  type="text"
                  placeholder="Ayesha Rahman"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="mt-1.5 w-full border border-[#315348] bg-[#031c17] px-3 py-2 text-xs text-[#f3eddf] outline-none placeholder:text-[#6f8278]"
                />
              </label>

              {error && <p className="text-xs text-[#f0a69b]">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="border border-[#d3b46e] bg-[#d3b46e] px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[.16em] text-[#031c17] transition hover:bg-[#e2c47f] disabled:opacity-60"
              >
                {loading ? 'Connecting…' : 'Start Private Chat'}
              </button>
            </form>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2 border-b border-[#1d3f35] bg-[#082f26] px-4 py-1.5 text-[10px] text-[#b8b8ac]">
                <span className="truncate">Session · {activePhone}</span>
                <div className="flex shrink-0 items-center gap-2.5">
                  {botConfig.ai_available && !waitingForHuman && (
                    <button
                      type="button"
                      disabled={sending}
                      onClick={() => void sendTextMessage('', true)}
                      className="inline-flex items-center gap-1 text-[#e3c88f] hover:text-[#fff2d4] disabled:opacity-50"
                    >
                      <Headphones size={11} /> Talk to Human
                    </button>
                  )}
                  <button type="button" onClick={switchNumber} className="text-[#d0ae68] underline hover:text-[#f1e7d2]">
                    Change
                  </button>
                </div>
              </div>

              {waitingForHuman && (
                <div className="flex items-center justify-between gap-2 border-b border-[#d3b46e]/30 bg-[#1a3126] px-3.5 py-2 text-[10px] text-[#f1e7d2]">
                  <span>Gulshan specialist notified — please wait for our team reply.</span>
                  {whatsappFallback && (
                    <a
                      href={whatsappFallback}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 font-semibold text-[#d3b46e] underline"
                    >
                      WhatsApp
                    </a>
                  )}
                </div>
              )}

              <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
                {loading && messages.length === 0 ? (
                  <p className="text-center text-xs text-[#9ea79d]">Loading your messages…</p>
                ) : messages.length === 0 ? (
                  <div className="space-y-3">
                    <div className="rounded-sm border border-[#24483d] bg-[#082f26] p-3.5 text-xs leading-relaxed text-[#d7d3c6]">
                      <p className="mb-1 flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[.14em] text-[#d0ae68]">
                        {botConfig.ai_available && <Sparkles size={10} />}
                        {botConfig.ai_available ? botConfig.bot_name : 'MANZOOR Team'}
                      </p>
                      <p className="whitespace-pre-wrap">{botConfig.welcome_message}</p>
                    </div>
                    {botConfig.quick_replies.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {botConfig.quick_replies.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            disabled={sending}
                            onClick={() => void sendTextMessage(chip)}
                            className="border border-[#315348] bg-[#041f19] px-2.5 py-1.5 text-[11px] text-[#e3c88f] transition hover:border-[#d3b46e] hover:bg-[#0b342a] disabled:opacity-50"
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isCustomer = msg.sender === 'customer';
                    const isAi = !isCustomer && Boolean(msg.is_ai);
                    return (
                      <div key={msg.id} className={`flex flex-col ${isCustomer ? 'items-end' : 'items-start'}`}>
                        <div
                          className={`max-w-[84%] px-3.5 py-2.5 text-xs leading-relaxed ${
                            isCustomer
                              ? 'bg-[#d3b46e] text-[#031c17]'
                              : 'border border-[#315348] bg-[#0a3329] text-[#f3eddf]'
                          }`}
                        >
                          {!isCustomer && (
                            <p className="mb-1 flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[.14em] text-[#d0ae68]">
                              {isAi && <Sparkles size={10} />}
                              {isAi ? msg.customer_name || botConfig.bot_name : 'MANZOOR Team'}
                            </p>
                          )}
                          <p className="whitespace-pre-wrap break-words">{msg.message}</p>
                        </div>
                        <span className="mt-1 text-[9px] text-[#8a9990]">
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    );
                  })
                )}

                {sending && botConfig.ai_available && !waitingForHuman && (
                  <div className="flex flex-col items-start">
                    <div className="border border-[#315348] bg-[#0a3329] px-3.5 py-2.5 text-xs text-[#c5c3b6]">
                      <p className="mb-1 flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[.14em] text-[#d0ae68]">
                        <Sparkles size={10} className="animate-pulse" />
                        {botConfig.bot_name}
                      </p>
                      <p className="animate-pulse text-[11px] text-[#9eb2a8]">Typing reply…</p>
                    </div>
                  </div>
                )}

                <div ref={endRef} />
              </div>

              {error && <p className="bg-[#3b1c1c] px-4 py-1.5 text-[11px] text-[#f5d0cb]">{error}</p>}

              <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-[#24483d] bg-[#031c17] p-3">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a message in English or Bangla..."
                  maxLength={2000}
                  disabled={sending}
                  className="flex-1 bg-transparent px-2 py-1.5 text-xs text-[#f3eddf] outline-none placeholder:text-[#7c8f85] disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  aria-label="Send message"
                  className="grid h-9 w-9 shrink-0 place-items-center bg-[#d3b46e] text-[#031c17] transition hover:bg-[#e2c47f] disabled:opacity-40"
                >
                  <Send size={15} />
                </button>
              </form>
            </>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="ml-auto flex items-center gap-2.5 rounded-full border border-[#d3b46e] bg-[#031c17] px-4 py-3 text-[10px] font-semibold uppercase tracking-[.16em] text-[#f1e7d2] shadow-2xl transition hover:bg-[#0c3a2f]"
        aria-label="Open MANZOOR message chat"
      >
        <MessageCircle size={18} className="text-[#d3b46e]" />
        <span>Message Us</span>
      </button>
    </div>
  );
}
