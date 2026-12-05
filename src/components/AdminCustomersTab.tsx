import {
  Check,
  Download,
  Edit3,
  ExternalLink,
  Filter,
  MessageCircle,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  createAdminCustomer,
  deleteAdminCustomer,
  formatBDT,
  formatWhatsAppUrl,
  getAdminCustomers,
  updateAdminCustomer,
  type CustomerRecord,
  type CustomerSource,
} from '@/lib/store-api';

type Props = {
  token: string;
  showToast: (msg: string) => void;
  onCustomersCount?: (count: number) => void;
};

const SOURCE_LABELS: Record<CustomerSource, string> = {
  order: 'Order',
  checkout_lead: 'Checkout Lead',
  chat: 'Live Chat',
  inquiry: 'Inquiry',
  manual: 'Manual',
};

function formatDateTime(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 16);
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function AdminCustomersTab({ token, showToast, onCustomersCount }: Props) {
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | CustomerSource>('all');

  // Add customer form
  const [showAddForm, setShowAddForm] = useState(false);
  const [addForm, setAddForm] = useState({ phone: '', name: '', email: '', address: '', notes: '' });
  const [savingAdd, setSavingAdd] = useState(false);

  // Edit customer inline state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({ phone: '', name: '', email: '', address: '', notes: '' });
  const [savingEdit, setSavingEdit] = useState(false);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await getAdminCustomers(token);
      setCustomers(list);
      onCustomersCount?.(list.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load customer database.');
    } finally {
      setLoading(false);
    }
  }, [token, onCustomersCount]);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (sourceFilter !== 'all' && c.source !== sourceFilter) return false;
      if (!q) return true;
      return (
        c.phone.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q) ||
        c.notes.toLowerCase().includes(q)
      );
    });
  }, [customers, search, sourceFilter]);

  const summary = useMemo(() => {
    const total = customers.length;
    const named = customers.filter((c) => Boolean(c.name.trim())).length;
    const buyers = customers.filter((c) => c.orders_count > 0).length;
    const lifetimeSpend = customers.reduce((sum, c) => sum + (c.total_spent || 0), 0);
    return { total, named, buyers, lifetimeSpend };
  }, [customers]);

  async function handleAddSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setSavingAdd(true);
    try {
      await createAdminCustomer(token, addForm);
      setAddForm({ phone: '', name: '', email: '', address: '', notes: '' });
      setShowAddForm(false);
      showToast('Customer saved to database');
      await loadCustomers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save customer.');
    } finally {
      setSavingAdd(false);
    }
  }

  function startEdit(c: CustomerRecord) {
    setEditingId(c.id);
    setEditForm({
      phone: c.phone,
      name: c.name,
      email: c.email,
      address: c.address,
      notes: c.notes,
    });
  }

  async function handleSaveEdit(id: number) {
    setSavingEdit(true);
    setError('');
    try {
      await updateAdminCustomer(token, id, editForm);
      setEditingId(null);
      showToast('Customer updated');
      await loadCustomers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update customer.');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete(c: CustomerRecord) {
    if (!window.confirm(`Remove customer ${c.name || c.phone} (${c.phone}) from the customer database?`)) return;
    setError('');
    try {
      await deleteAdminCustomer(token, c.id);
      showToast('Customer removed');
      await loadCustomers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete customer.');
    }
  }

  function handleExportCsv() {
    const headers = [
      'Phone Number',
      'Customer Name',
      'Email',
      'Address',
      'Source',
      'Orders',
      'Total Spent (BDT)',
      'Chat Messages',
      'Notes',
      'First Seen',
      'Last Seen',
    ];
    const rows = filtered.map((c) => [
      c.phone,
      c.name || '',
      c.email || '',
      c.address || '',
      SOURCE_LABELS[c.source] || c.source,
      c.orders_count,
      c.total_spent,
      c.messages_count,
      c.notes || '',
      c.first_seen_at,
      c.last_seen_at,
    ]);
    const csv = [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.map(escapeCsvCell).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `manzoor-customers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filtered.length} customers to CSV`);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-[#24483d] bg-[#072a22] p-5">
        <div>
          <p className="mono text-[9px] uppercase tracking-[.22em] text-[#d0ae68]">
            Unified Directory · Auto-Synced from Orders, Checkout, Chat &amp; Inquiries
          </p>
          <h2 className="serif mt-1 text-3xl text-[#f3eddf]">Customer Database</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 border border-[#d3b46e] bg-[#d3b46e] px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[.14em] text-[#031c17] hover:bg-[#e2c47f]"
          >
            <UserPlus size={13} />
            {showAddForm ? 'Close Form' : 'Add Customer'}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 border border-[#315348] bg-[#041d17] px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[.14em] text-[#e3c88f] hover:border-[#d3b46e] disabled:opacity-40"
          >
            <Download size={13} />
            Export CSV ({filtered.length})
          </button>
          <button
            type="button"
            onClick={() => void loadCustomers()}
            className="inline-flex items-center gap-1.5 border border-[#315348] bg-[#041d17] px-3 py-2 text-[10px] font-medium uppercase tracking-[.14em] text-[#d0cbbb] hover:border-[#d3b46e]"
          >
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="border border-[#24483d] bg-[#072a22] p-5">
          <p className="mono text-[9px] uppercase tracking-[.18em] text-[#d0ae68]">Total Customers</p>
          <p className="serif mt-2 text-4xl text-[#f3eddf]">{summary.total}</p>
          <p className="mt-1 text-[11px] text-[#9ea79d]">Unique deduplicated phone numbers</p>
        </div>
        <div className="border border-[#24483d] bg-[#072a22] p-5">
          <p className="mono text-[9px] uppercase tracking-[.18em] text-[#d0ae68]">With Name Captured</p>
          <p className="serif mt-2 text-4xl text-[#e3c88f]">{summary.named}</p>
          <p className="mt-1 text-[11px] text-[#9ea79d]">
            {summary.total > 0 ? Math.round((summary.named / summary.total) * 100) : 0}% named profiles
          </p>
        </div>
        <div className="border border-[#24483d] bg-[#072a22] p-5">
          <p className="mono text-[9px] uppercase tracking-[.18em] text-[#d0ae68]">Purchasing Clients</p>
          <p className="serif mt-2 text-4xl text-[#b9d9ba]">{summary.buyers}</p>
          <p className="mt-1 text-[11px] text-[#9ea79d]">Completed at least 1 active order</p>
        </div>
        <div className="border border-[#24483d] bg-[#072a22] p-5">
          <p className="mono text-[9px] uppercase tracking-[.18em] text-[#d0ae68]">Total Client Spend</p>
          <p className="serif mt-2 text-4xl text-[#f3eddf]">{formatBDT(summary.lifetimeSpend)}</p>
          <p className="mt-1 text-[11px] text-[#9ea79d]">Combined lifetime revenue</p>
        </div>
      </div>

      {/* Manual Add Customer Form */}
      {showAddForm && (
        <form onSubmit={handleAddSubmit} className="border border-[#d3b46e]/60 bg-[#072a22] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="serif text-2xl text-[#f3eddf]">Add or Update Customer</h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-xs text-[#9ea79d] hover:text-white"
            >
              <X size={16} />
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
              Phone Number *
              <input
                required
                type="tel"
                value={addForm.phone}
                onChange={(e) => setAddForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="017XXXXXXXX"
                className="mt-1.5 w-full border border-[#315348] bg-[#041d17] px-3 py-2 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
              />
            </label>
            <label className="text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
              Customer Name (optional)
              <input
                type="text"
                value={addForm.name}
                onChange={(e) => setAddForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Nusrat Jahan"
                className="mt-1.5 w-full border border-[#315348] bg-[#041d17] px-3 py-2 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
              />
            </label>
            <label className="text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
              Email (optional)
              <input
                type="email"
                value={addForm.email}
                onChange={(e) => setAddForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="client@example.com"
                className="mt-1.5 w-full border border-[#315348] bg-[#041d17] px-3 py-2 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
              />
            </label>
            <label className="text-[10px] uppercase tracking-[.14em] text-[#d0cbbb] sm:col-span-2">
              Address (optional)
              <input
                type="text"
                value={addForm.address}
                onChange={(e) => setAddForm((f) => ({ ...f, address: e.target.value }))}
                placeholder="Gulshan, Dhaka"
                className="mt-1.5 w-full border border-[#315348] bg-[#041d17] px-3 py-2 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
              />
            </label>
            <label className="text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
              Notes (optional)
              <input
                type="text"
                value={addForm.notes}
                onChange={(e) => setAddForm((f) => ({ ...f, notes: e.target.value }))}
                placeholder="VIP client / prefers emerald leather"
                className="mt-1.5 w-full border border-[#315348] bg-[#041d17] px-3 py-2 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
              />
            </label>
          </div>
          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              disabled={savingAdd}
              className="inline-flex items-center gap-1.5 border border-[#d3b46e] bg-[#d3b46e] px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[.16em] text-[#031c17] hover:bg-[#e2c47f] disabled:opacity-50"
            >
              <Plus size={13} />
              {savingAdd ? 'Saving…' : 'Save Customer'}
            </button>
          </div>
        </form>
      )}

      {error && (
        <div className="border border-[#a8514a] bg-[#361614] px-4 py-3 text-xs text-[#f8c4be]">
          {error}
        </div>
      )}

      {/* Search & Source Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-[#24483d] bg-[#072a22] p-4">
        <div className="relative">
          <Search size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9ea79d]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search phone number, name, email, or notes..."
            className="w-72 border border-[#315348] bg-[#041d17] py-2 pl-8 pr-3 text-xs text-[#f3eddf] outline-none focus:border-[#d3b46e]"
          />
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 border border-[#24483d] bg-[#041d17] p-0.5">
          <Filter size={12} className="ml-2 text-[#9ea79d]" />
          {(['all', 'order', 'checkout_lead', 'chat', 'inquiry', 'manual'] as const).map((src) => (
            <button
              key={src}
              type="button"
              onClick={() => setSourceFilter(src)}
              className={`px-2.5 py-1 text-[10px] font-medium uppercase tracking-[.12em] ${
                sourceFilter === src ? 'bg-[#d3b46e] text-[#031c17]' : 'text-[#c5c3b6] hover:text-white'
              }`}
            >
              {src === 'all' ? 'All' : SOURCE_LABELS[src]}
            </button>
          ))}
        </div>
      </div>

      {/* Customer Directory Table */}
      <div className="overflow-x-auto border border-[#24483d] bg-[#072a22]">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#9ea79d]">
            <Users size={24} className="mx-auto mb-2 text-[#589c86]" />
            {customers.length === 0
              ? 'No customers saved yet. Every phone number (and name when available) from orders, checkout leads, live chat, or inquiries is automatically stored here.'
              : 'No customers match your current search or filter.'}
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#24483d] bg-[#041d17] text-[10px] uppercase tracking-[.14em] text-[#d0ae68]">
              <tr>
                <th className="p-3">Phone Number</th>
                <th className="p-3">Name &amp; Contact</th>
                <th className="p-3">Source</th>
                <th className="p-3 text-right">Orders / Spend</th>
                <th className="p-3">Last Seen</th>
                <th className="p-3">Notes</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#183f35]">
              {filtered.map((c) => {
                const isEditing = editingId === c.id;
                const waUrl = formatWhatsAppUrl(
                  c.phone,
                  `Assalamu Alaikum${c.name ? ` ${c.name}` : ''}, greetings from MANZOOR Gulshan Studio!`,
                  false,
                );

                if (isEditing) {
                  return (
                    <tr key={c.id} className="bg-[#0b352a]">
                      <td className="p-3">
                        <input
                          type="tel"
                          value={editForm.phone}
                          onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                          className="w-36 border border-[#d3b46e] bg-[#041d17] px-2 py-1.5 font-mono text-xs text-[#f3eddf]"
                        />
                      </td>
                      <td className="space-y-1.5 p-3">
                        <input
                          type="text"
                          value={editForm.name}
                          onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                          placeholder="Customer Name"
                          className="w-48 border border-[#315348] bg-[#041d17] px-2 py-1 text-xs text-[#f3eddf]"
                        />
                        <input
                          type="email"
                          value={editForm.email}
                          onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
                          placeholder="Email"
                          className="block w-48 border border-[#315348] bg-[#041d17] px-2 py-1 text-xs text-[#f3eddf]"
                        />
                        <input
                          type="text"
                          value={editForm.address}
                          onChange={(e) => setEditForm((f) => ({ ...f, address: e.target.value }))}
                          placeholder="Address"
                          className="block w-48 border border-[#315348] bg-[#041d17] px-2 py-1 text-xs text-[#f3eddf]"
                        />
                      </td>
                      <td className="p-3 text-[11px] text-[#9ea79d]">{SOURCE_LABELS[c.source]}</td>
                      <td className="p-3 text-right font-mono text-[11px] text-[#d0cbbb]">
                        {c.orders_count} · {formatBDT(c.total_spent)}
                      </td>
                      <td className="p-3 text-[11px] text-[#9ea79d]">{formatDateTime(c.last_seen_at)}</td>
                      <td className="p-3">
                        <input
                          type="text"
                          value={editForm.notes}
                          onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))}
                          placeholder="Add client note..."
                          className="w-44 border border-[#315348] bg-[#041d17] px-2 py-1 text-xs text-[#f3eddf]"
                        />
                      </td>
                      <td className="p-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={savingEdit}
                            onClick={() => void handleSaveEdit(c.id)}
                            className="inline-flex items-center gap-1 border border-[#d3b46e] bg-[#d3b46e] px-2.5 py-1 text-[10px] font-semibold uppercase text-[#031c17]"
                          >
                            <Check size={12} /> Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="border border-[#315348] px-2 py-1 text-[10px] uppercase text-[#c5c3b6]"
                          >
                            Cancel
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                }

                return (
                  <tr key={c.id} className="align-top hover:bg-[#0a352b]">
                    <td className="p-3 font-mono text-xs font-semibold text-[#e3c88f]">
                      <span className="inline-flex items-center gap-1.5">
                        <Phone size={11} className="text-[#9ea79d]" />
                        {c.phone}
                      </span>
                    </td>
                    <td className="p-3">
                      <p className="font-semibold text-[#f3eddf]">
                        {c.name ? c.name : <span className="italic text-[#8d9c92]">Name not provided</span>}
                      </p>
                      {c.email && <p className="mt-0.5 text-[11px] text-[#c5c3b6]">{c.email}</p>}
                      {c.address && (
                        <p className="mt-0.5 max-w-[220px] text-[11px] text-[#9ea79d]">{c.address}</p>
                      )}
                    </td>
                    <td className="p-3">
                      <span
                        className={`inline-block border px-2 py-0.5 text-[10px] uppercase tracking-[.12em] ${
                          c.source === 'order'
                            ? 'border-[#589c86] bg-[#0b3328] text-[#b9d9ba]'
                            : c.source === 'checkout_lead'
                              ? 'border-[#d3b46e]/60 bg-[#2a2515] text-[#e3c88f]'
                              : 'border-[#315348] bg-[#041d17] text-[#c5c3b6]'
                        }`}
                      >
                        {SOURCE_LABELS[c.source] || c.source}
                      </span>
                      {c.messages_count > 0 && (
                        <p className="mt-1 text-[10px] text-[#9ea79d]">{c.messages_count} chat msg(s)</p>
                      )}
                    </td>
                    <td className="p-3 text-right font-mono">
                      <p className="font-semibold text-[#f3eddf]">{c.orders_count} order(s)</p>
                      <p className="text-[11px] text-[#e3c88f]">{formatBDT(c.total_spent)}</p>
                    </td>
                    <td className="p-3 text-[11px] text-[#c5c3b6]">{formatDateTime(c.last_seen_at)}</td>
                    <td className="max-w-[180px] p-3 text-[11px] text-[#c5c3b6]">
                      {c.notes || <span className="text-[#708178]">—</span>}
                    </td>
                    <td className="p-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noreferrer"
                            title="Message on WhatsApp"
                            className="inline-flex items-center gap-1 border border-[#589c86] bg-[#0b3328] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[.1em] text-[#b9d9ba] hover:border-[#d3b46e] hover:text-[#e3c88f]"
                          >
                            <MessageCircle size={11} />
                            WA
                            <ExternalLink size={9} />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => startEdit(c)}
                          title="Edit customer"
                          className="border border-[#315348] bg-[#041d17] p-1.5 text-[#d0cbbb] hover:border-[#d3b46e] hover:text-[#e3c88f]"
                        >
                          <Edit3 size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(c)}
                          title="Remove customer"
                          className="border border-[#4f2d2b] bg-[#2a1514] p-1.5 text-[#f0a69b] hover:bg-[#3f1f1d]"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
