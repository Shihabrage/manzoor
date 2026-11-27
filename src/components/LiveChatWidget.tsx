import { MessageCircle, Phone, RefreshCw, Send, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { getCustomerMessages, sendCustomerMessage, type ChatMessage } from '@/lib/store-api';

const PHONE_KEY = 'manzoor_chat_phone_v1';
const NAME_KEY = 'manzoor_chat_name_v1';

export function LiveChatWidget() {
  const [open, setOpen] = useState(false);
  const [phoneInput, setPhoneInput] = useState(() => localStorage.getItem(PHONE_KEY) || '');
  const [nameInput, setNameInput] = useState(() => localStorage.getItem(NAME_KEY) || '');
  const [activePhone, setActivePhone] = useState(() => localStorage.getItem(PHONE_KEY) || '');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  const loadHistory = useCallback(async (phone: string, silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await getCustomerMessages(phone);
      setActivePhone(res.phone);
      setPhoneInput(res.phone);
      setMessages(res.messages);
      localStorage.setItem(PHONE_KEY, res.phone);
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? err.message : 'Could not load messages.');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open && activePhone) {
      void loadHistory(activePhone);
    }
  }, [open, activePhone, loadHistory]);

  // Poll every 12s while open so admin replies show up live
  useEffect(() => {
    if (!open || !activePhone) return;
    const id = setInterval(() => {
      void loadHistory(activePhone, true);
    }, 12000);
    return () => clearInterval(id);
  }, [open, activePhone, loadHistory]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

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

  async function handleSend(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim() || !activePhone) return;
    setSending(true);
    setError('');
    try {
      const saved = await sendCustomerMessage({
        phone: activePhone,
        customer_name: nameInput.trim(),
        message: draft.trim(),
      });
      setMessages((prev) => [...prev, saved]);
      setDraft('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setSending(false);
    }
  }

  function switchNumber() {
    setActivePhone('');
    setMessages([]);
    setError('');
    localStorage.removeItem(PHONE_KEY);
  }

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open && (
        <div
          className="mb-3 flex h-[470px] w-[min(92vw,370px)] flex-col overflow-hidden border border-[#d3b46e]/60 bg-[#05241d] text-[#f3eddf] shadow-2xl"
          role="dialog"
          aria-label="MANZOOR Live Messages"
        >
          <div className="flex items-center justify-between border-b border-[#24483d] bg-[#031c17] px-4 py-3.5">
            <div>
              <p className="serif text-lg leading-none text-[#f3eddf]">MANZOOR Concierge</p>
              <p className="mt-1 text-[10px] text-[#c5c3b6]">
                {activePhone ? `Chatting as ${activePhone}` : 'Enter your phone to load past messages'}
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
                <p className="mono text-[9px] uppercase tracking-[.16em] text-[#d0ae68]">Direct Support · সরাসরি বার্তা</p>
                <h3 className="serif mt-1.5 text-2xl">Start or resume a conversation</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#b8b8ac]">
                  Enter your mobile number to load any previous messages and chat directly with the MANZOOR team.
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
                {loading ? 'Loading messages…' : 'Load / Start Chat'}
              </button>
            </form>
          ) : (
            <>
              <div className="flex items-center justify-between border-b border-[#1d3f35] bg-[#082f26] px-4 py-1.5 text-[10px] text-[#b8b8ac]">
                <span>History for {activePhone}</span>
                <button type="button" onClick={switchNumber} className="text-[#d0ae68] underline hover:text-[#f1e7d2]">
                  Change number
                </button>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
                {loading && messages.length === 0 ? (
                  <p className="text-center text-xs text-[#9ea79d]">Loading your messages…</p>
                ) : messages.length === 0 ? (
                  <div className="rounded-sm border border-[#24483d] bg-[#082f26] p-3.5 text-xs leading-relaxed text-[#c5c3b6]">
                    Assalamu Alaikum! Welcome to MANZOOR Concierge. Ask us anything about products, sizing, delivery, or your order.
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isCustomer = msg.sender === 'customer';
                    return (
                      <div key={msg.id} className={`flex flex-col ${isCustomer ? 'items-end' : 'items-start'}`}>
                        <div
                          className={`max-w-[82%] px-3.5 py-2.5 text-xs leading-relaxed ${
                            isCustomer
                              ? 'bg-[#d3b46e] text-[#031c17]'
                              : 'border border-[#315348] bg-[#0a3329] text-[#f3eddf]'
                          }`}
                        >
                          {!isCustomer && (
                            <p className="mb-1 text-[9px] font-semibold uppercase tracking-[.14em] text-[#d0ae68]">
                              MANZOOR Team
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
                <div ref={endRef} />
              </div>

              {error && <p className="bg-[#3b1c1c] px-4 py-1.5 text-[11px] text-[#f5d0cb]">{error}</p>}

              <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-[#24483d] bg-[#031c17] p-3">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a message..."
                  maxLength={2000}
                  className="flex-1 bg-transparent px-2 py-1.5 text-xs text-[#f3eddf] outline-none placeholder:text-[#7c8f85]"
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
