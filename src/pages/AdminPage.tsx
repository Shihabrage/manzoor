import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Bell,
  Bot,
  Copy,
  FolderTree,
  Inbox,
  LineChart,
  Lock,
  LogOut,
  MessageSquare,
  Package,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Send,
  Settings,
  ShoppingCart,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { AdminChatbotTab } from '@/components/AdminChatbotTab';
import { AdminContactsTab } from '@/components/AdminContactsTab';
import { AdminImageManager } from '@/components/AdminImageManager';
import { markAdminBrowser } from '@/lib/analytics';
import {
  createAdminCategory,
  createAdminProduct,
  deleteAdminCategory,
  deleteAdminProduct,
  formatBDT,
  formatWhatsAppUrl,
  getAdminBrand,
  getAdminCategories,
  getAdminChatbotSettings,
  getAdminContacts,
  getAdminExclusiveSettings,
  getAdminInquiries,
  getAdminLeads,
  getAdminMessageThreads,
  getAdminNotificationStatus,
  getAdminOrders,
  getAdminProducts,
  getAdminStats,
  getAdminThreadMessages,
  resolveMediaUrl,
  sendAdminReply,
  sendAdminTestNotification,
  updateAdminBrand,
  updateAdminCategory,
  updateAdminExclusiveSettings,
  updateAdminInquiry,
  updateAdminOrder,
  updateAdminProduct,
  updateAdminThreadState,
  verifyAdminToken,
  type AdminChatbotSettings,
  type AdminChatThread,
  type AdminExclusiveSettings,
  type AdminInquiryRecord,
  type AdminNotificationStatus,
  type AdminStats,
  type BrandContent,
  type Category,
  type ChatMessage,
  type ChatThreadState,
  type OrderRecord,
  type Product,
} from '@/lib/store-api';
import { useStore } from '@/lib/store-context';

const AdminAnalyticsTab = lazy(() => import('@/components/AdminAnalyticsTab'));

type Tab = 'stats' | 'analytics' | 'orders' | 'contacts' | 'products' | 'categories' | 'messages' | 'chatbot' | 'brand' | 'inquiries';
const TOKEN_STORAGE_KEY = 'manzoor_admin_token_v1';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function AdminPage() {
  const { navigate, brand, refreshCatalog, showToast } = useStore();
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_STORAGE_KEY) || '');
  const [tokenInput, setTokenInput] = useState('');
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');
  const [tab, setTab] = useState<Tab>('stats');

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [pendingLeadsCount, setPendingLeadsCount] = useState(0);
  const [contactsCount, setContactsCount] = useState(0);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [threads, setThreads] = useState<AdminChatThread[]>([]);
  const [activeThreadPhone, setActiveThreadPhone] = useState('');
  const [threadMessages, setThreadMessages] = useState<ChatMessage[]>([]);
  const [activeThreadState, setActiveThreadState] = useState<ChatThreadState>({ ai_paused: false, needs_human: false });
  const [replyDraft, setReplyDraft] = useState('');
  const [chatbotSettings, setChatbotSettings] = useState<AdminChatbotSettings | null>(null);
  const [inquiries, setInquiries] = useState<AdminInquiryRecord[]>([]);
  const [brandForm, setBrandForm] = useState<BrandContent>(brand);
  const [notifStatus, setNotifStatus] = useState<AdminNotificationStatus | null>(null);
  const [exclusiveSettings, setExclusiveSettings] = useState<AdminExclusiveSettings | null>(null);
  const [exclusiveCodeDraft, setExclusiveCodeDraft] = useState('');
  const [savingExclusiveCode, setSavingExclusiveCode] = useState(false);
  const [testingNotif, setTestingNotif] = useState(false);
  const [newOrderAlert, setNewOrderAlert] = useState<OrderRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const knownOrderIdsRef = useRef<Set<number> | null>(null);
  const productFormRef = useRef<HTMLFormElement | null>(null);
  const categoryFormRef = useRef<HTMLFormElement | null>(null);

  // Product editor state
  const [editingProductSlug, setEditingProductSlug] = useState<string | null>(null);
  const [productCategoryFilter, setProductCategoryFilter] = useState<string>('all');
  const [productForm, setProductForm] = useState({
    name: '',
    slug: '',
    sku: '',
    category_slug: '',
    subtitle: '',
    description: '',
    material: '',
    dimensions: '',
    price: 12500,
    stock: 10,
    image: '',
    gallery: [] as string[],
    image_alt: '',
    is_featured: false,
    is_published: true,
    sort_order: 0,
  });

  // Category editor state
  const [editingCategorySlug, setEditingCategorySlug] = useState<string | null>(null);
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    slug: '',
    number: '05',
    note: '',
    description: '',
    image: '',
    image_alt: '',
    sort_order: 5,
    is_published: true,
  });

  useEffect(() => {
    setBrandForm(brand);
  }, [brand]);

  const loadAll = useCallback(async (adminToken: string) => {
    setBusy(true);
    try {
      const [st, ord, prod, cat, thr, inq, adminBrand, nStatus, botCfg, pendingLeads, contactsRes, exclCfg] = await Promise.all([
        getAdminStats(adminToken),
        getAdminOrders(adminToken),
        getAdminProducts(adminToken),
        getAdminCategories(adminToken),
        getAdminMessageThreads(adminToken),
        getAdminInquiries(adminToken),
        getAdminBrand(adminToken),
        getAdminNotificationStatus(adminToken).catch(() => null),
        getAdminChatbotSettings(adminToken).catch(() => null),
        getAdminLeads(adminToken, { status: 'Pending' }).catch(() => []),
        getAdminContacts(adminToken, { page: 1, limit: 10 }).catch(() => null),
        getAdminExclusiveSettings(adminToken).catch(() => null),
      ]);
      setStats(st);
      setPendingLeadsCount(pendingLeads.length);
      setContactsCount(contactsRes?.counts.all ?? 0);
      setOrders(ord);
      if (knownOrderIdsRef.current === null) {
        knownOrderIdsRef.current = new Set(ord.map((o) => o.id));
      } else {
        for (const o of ord) knownOrderIdsRef.current.add(o.id);
      }
      setProducts(prod);
      setCategories(cat);
      setThreads(thr);
      setInquiries(inq);
      setBrandForm(adminBrand);
      if (nStatus) setNotifStatus(nStatus);
      if (botCfg) setChatbotSettings(botCfg);
      if (exclCfg) setExclusiveSettings(exclCfg);
      markAdminBrowser(true);
      setAuthReady(true);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Admin authentication failed.');
      setAuthReady(false);
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
      setToken('');
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      void loadAll(token);
    }
  }, [token, loadAll]);

  // Live 15-second order & chat polling so admin gets instant new-order alerts and chat updates
  useEffect(() => {
    if (!authReady || !token) return;
    const timer = window.setInterval(async () => {
      try {
        const [freshOrders, freshStats, freshThreads] = await Promise.all([
          getAdminOrders(token),
          getAdminStats(token),
          getAdminMessageThreads(token),
        ]);
        setOrders(freshOrders);
        setStats(freshStats);
        setThreads(freshThreads);
        if (knownOrderIdsRef.current) {
          const brandNew = freshOrders.find((o) => !knownOrderIdsRef.current?.has(o.id));
          if (brandNew) {
            for (const o of freshOrders) knownOrderIdsRef.current.add(o.id);
            setNewOrderAlert(brandNew);
            showToast(`New order ${brandNew.order_number} from ${brandNew.customer_name}!`);
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification(`New MANZOOR Order: ${brandNew.order_number}`, {
                body: `${brandNew.customer_name} · ${formatBDT(brandNew.total)} (${brandNew.payment_method.toUpperCase()})`,
              });
            }
          }
        }
      } catch {
        // silent background poll retry
      }
    }, 15000);
    return () => window.clearInterval(timer);
  }, [authReady, token, showToast]);

  async function handleLogin(event: FormEvent) {
    event.preventDefault();
    setAuthError('');
    const candidate = tokenInput.trim();
    if (!candidate) return;
    setBusy(true);
    try {
      await verifyAdminToken(candidate);
      sessionStorage.setItem(TOKEN_STORAGE_KEY, candidate);
      markAdminBrowser(true);
      setToken(candidate);
      setTokenInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid admin token.');
    } finally {
      setBusy(false);
    }
  }

  function handleLogout() {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    markAdminBrowser(false);
    setToken('');
    setAuthReady(false);
  }

  async function openThread(phone: string) {
    setActiveThreadPhone(phone);
    try {
      const res = await getAdminThreadMessages(token, phone);
      setThreadMessages(res.messages);
      setActiveThreadState(res.thread_state ?? { ai_paused: false, needs_human: false, handoff_reason: '' });
      setThreads((prev) => prev.map((t) => (t.phone === phone ? { ...t, unread_count: 0 } : t)));
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not load thread.');
    }
  }

  async function handleReplySubmit(event: FormEvent) {
    event.preventDefault();
    if (!activeThreadPhone || !replyDraft.trim()) return;
    try {
      const saved = await sendAdminReply(token, activeThreadPhone, replyDraft.trim());
      setThreadMessages((prev) => [...prev, saved]);
      setReplyDraft('');
      setActiveThreadState((prev) => ({
        ai_paused: chatbotSettings?.auto_pause_on_admin_reply ? true : prev.ai_paused,
        needs_human: false,
        handoff_reason: '',
      }));
      void getAdminMessageThreads(token).then(setThreads);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to send reply.');
    }
  }

  async function handleToggleThreadAi(nextPaused: boolean) {
    if (!activeThreadPhone) return;
    try {
      const updated = await updateAdminThreadState(token, activeThreadPhone, {
        ai_paused: nextPaused,
        needs_human: false,
        handoff_reason: '',
      });
      setActiveThreadState({
        ai_paused: updated.ai_paused,
        needs_human: updated.needs_human,
        handoff_reason: updated.handoff_reason,
      });
      setThreads((prev) =>
        prev.map((t) =>
          t.phone === activeThreadPhone
            ? { ...t, ai_paused: updated.ai_paused ? 1 : 0, needs_human: updated.needs_human ? 1 : 0, handoff_reason: '' }
            : t,
        ),
      );
      showToast(nextPaused ? 'AI paused for this customer (human mode)' : 'Gemini AI resumed for this customer');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not update AI thread state.');
    }
  }

  function startEditProduct(p: Product) {
    setEditingProductSlug(p.slug);
    const gallery = Array.from(new Set([p.image, ...(p.gallery || [])].filter(Boolean)));
    setProductForm({
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      category_slug: p.category_slug,
      subtitle: p.subtitle,
      description: p.description,
      material: p.material,
      dimensions: p.dimensions,
      price: p.price,
      stock: p.stock,
      image: p.image,
      gallery,
      image_alt: p.image_alt,
      is_featured: p.is_featured,
      is_published: p.is_published,
      sort_order: p.sort_order,
    });
    productFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function resetProductForm() {
    setEditingProductSlug(null);
    setProductForm({
      name: '',
      slug: '',
      sku: `MNZ-${Date.now().toString().slice(-5)}`,
      category_slug: '',
      subtitle: '',
      description: '',
      material: '',
      dimensions: '',
      price: 12500,
      stock: 10,
      image: '',
      gallery: [],
      image_alt: '',
      is_featured: false,
      is_published: true,
      sort_order: products.length + 1,
    });
  }

  async function saveProduct(event: FormEvent) {
    event.preventDefault();
    setNotice('');
    if (!productForm.category_slug || !categories.some((c) => c.slug === productForm.category_slug)) {
      setNotice('Please select a valid category before saving this product.');
      return;
    }
    if (!productForm.image) {
      setNotice('Please drag & drop or upload a product photo first.');
      return;
    }
    try {
      const payload = {
        ...productForm,
        slug: productForm.slug || slugify(productForm.name),
        price: Number(productForm.price),
        compare_at_price: null,
        stock: Number(productForm.stock),
        sort_order: Number(productForm.sort_order),
        image_alt: productForm.image_alt || productForm.name,
        gallery: productForm.gallery.length ? productForm.gallery : [productForm.image],
      };
      if (editingProductSlug) {
        await updateAdminProduct(token, editingProductSlug, payload);
        showToast('Product updated');
      } else {
        await createAdminProduct(token, payload);
        showToast('Product created');
      }
      resetProductForm();
      await Promise.all([loadAll(token), refreshCatalog()]);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not save product.');
    }
  }

  async function removeProduct(slug: string) {
    if (!window.confirm(`Delete product "${slug}"?`)) return;
    try {
      await deleteAdminProduct(token, slug);
      showToast('Product deleted');
      await Promise.all([loadAll(token), refreshCatalog()]);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not delete product.');
    }
  }

  function startEditCategory(c: Category) {
    setEditingCategorySlug(c.slug);
    setCategoryForm({
      name: c.name,
      slug: c.slug,
      number: c.number,
      note: c.note,
      description: c.description,
      image: c.image,
      image_alt: c.image_alt,
      sort_order: c.sort_order,
      is_published: c.is_published,
    });
    categoryFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function resetCategoryForm() {
    setEditingCategorySlug(null);
    setCategoryForm({
      name: '',
      slug: '',
      number: String(categories.length + 1).padStart(2, '0'),
      note: '',
      description: '',
      image: '',
      image_alt: '',
      sort_order: categories.length + 1,
      is_published: true,
    });
  }

  async function saveCategory(event: FormEvent) {
    event.preventDefault();
    setNotice('');
    const resolvedSlug = (categoryForm.slug || slugify(categoryForm.name)).trim().toLowerCase();
    if (!resolvedSlug || resolvedSlug === 'all') {
      setNotice('Please provide a valid category slug ("all" is reserved).');
      return;
    }
    if (!categoryForm.image) {
      setNotice('Please drag & drop or upload a category cover photo first.');
      return;
    }
    try {
      const payload = {
        ...categoryForm,
        slug: resolvedSlug,
        sort_order: Number(categoryForm.sort_order),
        image_alt: categoryForm.image_alt || categoryForm.name,
      };
      if (editingCategorySlug) {
        await updateAdminCategory(token, editingCategorySlug, payload);
        showToast('Category updated');
      } else {
        await createAdminCategory(token, payload);
        showToast('Category created');
      }
      resetCategoryForm();
      await Promise.all([loadAll(token), refreshCatalog()]);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not save category.');
    }
  }

  async function removeCategory(slug: string) {
    if (!window.confirm(`Delete category "${slug}"?`)) return;
    try {
      await deleteAdminCategory(token, slug);
      showToast('Category deleted');
      await Promise.all([loadAll(token), refreshCatalog()]);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not delete category.');
    }
  }

  async function saveBrandSettings(event: FormEvent) {
    event.preventDefault();
    setNotice('');
    try {
      await updateAdminBrand(token, brandForm);
      showToast('Brand & store settings saved');
      await refreshCatalog();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not save brand settings.');
    }
  }

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#041d17] px-5 text-[#f3eddf]">
        <form onSubmit={handleLogin} className="w-full max-w-md border border-[#315348] bg-[#072a22] p-8 shadow-2xl">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mb-5 inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[.15em] text-[#d0ae68] hover:text-white"
          >
            <ArrowLeft size={13} /> Back to Storefront
          </button>
          <p className="mono text-[9px] uppercase tracking-[.2em] text-[#d0ae68]">MANZOOR · Gulshan, Dhaka</p>
          <h1 className="serif mt-1 text-4xl">Admin Panel</h1>
          <p className="mt-2 text-xs text-[#b8b8ac]">
            Enter your Admin Access Token to manage products, categories, orders, sales statistics, messages, and store content.
          </p>

          <label className="mt-6 block text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
            Admin Token
            <input
              required
              type="password"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Enter ADMIN_API_TOKEN"
              className="mt-2 w-full border border-[#315348] bg-[#031c17] px-3 py-2.5 text-xs text-[#f3eddf] outline-none focus:border-[#d3b46e]"
            />
          </label>

          {authError && <p className="mt-3 text-xs text-[#f0a69b]">{authError}</p>}

          <button
            type="submit"
            disabled={busy}
            className="mt-5 w-full border border-[#d3b46e] bg-[#d3b46e] py-3 text-[10px] font-semibold uppercase tracking-[.16em] text-[#031c17] transition hover:bg-[#e2c47f] disabled:opacity-60"
          >
            {busy ? 'Verifying…' : 'Sign In to Admin'}
          </button>
        </form>
      </div>
    );
  }

  const messageAlertCount =
    (stats?.communications.unread_messages ?? 0) + (stats?.communications.handoff_conversations ?? 0);

  const navItems: Array<{ id: Tab; label: string; icon: typeof BarChart3; badge?: number }> = [
    { id: 'stats', label: 'Statistics', icon: BarChart3 },
    { id: 'analytics', label: 'Data Analytics', icon: LineChart, badge: pendingLeadsCount },
    { id: 'orders', label: 'Orders', icon: ShoppingCart, badge: stats?.orders.pending },
    { id: 'contacts', label: 'Contacts Database', icon: Users, badge: contactsCount },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'categories', label: 'Categories', icon: FolderTree },
    { id: 'messages', label: 'Messages', icon: MessageSquare, badge: messageAlertCount },
    { id: 'chatbot', label: 'AI Chatbot', icon: Bot },
    { id: 'brand', label: 'Store & Content', icon: Settings },
    { id: 'inquiries', label: 'Inquiries', icon: Inbox, badge: stats?.communications.new_inquiries },
  ];

  const maxDailyRev = Math.max(1, ...(stats?.daily_sales.map((d) => d.revenue) ?? [1]));

  return (
    <div className="min-h-screen bg-[#041d17] text-[#f3eddf]">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-20 border-b border-[#24483d] bg-[#031c17] px-5 py-3.5 sm:px-8">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[.15em] text-[#d0ae68] hover:text-white"
            >
              <ArrowLeft size={14} /> Storefront
            </button>
            <span className="h-4 w-px bg-[#24483d]" />
            <h1 className="serif text-2xl">MANZOOR Admin</h1>
          </div>

          <div className="flex items-center gap-2">
            {'Notification' in window && Notification.permission !== 'granted' && (
              <button
                type="button"
                onClick={async () => {
                  const perm = await Notification.requestPermission();
                  if (perm === 'granted') showToast('Browser live order alerts enabled');
                }}
                className="inline-flex items-center gap-1.5 border border-[#d3b46e]/60 bg-[#0b382e] px-3 py-1.5 text-[10px] uppercase tracking-[.14em] text-[#e3c88f] hover:border-[#d3b46e]"
              >
                <Bell size={12} /> Enable Alerts
              </button>
            )}
            <button
              type="button"
              onClick={() => void loadAll(token)}
              className="inline-flex items-center gap-1.5 border border-[#315348] px-3 py-1.5 text-[10px] uppercase tracking-[.14em] text-[#d0cbbb] hover:border-[#d3b46e]"
            >
              <RefreshCw size={12} className={busy ? 'animate-spin' : ''} /> Refresh
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 border border-[#4f2d2b] bg-[#2a1514] px-3 py-1.5 text-[10px] uppercase tracking-[.14em] text-[#f0a69b] hover:bg-[#3f1f1d]"
            >
              <LogOut size={12} /> Logout
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1440px] px-5 py-6 sm:px-8">
        {/* Tabs */}
        <div className="mb-6 flex flex-wrap gap-2 border-b border-[#24483d] pb-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 border px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[.14em] transition ${
                  active
                    ? 'border-[#d3b46e] bg-[#d3b46e] text-[#031c17]'
                    : 'border-[#315348] bg-[#072a22] text-[#d0cbbb] hover:border-[#d3b46e]'
                }`}
              >
                <Icon size={14} />
                <span>{item.label}</span>
                {item.badge ? (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                      active ? 'bg-[#031c17] text-[#e3c88f]' : 'bg-[#d3b46e] text-[#031c17]'
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {newOrderAlert && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border border-[#d3b46e] bg-[#0b382e] px-4 py-3 text-xs text-[#f3eddf]">
            <div className="flex items-center gap-2.5">
              <Bell size={15} className="shrink-0 text-[#e3c88f]" />
              <span>
                <strong className="text-[#e3c88f]">New Order Received:</strong> {newOrderAlert.order_number} ·{' '}
                {newOrderAlert.customer_name} ({formatBDT(newOrderAlert.total)})
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setTab('orders');
                  setNewOrderAlert(null);
                }}
                className="border border-[#d3b46e] bg-[#d3b46e] px-3 py-1 text-[10px] font-semibold uppercase tracking-[.14em] text-[#031c17]"
              >
                View Order
              </button>
              <a
                href={formatWhatsAppUrl(
                  notifStatus?.admin_whatsapp || '+8801534643289',
                  `NEW MANZOOR ORDER: ${newOrderAlert.order_number}\nClient: ${newOrderAlert.customer_name} (${newOrderAlert.customer_phone})\nTotal: ${formatBDT(newOrderAlert.total)}`,
                )}
                target="_blank"
                rel="noreferrer"
                className="border border-[#d3b46e]/60 px-3 py-1 text-[10px] uppercase tracking-[.14em] text-[#e3c88f] hover:border-[#d3b46e]"
              >
                Open WhatsApp
              </a>
              <button
                type="button"
                onClick={() => setNewOrderAlert(null)}
                className="px-2 py-1 text-[10px] uppercase text-[#c8c8bc] hover:text-white"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {notice && (
          <div className="mb-5 flex items-center justify-between border border-[#a84a42] bg-[#3b1c1c] px-4 py-2.5 text-xs text-[#f5d0cb]">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice('')} className="underline">
              Dismiss
            </button>
          </div>
        )}

        {/* TAB: DATA ANALYTICS, ABANDONED LEADS & SERVER-SIDE TRACKING */}
        {tab === 'analytics' && (
          <Suspense
            fallback={
              <div className="border border-[#24483d] bg-[#072a22] p-10 text-center text-xs text-[#c5c3b6]">
                Loading Data Analytics dashboard…
              </div>
            }
          >
            <AdminAnalyticsTab
              token={token}
              showToast={showToast}
              onPendingLeadsCount={setPendingLeadsCount}
            />
          </Suspense>
        )}

        {/* TAB: CONTACTS DATABASE (CUSTOMERS, MANUFACTURERS & FASHION DESIGNERS) */}
        {tab === 'contacts' && (
          <AdminContactsTab
            token={token}
            showToast={showToast}
            onContactsCount={setContactsCount}
          />
        )}

        {/* TAB 1: STATISTICS & SALES */}
        {tab === 'stats' && stats && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="border border-[#24483d] bg-[#072a22] p-5">
                <p className="mono text-[9px] uppercase tracking-[.16em] text-[#d0ae68]">Total Sales Revenue</p>
                <p className="serif mt-2 text-4xl text-[#f3eddf]">{formatBDT(stats.revenue.total)}</p>
                <p className="mt-1.5 text-[11px] text-[#9ea79d]">
                  Confirmed: {formatBDT(stats.revenue.confirmed)} · Avg: {formatBDT(stats.revenue.average_order_value)}
                </p>
              </div>
              <div className="border border-[#24483d] bg-[#072a22] p-5">
                <p className="mono text-[9px] uppercase tracking-[.16em] text-[#d0ae68]">Orders Overview</p>
                <p className="serif mt-2 text-4xl text-[#f3eddf]">{stats.orders.total}</p>
                <p className="mt-1.5 text-[11px] text-[#9ea79d]">
                  Pending: {stats.orders.pending} · Delivered: {stats.orders.delivered} · bKash verify: {stats.orders.bkash_pending_verification}
                </p>
              </div>
              <div className="border border-[#24483d] bg-[#072a22] p-5">
                <p className="mono text-[9px] uppercase tracking-[.16em] text-[#d0ae68]">Payment Split</p>
                <p className="mt-2 text-sm font-semibold text-[#f3eddf]">bKash: {formatBDT(stats.revenue.bkash)}</p>
                <p className="text-xs text-[#c5c3b6]">COD: {formatBDT(stats.revenue.cod)}</p>
                <p className="text-xs text-[#e3c88f]">International: {formatBDT(stats.revenue.international ?? 0)}</p>
              </div>
              <div className="border border-[#24483d] bg-[#072a22] p-5">
                <p className="mono text-[9px] uppercase tracking-[.16em] text-[#d0ae68]">Inventory & Inbox</p>
                <p className="mt-2 text-lg font-semibold text-[#f3eddf]">
                  {stats.catalog.published_products}/{stats.catalog.total_products} Products Live
                </p>
                <p className="mt-1 text-[11px] text-[#9ea79d]">
                  Low stock: {stats.catalog.low_stock_count} · Unread chats: {stats.communications.unread_messages}
                </p>
              </div>
            </div>

            {/* Daily Sales Chart */}
            <div className="border border-[#24483d] bg-[#072a22] p-6">
              <h2 className="serif text-2xl">Daily Sales Trend (Last 14 Active Days)</h2>
              {stats.daily_sales.length === 0 ? (
                <p className="mt-3 text-xs text-[#9ea79d]">No orders yet — sales bars will appear automatically as orders arrive.</p>
              ) : (
                <div className="mt-5 flex h-44 items-end gap-2 overflow-x-auto pb-2">
                  {stats.daily_sales.map((d) => {
                    const pct = Math.max(8, Math.round((d.revenue / maxDailyRev) * 100));
                    return (
                      <div key={d.day} className="flex min-w-[54px] flex-1 flex-col items-center gap-1.5">
                        <span className="text-[10px] text-[#e3c88f]">{formatBDT(d.revenue)}</span>
                        <div className="flex h-28 w-full items-end bg-[#041d17] p-1">
                          <div className="w-full bg-[#d3b46e]" style={{ height: `${pct}%` }} />
                        </div>
                        <span className="mono text-[9px] text-[#9ea79d]">{d.day.slice(5)}</span>
                        <span className="text-[9px] text-[#7e9187]">{d.orders_count} ord</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Multi-Channel Attribution Breakdown */}
            <div className="border border-[#24483d] bg-[#072a22] p-6">
              <h2 className="serif text-2xl">Sales by Traffic Channel &amp; Attribution</h2>
              <p className="mt-1 text-xs text-[#9ea79d]">
                Tracks UTM links, Facebook/Instagram/TikTok/Google clicks, and AI Search referrals (ChatGPT, Perplexity, Gemini).
              </p>
              {!stats.channel_sales || stats.channel_sales.length === 0 ? (
                <p className="mt-3 text-xs text-[#9ea79d]">Channel attribution data will appear automatically as orders arrive.</p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#24483d] text-[10px] uppercase tracking-[.14em] text-[#d0ae68]">
                      <tr>
                        <th className="py-2 pr-4">Channel</th>
                        <th className="py-2 pr-4">Medium</th>
                        <th className="py-2 pr-4">Orders</th>
                        <th className="py-2">Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1a3a30]">
                      {stats.channel_sales.map((ch) => (
                        <tr key={`${ch.channel}-${ch.medium}`}>
                          <td className="py-2.5 pr-4 font-semibold uppercase text-[#f3eddf]">{ch.channel}</td>
                          <td className="py-2.5 pr-4 text-[#9ea79d]">{ch.medium}</td>
                          <td className="py-2.5 pr-4 font-semibold text-[#e3c88f]">{ch.orders_count}</td>
                          <td className="py-2.5 font-semibold">{formatBDT(ch.revenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Per-Product Sales & Stock Table */}
            <div className="border border-[#24483d] bg-[#072a22] p-6">
              <h2 className="serif text-2xl">Product-Wise Sales & Stock Statistics</h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#24483d] text-[10px] uppercase tracking-[.14em] text-[#d0ae68]">
                    <tr>
                      <th className="py-2.5 pr-4">Product</th>
                      <th className="py-2.5 pr-4">Category</th>
                      <th className="py-2.5 pr-4">Unit Price</th>
                      <th className="py-2.5 pr-4">Units Sold</th>
                      <th className="py-2.5 pr-4">Revenue</th>
                      <th className="py-2.5">Stock Left</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1a3a30]">
                    {stats.product_sales.map((row) => (
                      <tr key={row.product_slug}>
                        <td className="py-3 pr-4 font-medium text-[#f3eddf]">{row.product_name}</td>
                        <td className="py-3 pr-4 uppercase text-[#9ea79d]">{row.category_slug}</td>
                        <td className="py-3 pr-4">{formatBDT(row.price)}</td>
                        <td className="py-3 pr-4 font-semibold text-[#e3c88f]">{row.units_sold}</td>
                        <td className="py-3 pr-4 font-semibold">{formatBDT(row.revenue)}</td>
                        <td className={`py-3 font-medium ${row.stock <= 5 ? 'text-[#f0a69b]' : 'text-[#b9d9ba]'}`}>
                          {row.stock}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ORDERS */}
        {tab === 'orders' && (
          <div className="space-y-4">
            <h2 className="serif text-3xl">Orders ({orders.length})</h2>
            {orders.length === 0 ? (
              <p className="border border-[#24483d] bg-[#072a22] p-6 text-xs text-[#9ea79d]">No orders placed yet.</p>
            ) : (
              orders.map((order) => (
                <div key={order.id} className="border border-[#24483d] bg-[#072a22] p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1d3f35] pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="mono text-xs font-semibold text-[#e3c88f]">{order.order_number}</p>
                        {(order.attribution_ref || order.utm_source) && (
                          <span className="border border-[#315348] bg-[#041d17] px-2 py-0.5 font-mono text-[10px] uppercase text-[#c7d3c6]">
                            Source: {order.attribution_ref || order.utm_source}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm font-semibold">
                        {order.customer_name} · {order.customer_phone}
                      </p>
                      <p className="mt-0.5 text-xs text-[#b8b8ac]">
                        {order.shipping_address} (
                        {order.delivery_zone === 'international'
                          ? `International · ${order.country || 'Worldwide'}`
                          : order.delivery_zone === 'inside_dhaka'
                            ? 'Inside Dhaka'
                            : 'Outside Dhaka'}
                        )
                      </p>
                      {order.payment_method === 'bkash' && (
                        <p className="mt-1.5 inline-block bg-[#2a1220] px-2.5 py-1 text-[11px] text-[#f7a8cc]">
                          bKash From: <strong>{order.bkash_sender}</strong> · TrxID: <strong className="font-mono">{order.bkash_trx_id}</strong>
                        </p>
                      )}
                      {order.payment_method === 'international' && (
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <span className="inline-block bg-[#0f382e] px-2.5 py-1 text-[11px] text-[#e3c88f]">
                            International Payment
                            {order.payment_reference ? ` · Ref: ${order.payment_reference}` : ' · Bank account details requested'}
                          </span>
                          <a
                            href={`https://wa.me/${order.customer_phone.replace(/[^\d]/g, '')}?text=${encodeURIComponent(
                              `Assalamu Alaikum ${order.customer_name},\n\nThank you for your MANZOOR order ${order.order_number} (Total: ${formatBDT(order.total)}).\n\nHere are our bank account details for international transfer:\n${brandForm.international_payment_info || ''}`,
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                            className="border border-[#3d7053] bg-[#0b3322] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[.12em] text-[#b9d9ba] hover:bg-[#134d35]"
                          >
                            Send Bank Details via WhatsApp
                          </a>
                          {order.customer_email && (
                            <a
                              href={`mailto:${order.customer_email}?subject=${encodeURIComponent(
                                `MANZOOR Bank Account Details — Order ${order.order_number}`,
                              )}&body=${encodeURIComponent(
                                `Dear ${order.customer_name},\n\nThank you for your MANZOOR order ${order.order_number} (Total: ${formatBDT(order.total)}).\n\nHere are our bank account details for your international transfer:\n\n${brandForm.international_payment_info || ''}\n\nWarm regards,\nMANZOOR, Gulshan, Dhaka`,
                              )}`}
                              className="border border-[#d3b46e]/70 bg-[#0d352a] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[.12em] text-[#e3c88f] hover:bg-[#164a3c]"
                            >
                              Send Bank Details via Email
                            </a>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="text-right">
                        <p className="text-lg font-semibold text-[#f3eddf]">{formatBDT(order.total)}</p>
                        <p className="text-[10px] uppercase text-[#9ea79d]">
                          {order.payment_method === 'bkash'
                            ? 'bKash Send Money'
                            : order.payment_method === 'international'
                              ? 'International Payment'
                              : 'Cash on Delivery'}
                        </p>
                      </div>

                      <select
                        aria-label="Payment status"
                        value={order.payment_status}
                        onChange={async (e) => {
                          await updateAdminOrder(token, order.id, {
                            payment_status: e.target.value as OrderRecord['payment_status'],
                          });
                          showToast('Payment status updated');
                          void loadAll(token);
                        }}
                        className="border border-[#315348] bg-[#031c17] px-2.5 py-1.5 text-xs text-[#f3eddf]"
                      >
                        <option value="unpaid">Payment: Unpaid</option>
                        <option value="pending_verification">Payment: Pending Verify</option>
                        <option value="verified">Payment: Verified</option>
                        <option value="refunded">Payment: Refunded</option>
                      </select>

                      <select
                        aria-label="Order status"
                        value={order.status}
                        onChange={async (e) => {
                          await updateAdminOrder(token, order.id, {
                            status: e.target.value as OrderRecord['status'],
                          });
                          showToast('Order status updated');
                          void loadAll(token);
                        }}
                        className="border border-[#d3b46e]/70 bg-[#031c17] px-2.5 py-1.5 text-xs text-[#e3c88f]"
                      >
                        <option value="pending">Status: Pending</option>
                        <option value="confirmed">Status: Confirmed</option>
                        <option value="processing">Status: Processing</option>
                        <option value="shipped">Status: Shipped</option>
                        <option value="delivered">Status: Delivered</option>
                        <option value="cancelled">Status: Cancelled</option>
                      </select>
                    </div>
                  </div>

                  <ul className="mt-3 space-y-1.5 text-xs text-[#c5c3b6]">
                    {order.items.map((it) => (
                      <li key={`${order.id}-${it.product_slug}`} className="flex justify-between">
                        <span>
                          {it.product_name} × {it.quantity} ({formatBDT(it.unit_price)})
                        </span>
                        <span>{formatBDT(it.line_total)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 3: PRODUCTS CRUD */}
        {tab === 'products' && (() => {
          const visibleProducts =
            productCategoryFilter === 'all'
              ? products
              : products.filter((p) => p.category_slug === productCategoryFilter);
          return (
          <div className="grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="serif text-3xl">Products ({visibleProducts.length})</h2>
                <button
                  type="button"
                  onClick={resetProductForm}
                  className="inline-flex items-center gap-1.5 border border-[#d3b46e] px-3 py-1.5 text-[10px] uppercase tracking-[.14em] text-[#e3c88f]"
                >
                  <Plus size={13} /> New Product
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setProductCategoryFilter('all')}
                  className={`border px-2.5 py-1 text-[10px] uppercase tracking-[.12em] transition ${
                    productCategoryFilter === 'all'
                      ? 'border-[#d3b46e] bg-[#d3b46e] font-semibold text-[#031c17]'
                      : 'border-[#315348] bg-[#072a22] text-[#d0cbbb] hover:border-[#d3b46e]'
                  }`}
                >
                  All ({products.length})
                </button>
                {categories.map((c) => {
                  const count = products.filter((p) => p.category_slug === c.slug).length;
                  return (
                    <button
                      key={c.slug}
                      type="button"
                      onClick={() => setProductCategoryFilter(c.slug)}
                      className={`border px-2.5 py-1 text-[10px] uppercase tracking-[.12em] transition ${
                        productCategoryFilter === c.slug
                          ? 'border-[#d3b46e] bg-[#d3b46e] font-semibold text-[#031c17]'
                          : 'border-[#315348] bg-[#072a22] text-[#d0cbbb] hover:border-[#d3b46e]'
                      }`}
                    >
                      {c.name} ({count})
                    </button>
                  );
                })}
              </div>
              <div className="space-y-2.5">
                {visibleProducts.map((p) => (
                  <div
                    key={p.slug}
                    className={`flex items-center gap-3 border p-3 transition ${
                      editingProductSlug === p.slug
                        ? 'border-[#d3b46e] bg-[#0d3b30]'
                        : 'border-[#24483d] bg-[#072a22]'
                    }`}
                  >
                    <img
                      src={resolveMediaUrl(p.image)}
                      alt={p.name}
                      className="h-16 w-14 shrink-0 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-[#f3eddf]">{p.name}</p>
                      <p className="text-[11px] text-[#9ea79d]">
                        {p.category_name || p.category_slug} · {formatBDT(p.price)} · Stock: {p.stock}{' '}
                        {!p.is_published && '· [Hidden]'} {p.is_featured && '· ★ Featured'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => startEditProduct(p)}
                      className="border border-[#315348] px-3 py-1.5 text-[10px] uppercase text-[#e3c88f] hover:border-[#d3b46e]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeProduct(p.slug)}
                      aria-label={`Delete ${p.name}`}
                      className="grid h-8 w-8 place-items-center border border-[#4f2d2b] text-[#f0a69b] hover:bg-[#3b1c1c]"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <form ref={productFormRef} onSubmit={saveProduct} className="h-fit space-y-3 border border-[#315348] bg-[#072a22] p-5 text-xs lg:sticky lg:top-20">
              <h3 className="serif text-2xl">{editingProductSlug ? `Edit: ${productForm.name || editingProductSlug}` : 'Add New Product'}</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  Name *
                  <input
                    required
                    value={productForm.name}
                    onChange={(e) =>
                      setProductForm((f) => ({
                        ...f,
                        name: e.target.value,
                        slug: editingProductSlug ? f.slug : slugify(e.target.value),
                      }))
                    }
                    className="mt-1 w-full border border-[#315348] bg-[#031c17] px-2.5 py-2"
                  />
                </label>
                <label className="block">
                  Slug *
                  <input
                    required
                    disabled={Boolean(editingProductSlug)}
                    value={productForm.slug}
                    onChange={(e) => setProductForm({ ...productForm, slug: slugify(e.target.value) })}
                    className="mt-1 w-full border border-[#315348] bg-[#031c17] px-2.5 py-2 disabled:opacity-60"
                  />
                </label>
                <label className="block">
                  Category *
                  <select
                    required
                    value={productForm.category_slug}
                    onChange={(e) => setProductForm({ ...productForm, category_slug: e.target.value })}
                    className="mt-1 w-full border border-[#315348] bg-[#031c17] px-2.5 py-2"
                  >
                    <option value="">Select a category…</option>
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  SKU
                  <input
                    value={productForm.sku}
                    onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })}
                    className="mt-1 w-full border border-[#315348] bg-[#031c17] px-2.5 py-2"
                  />
                </label>
                <label className="block sm:col-span-2">
                  Price (BDT ৳) *{' '}
                  <span className="text-[10px] text-[#9ea79d]">(Single transparent price)</span>
                  <input
                    required
                    type="number"
                    min={0}
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: Number(e.target.value) })}
                    className="mt-1 w-full border border-[#315348] bg-[#031c17] px-2.5 py-2"
                  />
                </label>
                <label className="block">
                  Stock *
                  <input
                    required
                    type="number"
                    min={0}
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: Number(e.target.value) })}
                    className="mt-1 w-full border border-[#315348] bg-[#031c17] px-2.5 py-2"
                  />
                </label>
                <label className="block">
                  Sort Order
                  <input
                    type="number"
                    min={0}
                    value={productForm.sort_order}
                    onChange={(e) => setProductForm({ ...productForm, sort_order: Number(e.target.value) })}
                    className="mt-1 w-full border border-[#315348] bg-[#031c17] px-2.5 py-2"
                  />
                </label>
              </div>

              <label className="block">
                Subtitle
                <input
                  value={productForm.subtitle}
                  onChange={(e) => setProductForm({ ...productForm, subtitle: e.target.value })}
                  className="mt-1 w-full border border-[#315348] bg-[#031c17] px-2.5 py-2"
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  Material
                  <input
                    value={productForm.material}
                    onChange={(e) => setProductForm({ ...productForm, material: e.target.value })}
                    className="mt-1 w-full border border-[#315348] bg-[#031c17] px-2.5 py-2"
                  />
                </label>
                <label className="block">
                  Dimensions
                  <input
                    value={productForm.dimensions}
                    onChange={(e) => setProductForm({ ...productForm, dimensions: e.target.value })}
                    className="mt-1 w-full border border-[#315348] bg-[#031c17] px-2.5 py-2"
                  />
                </label>
              </div>

              <label className="block">
                Description
                <textarea
                  rows={3}
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  className="mt-1 w-full border border-[#315348] bg-[#031c17] px-2.5 py-2"
                />
              </label>

              <AdminImageManager
                mode="gallery"
                token={token}
                label="Product Photo & Gallery"
                image={productForm.image}
                gallery={productForm.gallery}
                onChange={(nextImage, nextGallery) =>
                  setProductForm((f) => ({ ...f, image: nextImage, gallery: nextGallery }))
                }
                onError={(msg) => setNotice(msg)}
              />

              <div className="flex items-center gap-5 pt-1">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={productForm.is_featured}
                    onChange={(e) => setProductForm({ ...productForm, is_featured: e.target.checked })}
                  />
                  Featured on Home
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={productForm.is_published}
                    onChange={(e) => setProductForm({ ...productForm, is_published: e.target.checked })}
                  />
                  Published
                </label>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 border border-[#d3b46e] bg-[#d3b46e] py-2.5 text-[10px] font-semibold uppercase tracking-[.15em] text-[#031c17]"
                >
                  {editingProductSlug ? 'Update Product' : 'Create Product'}
                </button>
                {editingProductSlug && (
                  <button
                    type="button"
                    onClick={resetProductForm}
                    className="border border-[#315348] px-4 py-2.5 text-[10px] uppercase"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
          );
        })()}

        {/* TAB 4: CATEGORIES CRUD */}
        {tab === 'categories' && (
          <div className="grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="serif text-3xl">Categories ({categories.length})</h2>
                <button
                  type="button"
                  onClick={resetCategoryForm}
                  className="inline-flex items-center gap-1.5 border border-[#d3b46e] px-3 py-1.5 text-[10px] uppercase tracking-[.14em] text-[#e3c88f]"
                >
                  <Plus size={13} /> New Category
                </button>
              </div>
              {categories.map((c) => (
                <div
                  key={c.slug}
                  className={`flex items-center gap-3 border p-3 transition ${
                    editingCategorySlug === c.slug
                      ? 'border-[#d3b46e] bg-[#0d3b30]'
                      : 'border-[#24483d] bg-[#072a22]'
                  }`}
                >
                  <img src={resolveMediaUrl(c.image)} alt={c.name} className="h-16 w-14 shrink-0 object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {c.number} · {c.name}
                    </p>
                    <p className="text-[11px] text-[#9ea79d]">
                      /product/{c.slug} · {c.product_count} products {!c.is_published && '· [Hidden]'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => startEditCategory(c)}
                    className="border border-[#315348] px-3 py-1.5 text-[10px] uppercase text-[#e3c88f] hover:border-[#d3b46e]"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeCategory(c.slug)}
                    aria-label={`Delete ${c.name}`}
                    className="grid h-8 w-8 place-items-center border border-[#4f2d2b] text-[#f0a69b] hover:bg-[#3b1c1c]"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>

            <form ref={categoryFormRef} onSubmit={saveCategory} className="h-fit space-y-3 border border-[#315348] bg-[#072a22] p-5 text-xs lg:sticky lg:top-20">
              <h3 className="serif text-2xl">{editingCategorySlug ? `Edit: ${categoryForm.name || editingCategorySlug}` : 'Add New Category'}</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  Name *
                  <input
                    required
                    value={categoryForm.name}
                    onChange={(e) =>
                      setCategoryForm((f) => ({
                        ...f,
                        name: e.target.value,
                        slug: editingCategorySlug ? f.slug : slugify(e.target.value),
                      }))
                    }
                    className="mt-1 w-full border border-[#315348] bg-[#031c17] px-2.5 py-2"
                  />
                </label>
                <label className="block">
                  URL Slug (/product/slug) *
                  <input
                    required
                    value={categoryForm.slug}
                    onChange={(e) => setCategoryForm({ ...categoryForm, slug: slugify(e.target.value) })}
                    className="mt-1 w-full border border-[#315348] bg-[#031c17] px-2.5 py-2"
                  />
                </label>
                <label className="block">
                  Display Number
                  <input
                    value={categoryForm.number}
                    onChange={(e) => setCategoryForm({ ...categoryForm, number: e.target.value })}
                    className="mt-1 w-full border border-[#315348] bg-[#031c17] px-2.5 py-2"
                  />
                </label>
                <label className="block">
                  Sort Order
                  <input
                    type="number"
                    min={0}
                    value={categoryForm.sort_order}
                    onChange={(e) => setCategoryForm({ ...categoryForm, sort_order: Number(e.target.value) })}
                    className="mt-1 w-full border border-[#315348] bg-[#031c17] px-2.5 py-2"
                  />
                </label>
              </div>
              <label className="block">
                Tagline / Subtitle
                <input
                  value={categoryForm.note}
                  onChange={(e) => setCategoryForm({ ...categoryForm, note: e.target.value })}
                  className="mt-1 w-full border border-[#315348] bg-[#031c17] px-2.5 py-2"
                />
              </label>
              <label className="block">
                Description
                <textarea
                  rows={3}
                  value={categoryForm.description}
                  onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                  className="mt-1 w-full border border-[#315348] bg-[#031c17] px-2.5 py-2"
                />
              </label>
              <AdminImageManager
                mode="single"
                token={token}
                label="Category Cover Photo"
                image={categoryForm.image}
                onChange={(nextImage) => setCategoryForm((f) => ({ ...f, image: nextImage }))}
                onError={(msg) => setNotice(msg)}
              />
              <label className="inline-flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  checked={categoryForm.is_published}
                  onChange={(e) => setCategoryForm({ ...categoryForm, is_published: e.target.checked })}
                />
                Published
              </label>
              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 border border-[#d3b46e] bg-[#d3b46e] py-2.5 text-[10px] font-semibold uppercase tracking-[.15em] text-[#031c17]"
                >
                  {editingCategorySlug ? 'Update Category' : 'Create Category'}
                </button>
                {editingCategorySlug && (
                  <button
                    type="button"
                    onClick={resetCategoryForm}
                    className="border border-[#315348] px-4 py-2.5 text-[10px] uppercase"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        )}

        {/* TAB 5: LIVE MESSAGES INBOX */}
        {tab === 'messages' && (
          <div className="grid min-h-[520px] gap-4 lg:grid-cols-[340px_1fr]">
            <div className="border border-[#24483d] bg-[#072a22]">
              <div className="flex items-center justify-between border-b border-[#24483d] px-4 py-3 text-xs font-semibold uppercase tracking-[.14em] text-[#d0ae68]">
                <span>Customer Conversations ({threads.length})</span>
                <button
                  type="button"
                  onClick={() => setTab('chatbot')}
                  className="inline-flex items-center gap-1 border border-[#315348] bg-[#041f19] px-2 py-1 text-[9px] text-[#e3c88f] hover:border-[#d3b46e]"
                >
                  <Bot size={11} /> AI Settings
                </button>
              </div>
              <div className="divide-y divide-[#1a3a30]">
                {threads.length === 0 ? (
                  <p className="p-4 text-xs text-[#9ea79d]">No messages yet from the bottom-right chat widget.</p>
                ) : (
                  threads.map((t) => (
                    <button
                      key={t.phone}
                      type="button"
                      onClick={() => void openThread(t.phone)}
                      className={`block w-full px-4 py-3 text-left transition hover:bg-[#0d3b30] ${
                        activeThreadPhone === t.phone ? 'bg-[#0e4236]' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#f3eddf]">{t.phone}</span>
                        <div className="flex items-center gap-1">
                          {Boolean(t.needs_human) && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#e6a44c] px-1.5 py-0.5 text-[9px] font-bold text-[#1c1304]">
                              <AlertTriangle size={9} /> Waiting
                            </span>
                          )}
                          {t.unread_count > 0 && (
                            <span className="rounded-full bg-[#d3b46e] px-1.5 py-0.5 text-[9px] font-bold text-[#031c17]">
                              {t.unread_count} new
                            </span>
                          )}
                        </div>
                      </div>
                      {t.customer_name && <p className="text-[11px] text-[#d0ae68]">{t.customer_name}</p>}
                      {t.handoff_reason && Boolean(t.needs_human) && (
                        <p className="mt-0.5 truncate text-[10px] text-[#f2c885]">Reason: {t.handoff_reason}</p>
                      )}
                      <p className="mt-1 truncate text-[11px] text-[#9ea79d]">
                        {t.last_sender === 'admin' ? (t.last_is_ai ? 'AI: ' : 'You: ') : ''}
                        {t.last_message}
                      </p>
                    </button>
                  ))
                )}
              </div>
            </div>

            <div className="flex flex-col border border-[#24483d] bg-[#072a22]">
              {!activeThreadPhone ? (
                <div className="flex flex-1 items-center justify-center p-8 text-xs text-[#9ea79d]">
                  Select a customer phone number on the left to read messages and reply.
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#24483d] bg-[#031c17] px-5 py-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold">{activeThreadPhone}</p>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[.12em] ${
                            activeThreadState.needs_human
                              ? 'bg-[#e6a44c] text-[#1c1304]'
                              : activeThreadState.ai_paused
                                ? 'border border-[#5c786e] bg-[#0c3027] text-[#c7d3cc]'
                                : 'border border-[#4c8f68] bg-[#0c3c28] text-[#b9e6c6]'
                          }`}
                        >
                          {activeThreadState.needs_human
                            ? 'Needs Human Reply'
                            : activeThreadState.ai_paused
                              ? 'Human Mode (AI Paused)'
                              : 'Gemini AI Active'}
                        </span>
                      </div>
                      <p className="text-[10px] text-[#9ea79d]">Replies appear immediately in the customer’s chat widget.</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void handleToggleThreadAi(!activeThreadState.ai_paused)}
                        className="inline-flex items-center gap-1 border border-[#4a6f62] bg-[#0a3026] px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[.12em] text-[#d8e6df] hover:border-[#d3b46e]"
                      >
                        {activeThreadState.ai_paused ? (
                          <>
                            <PlayCircle size={12} className="text-[#8ee0a9]" /> Resume AI
                          </>
                        ) : (
                          <>
                            <PauseCircle size={12} className="text-[#f0c784]" /> Pause AI
                          </>
                        )}
                      </button>
                      <a
                        href={`https://wa.me/${activeThreadPhone.replace(/[^\d]/g, '')}?text=${encodeURIComponent(
                          `Assalamu Alaikum,\n\nThank you for contacting MANZOOR. Here are our bank account details for your international payment:\n\n${brandForm.international_payment_info || ''}`,
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="border border-[#3d7053] bg-[#0b3322] px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[.12em] text-[#b9d9ba] hover:bg-[#134d35]"
                      >
                        WhatsApp Bank Details
                      </a>
                      <button
                        type="button"
                        onClick={() =>
                          setReplyDraft(
                            `Thank you for reaching out to MANZOOR. Here are our bank account details:\n${brandForm.international_payment_info || ''}`,
                          )
                        }
                        className="border border-[#d3b46e]/70 bg-[#0d352a] px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[.12em] text-[#e3c88f] hover:bg-[#164a3c]"
                      >
                        Insert Bank Details
                      </button>
                    </div>
                  </div>

                  {activeThreadState.needs_human && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d3b46e]/40 bg-[#2b2210] px-5 py-2 text-[11px] text-[#f5d59c]">
                      <span className="inline-flex items-center gap-1.5">
                        <AlertTriangle size={13} />
                        AI asked this customer to wait
                        {activeThreadState.handoff_reason ? `: "${activeThreadState.handoff_reason}"` : '.'}
                      </span>
                      <span className="text-[10px] text-[#d9bc86]">Reply below to take over & clear alert.</span>
                    </div>
                  )}

                  <div className="flex-1 space-y-3 overflow-y-auto p-5">
                    {threadMessages.map((msg) => {
                      const isAdmin = msg.sender === 'admin';
                      const isAi = isAdmin && Boolean(msg.is_ai);
                      return (
                        <div key={msg.id} className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}>
                          <div
                            className={`max-w-[78%] px-3.5 py-2.5 text-xs leading-relaxed ${
                              isAi
                                ? 'border border-[#d3b46e]/60 bg-[#0e3c31] text-[#f3eddf]'
                                : isAdmin
                                  ? 'bg-[#d3b46e] text-[#031c17]'
                                  : 'border border-[#315348] bg-[#041f19] text-[#f3eddf]'
                            }`}
                          >
                            {isAi && (
                              <p className="mb-1 flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[.14em] text-[#d0ae68]">
                                <Sparkles size={10} /> {msg.customer_name || 'Gemini AI'}
                              </p>
                            )}
                            <p className="whitespace-pre-wrap break-words">{msg.message}</p>
                          </div>
                          <span className="mt-1 text-[9px] text-[#8a9990]">
                            {isAi ? 'AI Chatbot' : isAdmin ? 'Human Admin' : msg.customer_name || msg.phone} ·{' '}
                            {new Date(msg.created_at).toLocaleString()}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <form onSubmit={handleReplySubmit} className="flex gap-2 border-t border-[#24483d] bg-[#031c17] p-3">
                    <input
                      type="text"
                      value={replyDraft}
                      onChange={(e) => setReplyDraft(e.target.value)}
                      placeholder={`Reply to ${activeThreadPhone}...`}
                      className="flex-1 bg-transparent px-3 py-2 text-xs text-[#f3eddf] outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!replyDraft.trim()}
                      className="inline-flex items-center gap-1.5 bg-[#d3b46e] px-4 py-2 text-[10px] font-semibold uppercase tracking-[.14em] text-[#031c17] disabled:opacity-40"
                    >
                      <Send size={13} /> Reply
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        )}

        {/* TAB 6: GEMINI AI CHATBOT SETTINGS & PREFILLED KNOWLEDGE */}
        {tab === 'chatbot' && (
          <AdminChatbotTab
            token={token}
            initialSettings={chatbotSettings}
            onSettingsUpdated={setChatbotSettings}
            onNotice={setNotice}
            onToast={showToast}
          />
        )}

        {/* TAB 6: STORE & BRAND SETTINGS */}
        {tab === 'brand' && (
          <form onSubmit={saveBrandSettings} className="max-w-4xl space-y-5 border border-[#24483d] bg-[#072a22] p-6 text-xs">
            <h2 className="serif text-3xl">Homepage, Payment & Store Settings</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                Top Announcement Bar
                <input
                  value={brandForm.announcement}
                  onChange={(e) => setBrandForm({ ...brandForm, announcement: e.target.value })}
                  className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2"
                />
              </label>
              <label className="block">
                Bangla Tagline
                <input
                  value={brandForm.bangla_tagline}
                  onChange={(e) => setBrandForm({ ...brandForm, bangla_tagline: e.target.value })}
                  className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2"
                />
              </label>
              <label className="block">
                Hero Eyebrow
                <input
                  value={brandForm.hero_eyebrow}
                  onChange={(e) => setBrandForm({ ...brandForm, hero_eyebrow: e.target.value })}
                  className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2"
                />
              </label>
              <label className="block">
                Hero Title
                <input
                  value={brandForm.hero_title}
                  onChange={(e) => setBrandForm({ ...brandForm, hero_title: e.target.value })}
                  className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2"
                />
              </label>
              <label className="block">
                Hero Accent Word
                <input
                  value={brandForm.hero_accent}
                  onChange={(e) => setBrandForm({ ...brandForm, hero_accent: e.target.value })}
                  className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2"
                />
              </label>
              <label className="block sm:col-span-2">
                Hero Description
                <textarea
                  rows={2}
                  value={brandForm.hero_description}
                  onChange={(e) => setBrandForm({ ...brandForm, hero_description: e.target.value })}
                  className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2"
                />
              </label>
              <div className="sm:col-span-2 grid gap-4 sm:grid-cols-2">
                <AdminImageManager
                  mode="single"
                  token={token}
                  label="Homepage Hero Photo"
                  image={brandForm.hero_image}
                  onChange={(nextImage) => setBrandForm((f) => ({ ...f, hero_image: nextImage }))}
                  onError={(msg) => setNotice(msg)}
                />
                <AdminImageManager
                  mode="single"
                  token={token}
                  label="Brand Story Photo"
                  image={brandForm.story_image}
                  onChange={(nextImage) => setBrandForm((f) => ({ ...f, story_image: nextImage }))}
                  onError={(msg) => setNotice(msg)}
                />
              </div>
              <label className="block">
                bKash Send Money Number
                <input
                  value={brandForm.bkash_number}
                  onChange={(e) => setBrandForm({ ...brandForm, bkash_number: e.target.value })}
                  className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2 font-mono"
                />
              </label>
              <label className="block">
                Contact / WhatsApp Phone
                <input
                  value={brandForm.contact_phone}
                  onChange={(e) => setBrandForm({ ...brandForm, contact_phone: e.target.value, whatsapp_number: e.target.value })}
                  className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2"
                />
              </label>
              <label className="block">
                Contact Email
                <input
                  type="email"
                  value={brandForm.contact_email}
                  onChange={(e) => setBrandForm({ ...brandForm, contact_email: e.target.value })}
                  className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2"
                />
              </label>
              <label className="block">
                Studio Address
                <input
                  value={brandForm.studio_address}
                  onChange={(e) => setBrandForm({ ...brandForm, studio_address: e.target.value })}
                  className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2"
                />
              </label>
              <label className="block sm:col-span-2">
                Facebook Page URL
                <input
                  type="url"
                  value={brandForm.facebook_url}
                  onChange={(e) => setBrandForm({ ...brandForm, facebook_url: e.target.value })}
                  placeholder="https://www.facebook.com/manzoorbdltd/"
                  className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2"
                />
              </label>
              <label className="block sm:col-span-2">
                Bank Account Details Template (used by Admin when replying to International Clients via WhatsApp / Email)
                <textarea
                  rows={4}
                  value={brandForm.international_payment_info || ''}
                  onChange={(e) => setBrandForm({ ...brandForm, international_payment_info: e.target.value })}
                  className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2 font-mono text-[11px]"
                />
              </label>
              <label className="block sm:col-span-2">
                Story Body
                <textarea
                  rows={3}
                  value={brandForm.story_body}
                  onChange={(e) => setBrandForm({ ...brandForm, story_body: e.target.value })}
                  className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2"
                />
              </label>
            </div>

            <button
              type="submit"
              className="border border-[#d3b46e] bg-[#d3b46e] px-6 py-3 text-[10px] font-semibold uppercase tracking-[.16em] text-[#031c17]"
            >
              Save All Store Settings
            </button>

            {/* Instant WhatsApp Admin Order Notifications Panel */}
            <div className="mt-6 border border-[#d3b46e]/40 bg-[#041f19] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="mono text-[9px] uppercase tracking-[.18em] text-[#d0ae68]">Instant Phone Alerts</p>
                  <h3 className="serif mt-1 text-2xl text-[#f3eddf]">
                    WhatsApp Order Notifications ({notifStatus?.admin_whatsapp || '+8801534643289'})
                  </h3>
                </div>
                <button
                  type="button"
                  disabled={testingNotif}
                  onClick={async () => {
                    setTestingNotif(true);
                    setNotice('');
                    try {
                      const res = await sendAdminTestNotification(token);
                      if (res.ok) {
                        showToast(`Test order alert sent to ${res.admin_whatsapp}!`);
                      } else {
                        setNotice(
                          'WhatsApp push secret (WHATSAPP_CALLMEBOT_APIKEY) is not set on Cloudflare yet — follow the 30-second CallMeBot activation step to receive instant WhatsApp notifications on +8801534643289.',
                        );
                      }
                    } catch (err) {
                      setNotice(err instanceof Error ? err.message : 'Test notification failed.');
                    } finally {
                      setTestingNotif(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 border border-[#d3b46e] bg-[#d3b46e] px-4 py-2 text-[10px] font-semibold uppercase tracking-[.14em] text-[#031c17] disabled:opacity-60"
                >
                  <Bell size={13} /> {testingNotif ? 'Sending…' : 'Send Test Alert'}
                </button>
              </div>
              <div className="mt-3 grid gap-2 text-[11px] text-[#c5c3b6] sm:grid-cols-2">
                <p>
                  WhatsApp Push (CallMeBot):{' '}
                  <strong className={notifStatus?.whatsapp_callmebot_configured ? 'text-[#b9d9ba]' : 'text-[#e3c88f]'}>
                    {notifStatus?.whatsapp_callmebot_configured ? 'Active' : 'Needs WHATSAPP_CALLMEBOT_APIKEY secret'}
                  </strong>
                </p>
                <p>
                  WhatsApp Cloud API:{' '}
                  <strong className={notifStatus?.whatsapp_cloud_configured ? 'text-[#b9d9ba]' : 'text-[#9ea79d]'}>
                    {notifStatus?.whatsapp_cloud_configured ? 'Active' : 'Optional'}
                  </strong>
                </p>
                <p>
                  Admin Inbox Email (Brevo):{' '}
                  <strong className={notifStatus?.brevo_email_configured ? 'text-[#b9d9ba]' : 'text-[#e3c88f]'}>
                    {notifStatus?.brevo_email_configured ? 'Active (hello@manzoorbd.com)' : 'Needs BREVO_API_KEY secret'}
                  </strong>
                </p>
                <p>
                  Live Dashboard Auto-Alert: <strong className="text-[#b9d9ba]">Active (15s live check)</strong>
                </p>
              </div>
            </div>

            {/* Exclusive Collection Private Vault Invitation Code */}
            <div className="mt-6 border border-[#d3b46e]/40 bg-[#041f19] p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="mono flex items-center gap-1.5 text-[9px] uppercase tracking-[.18em] text-[#d0ae68]">
                    <Lock size={11} /> Private Jewelry Vault
                  </p>
                  <h3 className="serif mt-1 text-2xl text-[#f3eddf]">Exclusive Collection Invitation Code</h3>
                  <p className="mt-1 text-[11px] text-[#c5c3b6]">
                    Rotate the server-verified access code for{' '}
                    <span className="mono text-[#e3c88f]">https://manzoorbd.com/exclusive</span>. Rotating the code immediately
                    invalidates older visitor sessions.
                  </p>
                </div>
                <span
                  className={`mono border px-2.5 py-1 text-[10px] uppercase tracking-[.14em] ${
                    exclusiveSettings?.configured
                      ? 'border-[#7ec48f]/40 bg-[#0a3629] text-[#b9d9ba]'
                      : 'border-[#d3b46e]/40 bg-[#2b2211] text-[#e3c88f]'
                  }`}
                >
                  {exclusiveSettings?.configured
                    ? exclusiveSettings.source === 'admin'
                      ? 'Active · Custom Admin Code'
                      : 'Active · Environment Secret'
                    : 'Locked · No Code Set'}
                </span>
              </div>

              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
                <label className="block flex-1">
                  <span className="text-[11px] text-[#c5c3b6]">Set or Rotate Invitation Code (min 4 characters)</span>
                  <input
                    type="text"
                    value={exclusiveCodeDraft}
                    onChange={(e) => setExclusiveCodeDraft(e.target.value)}
                    placeholder="Enter new private invitation code"
                    autoComplete="off"
                    className="mt-1 w-full border border-[#315348] bg-[#031c17] px-3 py-2 text-xs text-[#f3eddf] placeholder:text-[#7f8c83]"
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={savingExclusiveCode || exclusiveCodeDraft.trim().length < 4}
                    onClick={async () => {
                      const trimmed = exclusiveCodeDraft.trim();
                      if (trimmed.length < 4) return;
                      setSavingExclusiveCode(true);
                      setNotice('');
                      try {
                        const res = await updateAdminExclusiveSettings(token, trimmed);
                        setExclusiveSettings({
                          configured: res.configured,
                          source: res.source,
                          has_admin_override: res.has_admin_override,
                          updated_at: new Date().toISOString(),
                        });
                        setExclusiveCodeDraft('');
                        showToast('Exclusive invitation code updated!');
                      } catch (err) {
                        setNotice(err instanceof Error ? err.message : 'Failed to update invitation code.');
                      } finally {
                        setSavingExclusiveCode(false);
                      }
                    }}
                    className="border border-[#d3b46e] bg-[#d3b46e] px-4 py-2 text-[10px] font-semibold uppercase tracking-[.14em] text-[#031c17] disabled:opacity-50"
                  >
                    {savingExclusiveCode ? 'Saving…' : 'Save New Code'}
                  </button>
                  {exclusiveSettings?.has_admin_override && (
                    <button
                      type="button"
                      disabled={savingExclusiveCode}
                      onClick={async () => {
                        setSavingExclusiveCode(true);
                        setNotice('');
                        try {
                          const res = await updateAdminExclusiveSettings(token, '');
                          setExclusiveSettings({
                            configured: res.configured,
                            source: res.source,
                            has_admin_override: res.has_admin_override,
                            updated_at: new Date().toISOString(),
                          });
                          showToast('Reverted to Cloudflare Environment Secret.');
                        } catch (err) {
                          setNotice(err instanceof Error ? err.message : 'Failed to reset invitation code.');
                        } finally {
                          setSavingExclusiveCode(false);
                        }
                      }}
                      className="border border-[#315348] bg-[#031c17] px-3 py-2 text-[10px] uppercase tracking-[.14em] text-[#c5c3b6] hover:border-[#d3b46e] disabled:opacity-50"
                    >
                      Use Env Secret
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText('https://manzoorbd.com/exclusive');
                      showToast('Copied https://manzoorbd.com/exclusive');
                    }}
                    className="inline-flex items-center gap-1.5 border border-[#315348] bg-[#031c17] px-3 py-2 text-[10px] uppercase tracking-[.14em] text-[#e3c88f] hover:border-[#d3b46e]"
                  >
                    <Copy size={12} /> Copy Link
                  </button>
                </div>
              </div>
              {exclusiveSettings?.updated_at && (
                <p className="mt-2 text-[10px] text-[#9ea79d]">
                  Last updated: {new Date(exclusiveSettings.updated_at).toLocaleString()}
                </p>
              )}
            </div>
          </form>
        )}

        {/* TAB 7: CONTACT INQUIRIES */}
        {tab === 'inquiries' && (
          <div className="space-y-3">
            <h2 className="serif text-3xl">Contact Form Inquiries ({inquiries.length})</h2>
            {inquiries.length === 0 ? (
              <p className="border border-[#24483d] bg-[#072a22] p-6 text-xs text-[#9ea79d]">No contact inquiries yet.</p>
            ) : (
              inquiries.map((inq) => (
                <div key={inq.id} className="border border-[#24483d] bg-[#072a22] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">
                        {inq.name} · <span className="text-[#d0ae68]">{inq.email}</span> {inq.phone && `· ${inq.phone}`}
                      </p>
                      <p className="text-[11px] text-[#9ea79d]">
                        {inq.subject || 'General'} · {new Date(inq.created_at).toLocaleString()}
                      </p>
                    </div>
                    <select
                      aria-label="Inquiry status"
                      value={inq.status}
                      onChange={async (e) => {
                        await updateAdminInquiry(token, inq.id, e.target.value as AdminInquiryRecord['status']);
                        showToast('Inquiry status updated');
                        void loadAll(token);
                      }}
                      className="border border-[#315348] bg-[#031c17] px-2.5 py-1.5 text-xs"
                    >
                      <option value="new">New</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                    </select>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-[#d0cbbb]">{inq.message}</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
