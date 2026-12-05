import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Building2,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  Mail,
  MapPin,
  MessageCircle,
  Palette,
  Phone,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  bulkAdminContacts,
  createAdminContact,
  deleteAdminContact,
  exportAdminContactsCsv,
  formatWhatsAppUrl,
  getAdminContacts,
  updateAdminContact,
  type ContactRecord,
  type ContactRole,
  type ContactsListResponse,
  type ContactStatus,
} from '@/lib/store-api';

type RoleFilter = 'All' | ContactRole;
type SortField = 'created_at' | 'full_name' | 'status';
type SortOrder = 'asc' | 'desc';

type Props = {
  token: string;
  showToast: (msg: string) => void;
  onContactsCount?: (count: number) => void;
};

type ContactFormState = {
  contact_type: ContactRole;
  full_name: string;
  email: string;
  phone: string;
  country_city: string;
  status: ContactStatus;
  customer_tier: string;
  shipping_address: string;
  company_name: string;
  production_category: string;
  moq: string;
  brand_or_studio_name: string;
  specialization: string;
  portfolio_url: string;
  notes: string;
};

const EMPTY_FORM: ContactFormState = {
  contact_type: 'Customer',
  full_name: '',
  email: '',
  phone: '',
  country_city: '',
  status: 'Active',
  customer_tier: 'Standard',
  shipping_address: '',
  company_name: '',
  production_category: '',
  moq: '',
  brand_or_studio_name: '',
  specialization: '',
  portfolio_url: '',
  notes: '',
};

function formFromContact(c: ContactRecord): ContactFormState {
  return {
    contact_type: c.contact_type,
    full_name: c.full_name,
    email: c.email,
    phone: c.phone,
    country_city: c.country_city,
    status: c.status,
    customer_tier: c.customer_tier || 'Standard',
    shipping_address: c.shipping_address,
    company_name: c.company_name,
    production_category: c.production_category,
    moq: c.moq,
    brand_or_studio_name: c.brand_or_studio_name,
    specialization: c.specialization,
    portfolio_url: c.portfolio_url,
    notes: c.notes,
  };
}

function formatShortDate(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatContactId(id: number): string {
  return `#${String(id).padStart(4, '0')}`;
}

function RoleBadge({ role }: { role: ContactRole }) {
  const styles: Record<ContactRole, string> = {
    Customer: 'border-[#589c86] bg-[#0b3328] text-[#b9d9ba]',
    Manufacturer: 'border-[#d3b46e] bg-[#2a2414] text-[#e3c88f]',
    'Fashion Designer': 'border-[#b982a4] bg-[#2c1927] text-[#ecc4dd]',
  };
  return (
    <span className={`inline-flex items-center gap-1 border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[.1em] ${styles[role]}`}>
      {role === 'Manufacturer' ? <Building2 size={10} /> : role === 'Fashion Designer' ? <Palette size={10} /> : <Users size={10} />}
      {role}
    </span>
  );
}

export function AdminContactsTab({ token, showToast, onContactsCount }: Props) {
  // Query state
  const [role, setRole] = useState<RoleFilter>('All');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | ContactStatus>('');
  const [locationFilter, setLocationFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('created_at');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState<10 | 25 | 50 | 100>(25);

  // Data state
  const [data, setData] = useState<ContactsListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  // Selection & Bulk Actions
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkMenuOpen, setBulkMenuOpen] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);

  // Add Contact Modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addForm, setAddForm] = useState<ContactFormState>(EMPTY_FORM);
  const [savingAdd, setSavingAdd] = useState(false);
  const [addError, setAddError] = useState('');

  // Slide-Over View / Quick Edit Drawer
  const [drawerContact, setDrawerContact] = useState<ContactRecord | null>(null);
  const [drawerForm, setDrawerForm] = useState<ContactFormState>(EMPTY_FORM);
  const [savingDrawer, setSavingDrawer] = useState(false);
  const [drawerError, setDrawerError] = useState('');

  // Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState<{ mode: 'single'; contact: ContactRecord } | { mode: 'bulk'; ids: number[] } | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Debounce search input (300ms)
  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const fetchContacts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getAdminContacts(token, {
        role,
        search: debouncedSearch,
        status: statusFilter,
        country_city: locationFilter,
        date_from: dateFrom,
        date_to: dateTo,
        page,
        limit,
        sort_by: sortBy,
        order: sortOrder,
      });
      setData(res);
      onContactsCount?.(res.counts.all);
      setSelectedIds([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load contacts.');
    } finally {
      setLoading(false);
    }
  }, [token, role, debouncedSearch, statusFilter, locationFilter, dateFrom, dateTo, page, limit, sortBy, sortOrder, onContactsCount]);

  useEffect(() => {
    void fetchContacts();
  }, [fetchContacts]);

  const items = data?.items ?? [];
  const counts = data?.counts ?? { all: 0, Customer: 0, Manufacturer: 0, 'Fashion Designer': 0 };
  const locations = data?.locations ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.total_pages ?? 1;

  const allOnPageSelected = items.length > 0 && items.every((it) => selectedIds.includes(it.id));

  function toggleSelectAll() {
    if (allOnPageSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(items.map((it) => it.id));
    }
  }

  function toggleRowSelection(id: number) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function handleSort(field: SortField) {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortOrder(field === 'full_name' ? 'asc' : 'desc');
    }
    setPage(1);
  }

  function openAddModal() {
    setAddError('');
    setAddForm({
      ...EMPTY_FORM,
      contact_type: role === 'All' ? 'Customer' : role,
    });
    setAddModalOpen(true);
  }

  async function handleCreateContact(event: FormEvent) {
    event.preventDefault();
    setSavingAdd(true);
    setAddError('');
    try {
      await createAdminContact(token, addForm);
      setAddModalOpen(false);
      showToast(`${addForm.contact_type} contact added`);
      await fetchContacts();
    } catch (err) {
      setAddError(err instanceof Error ? err.message : 'Could not add contact.');
    } finally {
      setSavingAdd(false);
    }
  }

  function openDrawer(contact: ContactRecord) {
    setDrawerError('');
    setDrawerContact(contact);
    setDrawerForm(formFromContact(contact));
  }

  async function handleSaveDrawer(event: FormEvent) {
    event.preventDefault();
    if (!drawerContact) return;
    setSavingDrawer(true);
    setDrawerError('');
    try {
      const updated = await updateAdminContact(token, drawerContact.id, drawerForm);
      setDrawerContact(updated);
      setDrawerForm(formFromContact(updated));
      showToast('Contact changes saved');
      await fetchContacts();
    } catch (err) {
      setDrawerError(err instanceof Error ? err.message : 'Could not save changes.');
    } finally {
      setSavingDrawer(false);
    }
  }

  async function handleToggleStatus(contact: ContactRecord) {
    const nextStatus: ContactStatus = contact.status === 'Active' ? 'Pending' : 'Active';
    setTogglingId(contact.id);
    try {
      await updateAdminContact(token, contact.id, { status: nextStatus });
      showToast(`Status updated to ${nextStatus}`);
      await fetchContacts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update status.');
    } finally {
      setTogglingId(null);
    }
  }

  async function handleBulkAction(action: 'activate' | 'pending' | 'delete') {
    setBulkMenuOpen(false);
    if (selectedIds.length === 0) return;
    if (action === 'delete') {
      setDeleteTarget({ mode: 'bulk', ids: [...selectedIds] });
      return;
    }
    setBulkBusy(true);
    setError('');
    try {
      await bulkAdminContacts(token, action, selectedIds);
      showToast(`${selectedIds.length} contact(s) set to ${action === 'activate' ? 'Active' : 'Pending'}`);
      await fetchContacts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bulk action failed.');
    } finally {
      setBulkBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    try {
      if (deleteTarget.mode === 'single') {
        await deleteAdminContact(token, deleteTarget.contact.id);
        if (drawerContact?.id === deleteTarget.contact.id) setDrawerContact(null);
        showToast('Contact deleted');
      } else {
        await bulkAdminContacts(token, 'delete', deleteTarget.ids);
        if (drawerContact && deleteTarget.ids.includes(drawerContact.id)) setDrawerContact(null);
        showToast(`${deleteTarget.ids.length} contact(s) deleted`);
      }
      setDeleteTarget(null);
      await fetchContacts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setDeleting(false);
    }
  }

  async function handleExportCsv() {
    setExporting(true);
    setError('');
    try {
      const blob = await exportAdminContactsCsv(token, {
        role,
        search: debouncedSearch,
        status: statusFilter,
        country_city: locationFilter,
        date_from: dateFrom,
        date_to: dateTo,
        sort_by: sortBy,
        order: sortOrder,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `manzoor-contacts-${role.toLowerCase().replace(/\s+/g, '-')}-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Filtered contacts exported as CSV');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'CSV export failed.');
    } finally {
      setExporting(false);
    }
  }

  function resetFilters() {
    setRole('All');
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('');
    setLocationFilter('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  }

  const hasActiveFilters = Boolean(
    role !== 'All' || debouncedSearch || statusFilter || locationFilter || dateFrom || dateTo,
  );

  function renderSortIcon(field: SortField) {
    if (sortBy !== field) return <ArrowUpDown size={11} className="opacity-50" />;
    return sortOrder === 'asc' ? <ArrowUp size={11} className="text-[#e3c88f]" /> : <ArrowDown size={11} className="text-[#e3c88f]" />;
  }

  function getCondensedKeyInfo(c: ContactRecord): string {
    if (c.contact_type === 'Manufacturer') {
      return [c.company_name, c.production_category, c.moq ? `MOQ: ${c.moq}` : ''].filter(Boolean).join(' · ') || '—';
    }
    if (c.contact_type === 'Fashion Designer') {
      return [c.brand_or_studio_name, c.specialization].filter(Boolean).join(' · ') || '—';
    }
    return [c.customer_tier, c.shipping_address ? c.shipping_address.slice(0, 42) : ''].filter(Boolean).join(' · ') || 'Standard';
  }

  const dynamicColCount = role === 'Customer' ? 2 : role === 'Manufacturer' ? 3 : role === 'Fashion Designer' ? 3 : 1;
  const totalCols = 7 + dynamicColCount;

  return (
    <div className="space-y-5">
      {/* Header & Primary Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-[#24483d] bg-[#072a22] p-5">
        <div>
          <p className="mono text-[9px] uppercase tracking-[.22em] text-[#d0ae68]">
            Unified Directory · Customers, Manufacturers &amp; Fashion Designers
          </p>
          <h2 className="serif mt-1 text-3xl text-[#f3eddf]">Contacts Database</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.length > 0 && (
            <div className="relative">
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => setBulkMenuOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 border border-[#d3b46e] bg-[#163d32] px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[.14em] text-[#e3c88f] hover:bg-[#1e4d40]"
              >
                Bulk Actions ({selectedIds.length})
                <ChevronDown size={12} />
              </button>
              {bulkMenuOpen && (
                <div className="absolute right-0 z-20 mt-1 w-48 border border-[#315348] bg-[#041d17] py-1 shadow-2xl">
                  <button
                    type="button"
                    onClick={() => void handleBulkAction('activate')}
                    className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-xs text-[#b9d9ba] hover:bg-[#0c352a]"
                  >
                    <UserCheck size={13} /> Bulk Activate
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleBulkAction('pending')}
                    className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-xs text-[#e3c88f] hover:bg-[#0c352a]"
                  >
                    <RefreshCw size={13} /> Mark Pending
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleBulkAction('delete')}
                    className="flex w-full items-center gap-2 border-t border-[#24483d] px-3.5 py-2 text-left text-xs text-[#f0a69b] hover:bg-[#2a1514]"
                  >
                    <Trash2 size={13} /> Bulk Delete
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 border border-[#d3b46e] bg-[#d3b46e] px-4 py-2 text-[10px] font-semibold uppercase tracking-[.15em] text-[#031c17] hover:bg-[#e2c47f]"
          >
            <Plus size={13} /> Add Contact
          </button>

          <button
            type="button"
            disabled={exporting || total === 0}
            onClick={() => void handleExportCsv()}
            className="inline-flex items-center gap-1.5 border border-[#315348] bg-[#041d17] px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[.14em] text-[#e3c88f] hover:border-[#d3b46e] disabled:opacity-40"
          >
            <Download size={13} />
            {exporting ? 'Exporting…' : 'Export CSV'}
          </button>

          <button
            type="button"
            onClick={() => void fetchContacts()}
            className="inline-flex items-center gap-1.5 border border-[#315348] bg-[#041d17] px-3 py-2 text-[10px] uppercase tracking-[.14em] text-[#d0cbbb] hover:border-[#d3b46e]"
          >
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {/* Role Filter Tabs / Pills with Live Record Counts */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'All', label: 'All', count: counts.all },
            { id: 'Customer', label: 'Customer', count: counts.Customer },
            { id: 'Manufacturer', label: 'Manufacturer', count: counts.Manufacturer },
            { id: 'Fashion Designer', label: 'Fashion Designer', count: counts['Fashion Designer'] },
          ] as Array<{ id: RoleFilter; label: string; count: number }>
        ).map((pill) => {
          const active = role === pill.id;
          return (
            <button
              key={pill.id}
              type="button"
              onClick={() => {
                setRole(pill.id);
                setPage(1);
              }}
              className={`inline-flex items-center gap-2 border px-4 py-2 text-[10px] font-semibold uppercase tracking-[.15em] transition ${
                active
                  ? 'border-[#d3b46e] bg-[#d3b46e] text-[#031c17]'
                  : 'border-[#24483d] bg-[#072a22] text-[#d0cbbb] hover:border-[#d3b46e] hover:text-[#f3eddf]'
              }`}
            >
              <span>{pill.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                  active ? 'bg-[#031c17] text-[#e3c88f]' : 'bg-[#041d17] text-[#e3c88f]'
                }`}
              >
                {pill.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Dropdown Filters Toolbar */}
      <div className="grid gap-3 border border-[#24483d] bg-[#072a22] p-4 md:grid-cols-2 xl:grid-cols-[1.6fr_.7fr_.9fr_.75fr_.75fr]">
        <div className="relative">
          <Search size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9ea79d]" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name, email, phone, company, or studio..."
            className="w-full border border-[#315348] bg-[#041d17] py-2 pl-8 pr-3 text-xs text-[#f3eddf] outline-none focus:border-[#d3b46e]"
          />
        </div>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as '' | ContactStatus);
            setPage(1);
          }}
          className="border border-[#315348] bg-[#041d17] px-3 py-2 text-xs text-[#f3eddf] outline-none focus:border-[#d3b46e]"
        >
          <option value="">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Pending">Pending</option>
        </select>

        <select
          aria-label="Filter by location"
          value={locationFilter}
          onChange={(e) => {
            setLocationFilter(e.target.value);
            setPage(1);
          }}
          className="border border-[#315348] bg-[#041d17] px-3 py-2 text-xs text-[#f3eddf] outline-none focus:border-[#d3b46e]"
        >
          <option value="">All Locations</option>
          {locations.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>

        <input
          type="date"
          aria-label="Created from date"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            setPage(1);
          }}
          className="border border-[#315348] bg-[#041d17] px-2.5 py-2 text-xs text-[#f3eddf] outline-none focus:border-[#d3b46e]"
        />

        <div className="flex items-center gap-2">
          <input
            type="date"
            aria-label="Created to date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            className="w-full border border-[#315348] bg-[#041d17] px-2.5 py-2 text-xs text-[#f3eddf] outline-none focus:border-[#d3b46e]"
          />
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              title="Reset all filters"
              className="shrink-0 border border-[#315348] bg-[#041d17] p-2 text-[#e3c88f] hover:border-[#d3b46e]"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* API Error Alert */}
      {error && (
        <div className="flex items-center justify-between gap-3 border border-[#a8514a] bg-[#361614] px-4 py-3 text-xs text-[#f8c4be]">
          <span className="inline-flex items-center gap-2">
            <AlertTriangle size={14} /> {error}
          </span>
          <button type="button" onClick={() => setError('')} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Data Table */}
      <div className="overflow-x-auto border border-[#24483d] bg-[#072a22]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#24483d] bg-[#041d17] text-[10px] uppercase tracking-[.14em] text-[#d0ae68]">
            <tr>
              <th className="w-10 p-3">
                <input
                  type="checkbox"
                  aria-label="Select all contacts on page"
                  checked={allOnPageSelected}
                  onChange={toggleSelectAll}
                  className="h-3.5 w-3.5 accent-[#d3b46e]"
                />
              </th>
              <th className="p-3">ID</th>
              <th className="p-3">
                <button
                  type="button"
                  onClick={() => handleSort('full_name')}
                  className="inline-flex items-center gap-1 uppercase hover:text-white"
                >
                  Name &amp; Contact {renderSortIcon('full_name')}
                </button>
              </th>
              <th className="p-3">Role</th>
              <th className="p-3">Location</th>

              {/* Dynamic Role-Specific Column Headers */}
              {role === 'All' && <th className="p-3">Key Info</th>}
              {role === 'Customer' && (
                <>
                  <th className="p-3">Tier</th>
                  <th className="p-3">Shipping Address</th>
                </>
              )}
              {role === 'Manufacturer' && (
                <>
                  <th className="p-3">Company</th>
                  <th className="p-3">Production Category</th>
                  <th className="p-3">MOQ</th>
                </>
              )}
              {role === 'Fashion Designer' && (
                <>
                  <th className="p-3">Brand / Studio</th>
                  <th className="p-3">Specialization</th>
                  <th className="p-3">Portfolio</th>
                </>
              )}

              <th className="p-3">
                <button
                  type="button"
                  onClick={() => handleSort('status')}
                  className="inline-flex items-center gap-1 uppercase hover:text-white"
                >
                  Status {renderSortIcon('status')}
                </button>
              </th>
              <th className="p-3">
                <button
                  type="button"
                  onClick={() => handleSort('created_at')}
                  className="inline-flex items-center gap-1 uppercase hover:text-white"
                >
                  Created {renderSortIcon('created_at')}
                </button>
              </th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#183f35]">
            {/* Skeleton Loading State */}
            {loading && items.length === 0 ? (
              Array.from({ length: 6 }).map((_, idx) => (
                <tr key={`skeleton-${idx}`}>
                  <td colSpan={totalCols} className="p-3">
                    <div className="h-7 w-full animate-pulse bg-[#0d3b30]" />
                  </td>
                </tr>
              ))
            ) : items.length === 0 ? (
              /* Empty State */
              <tr>
                <td colSpan={totalCols} className="p-12 text-center">
                  <Users size={26} className="mx-auto text-[#589c86]" />
                  <p className="mt-2 font-medium text-[#f3eddf]">No contacts found</p>
                  <p className="mt-1 text-[11px] text-[#9ea79d]">
                    {hasActiveFilters
                      ? 'Try adjusting or clearing your active search and filters.'
                      : 'Add your first Customer, Manufacturer, or Fashion Designer — storefront buyers are also auto-synced here.'}
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="border border-[#315348] bg-[#041d17] px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[.14em] text-[#e3c88f] hover:border-[#d3b46e]"
                      >
                        Clear Filters
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={openAddModal}
                      className="inline-flex items-center gap-1.5 border border-[#d3b46e] bg-[#d3b46e] px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[.14em] text-[#031c17]"
                    >
                      <Plus size={12} /> Add Contact
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              items.map((contact) => {
                const checked = selectedIds.includes(contact.id);
                const waUrl = contact.phone
                  ? formatWhatsAppUrl(
                      contact.phone,
                      `Assalamu Alaikum${contact.full_name ? ` ${contact.full_name}` : ''}, greetings from MANZOOR Gulshan Studio.`,
                      false,
                    )
                  : '';

                return (
                  <tr
                    key={contact.id}
                    onClick={() => openDrawer(contact)}
                    className={`cursor-pointer align-top transition hover:bg-[#0a352b] ${checked ? 'bg-[#0b382d]' : ''}`}
                  >
                    <td
                      className="p-3"
                      onClick={(e) => {
                        e.stopPropagation();
                      }}
                    >
                      <input
                        type="checkbox"
                        aria-label={`Select contact ${contact.full_name || contact.phone || contact.id}`}
                        checked={checked}
                        onChange={() => toggleRowSelection(contact.id)}
                        className="h-3.5 w-3.5 accent-[#d3b46e]"
                      />
                    </td>

                    <td className="p-3 font-mono text-[11px] text-[#9ea79d]">{formatContactId(contact.id)}</td>

                    <td className="p-3">
                      <p className="font-semibold text-[#f3eddf]">
                        {contact.full_name || <span className="italic text-[#8d9c92]">Name not provided</span>}
                      </p>
                      {contact.email && (
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#c5c3b6]">
                          <Mail size={10} className="shrink-0 text-[#8d9c92]" />
                          {contact.email}
                        </p>
                      )}
                      {contact.phone && (
                        <p className="mt-0.5 flex items-center gap-1 font-mono text-[11px] text-[#e3c88f]">
                          <Phone size={10} className="shrink-0 text-[#9ea79d]" />
                          {contact.phone}
                        </p>
                      )}
                    </td>

                    <td className="p-3">
                      <RoleBadge role={contact.contact_type} />
                    </td>

                    <td className="p-3 text-[11px] text-[#d0cbbb]">
                      {contact.country_city ? (
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={10} className="shrink-0 text-[#9ea79d]" />
                          {contact.country_city}
                        </span>
                      ) : (
                        <span className="text-[#708178]">—</span>
                      )}
                    </td>

                    {/* Dynamic Role-Specific Cells */}
                    {role === 'All' && (
                      <td className="max-w-[220px] p-3 text-[11px] text-[#c5c3b6]">
                        {getCondensedKeyInfo(contact)}
                      </td>
                    )}

                    {role === 'Customer' && (
                      <>
                        <td className="p-3">
                          <span className="border border-[#315348] bg-[#041d17] px-2 py-0.5 text-[10px] uppercase tracking-[.1em] text-[#e3c88f]">
                            {contact.customer_tier || 'Standard'}
                          </span>
                        </td>
                        <td className="max-w-[220px] p-3 text-[11px] text-[#c5c3b6]">
                          {contact.shipping_address || <span className="text-[#708178]">—</span>}
                        </td>
                      </>
                    )}

                    {role === 'Manufacturer' && (
                      <>
                        <td className="p-3 font-medium text-[#f3eddf]">
                          {contact.company_name || <span className="text-[#708178]">—</span>}
                        </td>
                        <td className="p-3 text-[11px] text-[#d0cbbb]">
                          {contact.production_category || <span className="text-[#708178]">—</span>}
                        </td>
                        <td className="p-3 font-mono text-[11px] text-[#e3c88f]">
                          {contact.moq || <span className="text-[#708178]">—</span>}
                        </td>
                      </>
                    )}

                    {role === 'Fashion Designer' && (
                      <>
                        <td className="p-3 font-medium text-[#f3eddf]">
                          {contact.brand_or_studio_name || <span className="text-[#708178]">—</span>}
                        </td>
                        <td className="p-3 text-[11px] text-[#d0cbbb]">
                          {contact.specialization || <span className="text-[#708178]">—</span>}
                        </td>
                        <td
                          className="p-3"
                          onClick={(e) => {
                            e.stopPropagation();
                          }}
                        >
                          {contact.portfolio_url ? (
                            <a
                              href={contact.portfolio_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-[#e3c88f] underline hover:text-white"
                            >
                              Portfolio <ExternalLink size={10} />
                            </a>
                          ) : (
                            <span className="text-[#708178]">—</span>
                          )}
                        </td>
                      </>
                    )}

                    <td
                      className="p-3"
                      onClick={(e) => {
                        e.stopPropagation();
                      }}
                    >
                      <button
                        type="button"
                        disabled={togglingId === contact.id}
                        onClick={() => void handleToggleStatus(contact)}
                        title="Click to toggle Active / Pending"
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[.1em] transition ${
                          contact.status === 'Active'
                            ? 'border-[#589c86] bg-[#0b3328] text-[#b9d9ba] hover:border-[#d3b46e]'
                            : 'border-[#a87c4a] bg-[#2a1d14] text-[#f3cfa0] hover:border-[#d3b46e]'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            contact.status === 'Active' ? 'bg-[#6ee7b7]' : 'bg-[#fbbf24]'
                          }`}
                        />
                        {contact.status}
                      </button>
                    </td>

                    <td className="p-3 font-mono text-[11px] text-[#9ea79d]">
                      {formatShortDate(contact.created_at)}
                    </td>

                    <td
                      className="p-3 text-right"
                      onClick={(e) => {
                        e.stopPropagation();
                      }}
                    >
                      <div className="inline-flex items-center gap-1">
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noreferrer"
                            title="WhatsApp"
                            className="border border-[#589c86] bg-[#0b3328] p-1.5 text-[#b9d9ba] hover:border-[#d3b46e] hover:text-[#e3c88f]"
                          >
                            <MessageCircle size={12} />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => openDrawer(contact)}
                          title="View Details"
                          className="border border-[#315348] bg-[#041d17] p-1.5 text-[#d0cbbb] hover:border-[#d3b46e] hover:text-[#e3c88f]"
                        >
                          <Eye size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => openDrawer(contact)}
                          title="Quick Edit"
                          className="border border-[#315348] bg-[#041d17] p-1.5 text-[#d0cbbb] hover:border-[#d3b46e] hover:text-[#e3c88f]"
                        >
                          <Edit3 size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ mode: 'single', contact })}
                          title="Delete Contact"
                          className="border border-[#4f2d2b] bg-[#2a1514] p-1.5 text-[#f0a69b] hover:bg-[#3f1f1d]"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Server-Side Pagination & Rows Per Page */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-[#24483d] bg-[#072a22] px-4 py-3 text-xs text-[#c5c3b6]">
        <div className="flex flex-wrap items-center gap-3">
          <span>
            Showing <strong className="text-[#f3eddf]">{total === 0 ? 0 : (page - 1) * limit + 1}</strong>–
            <strong className="text-[#f3eddf]">{Math.min(page * limit, total)}</strong> of{' '}
            <strong className="text-[#e3c88f]">{total}</strong> contacts
          </span>
          <label className="inline-flex items-center gap-1.5 text-[11px] text-[#9ea79d]">
            Rows:
            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value) as 10 | 25 | 50 | 100);
                setPage(1);
              }}
              className="border border-[#315348] bg-[#041d17] px-2 py-1 text-xs text-[#f3eddf] outline-none focus:border-[#d3b46e]"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 border border-[#315348] bg-[#041d17] px-3 py-1.5 text-[10px] uppercase tracking-[.14em] text-[#d0cbbb] hover:border-[#d3b46e] disabled:opacity-40"
          >
            <ChevronLeft size={12} /> Prev
          </button>
          <span className="font-mono text-[11px] text-[#e3c88f]">
            Page {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 border border-[#315348] bg-[#041d17] px-3 py-1.5 text-[10px] uppercase tracking-[.14em] text-[#d0cbbb] hover:border-[#d3b46e] disabled:opacity-40"
          >
            Next <ChevronRight size={12} />
          </button>
        </div>
      </div>

      {/* ==================== ADD MINIMUM CONTACT MODAL ==================== */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setAddModalOpen(false)}
        >
          <form
            onSubmit={handleCreateContact}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-[#d3b46e]/70 bg-[#072a22] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#24483d] pb-3">
              <div>
                <p className="mono text-[9px] uppercase tracking-[.2em] text-[#d0ae68]">Insert Minimum Contact Info</p>
                <h3 className="serif text-3xl text-[#f3eddf]">Add New Contact</h3>
              </div>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="p-1 text-[#9ea79d] hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            {addError && (
              <div className="mt-4 border border-[#a8514a] bg-[#361614] px-3 py-2 text-xs text-[#f8c4be]">
                {addError}
              </div>
            )}

            <ContactFormFields form={addForm} setForm={setAddForm} />

            <div className="mt-6 flex justify-end gap-2 border-t border-[#24483d] pt-4">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="border border-[#315348] px-4 py-2 text-[10px] uppercase tracking-[.14em] text-[#c5c3b6] hover:border-[#d3b46e]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingAdd}
                className="inline-flex items-center gap-1.5 border border-[#d3b46e] bg-[#d3b46e] px-5 py-2 text-[10px] font-semibold uppercase tracking-[.16em] text-[#031c17] hover:bg-[#e2c47f] disabled:opacity-50"
              >
                <Check size={13} />
                {savingAdd ? 'Saving…' : 'Save Contact'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== SLIDE-OVER VIEW / QUICK EDIT DRAWER ==================== */}
      {drawerContact && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/65"
          onClick={() => setDrawerContact(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-xl flex-col border-l border-[#d3b46e]/60 bg-[#06241d] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#24483d] bg-[#041d17] px-6 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-[#9ea79d]">{formatContactId(drawerContact.id)}</span>
                  <RoleBadge role={drawerForm.contact_type} />
                </div>
                <h3 className="serif mt-1 text-2xl text-[#f3eddf]">
                  {drawerContact.full_name || drawerContact.company_name || drawerContact.brand_or_studio_name || drawerContact.phone || 'Contact Details'}
                </h3>
                <p className="text-[11px] text-[#9ea79d]">
                  Created {formatShortDate(drawerContact.created_at)} · Source: {drawerContact.source}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerContact(null)}
                className="p-1.5 text-[#9ea79d] hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveDrawer} className="flex flex-1 flex-col overflow-y-auto p-6">
              {drawerError && (
                <div className="mb-4 border border-[#a8514a] bg-[#361614] px-3 py-2 text-xs text-[#f8c4be]">
                  {drawerError}
                </div>
              )}

              <ContactFormFields form={drawerForm} setForm={setDrawerForm} />

              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-[#24483d] pt-5">
                <button
                  type="button"
                  onClick={() => setDeleteTarget({ mode: 'single', contact: drawerContact })}
                  className="inline-flex items-center gap-1.5 border border-[#4f2d2b] bg-[#2a1514] px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[.14em] text-[#f0a69b] hover:bg-[#3f1f1d]"
                >
                  <Trash2 size={12} /> Delete
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDrawerContact(null)}
                    className="border border-[#315348] px-4 py-2 text-[10px] uppercase tracking-[.14em] text-[#c5c3b6] hover:border-[#d3b46e]"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={savingDrawer}
                    className="inline-flex items-center gap-1.5 border border-[#d3b46e] bg-[#d3b46e] px-5 py-2 text-[10px] font-semibold uppercase tracking-[.16em] text-[#031c17] hover:bg-[#e2c47f] disabled:opacity-50"
                  >
                    <Save size={13} />
                    {savingDrawer ? 'Saving…' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== DELETE CONFIRMATION MODAL ==================== */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md border border-[#a8514a] bg-[#072a22] p-6 shadow-2xl"
          >
            <div className="flex items-center gap-2.5 text-[#f0a69b]">
              <AlertTriangle size={20} />
              <h3 className="serif text-2xl text-[#f3eddf]">Confirm Delete</h3>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#d0cbbb]">
              {deleteTarget.mode === 'single'
                ? `Are you sure you want to remove ${deleteTarget.contact.full_name || deleteTarget.contact.phone || formatContactId(deleteTarget.contact.id)} from the Contacts Database?`
                : `Are you sure you want to remove ${deleteTarget.ids.length} selected contact(s) from the Contacts Database?`}
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="border border-[#315348] px-4 py-2 text-[10px] uppercase tracking-[.14em] text-[#c5c3b6] hover:border-[#d3b46e]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void confirmDelete()}
                className="border border-[#c9625a] bg-[#8f2e28] px-4 py-2 text-[10px] font-semibold uppercase tracking-[.14em] text-white hover:bg-[#a83831] disabled:opacity-50"
              >
                {deleting ? 'Deleting…' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ContactFormFields({
  form,
  setForm,
}: {
  form: ContactFormState;
  setForm: React.Dispatch<React.SetStateAction<ContactFormState>>;
}) {
  return (
    <div className="mt-4 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
          Role *
          <select
            value={form.contact_type}
            onChange={(e) => setForm((f) => ({ ...f, contact_type: e.target.value as ContactRole }))}
            className="mt-1.5 w-full border border-[#315348] bg-[#041d17] px-3 py-2 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
          >
            <option value="Customer">Customer</option>
            <option value="Manufacturer">Manufacturer</option>
            <option value="Fashion Designer">Fashion Designer</option>
          </select>
        </label>

        <label className="text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
          Status
          <select
            value={form.status}
            onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as ContactStatus }))}
            className="mt-1.5 w-full border border-[#315348] bg-[#041d17] px-3 py-2 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
          >
            <option value="Active">Active</option>
            <option value="Pending">Pending</option>
          </select>
        </label>

        <label className="text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
          Full Name
          <input
            type="text"
            value={form.full_name}
            onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
            placeholder="e.g. Nusrat Jahan"
            className="mt-1.5 w-full border border-[#315348] bg-[#041d17] px-3 py-2 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
          />
        </label>

        <label className="text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
          Phone Number
          <input
            type="tel"
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            placeholder="017XXXXXXXX or +880..."
            className="mt-1.5 w-full border border-[#315348] bg-[#041d17] px-3 py-2 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
          />
        </label>

        <label className="text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
          Email
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            placeholder="contact@example.com"
            className="mt-1.5 w-full border border-[#315348] bg-[#041d17] px-3 py-2 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
          />
        </label>

        <label className="text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
          Country / City
          <input
            type="text"
            value={form.country_city}
            onChange={(e) => setForm((f) => ({ ...f, country_city: e.target.value }))}
            placeholder="e.g. Dhaka, Bangladesh or Milan, Italy"
            className="mt-1.5 w-full border border-[#315348] bg-[#041d17] px-3 py-2 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
          />
        </label>
      </div>

      {/* Role-Specific Fields */}
      {form.contact_type === 'Customer' && (
        <div className="grid gap-4 border-t border-[#24483d] pt-4 sm:grid-cols-2">
          <label className="text-[10px] uppercase tracking-[.14em] text-[#d0ae68]">
            Customer Tier
            <select
              value={form.customer_tier}
              onChange={(e) => setForm((f) => ({ ...f, customer_tier: e.target.value }))}
              className="mt-1.5 w-full border border-[#315348] bg-[#041d17] px-3 py-2 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
            >
              <option value="Standard">Standard</option>
              <option value="VIP">VIP</option>
              <option value="Prospect">Prospect</option>
              <option value="Wholesale">Wholesale</option>
            </select>
          </label>
          <label className="text-[10px] uppercase tracking-[.14em] text-[#d0ae68]">
            Shipping Address
            <input
              type="text"
              value={form.shipping_address}
              onChange={(e) => setForm((f) => ({ ...f, shipping_address: e.target.value }))}
              placeholder="House, Road, Gulshan 2, Dhaka"
              className="mt-1.5 w-full border border-[#315348] bg-[#041d17] px-3 py-2 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
            />
          </label>
        </div>
      )}

      {form.contact_type === 'Manufacturer' && (
        <div className="grid gap-4 border-t border-[#24483d] pt-4 sm:grid-cols-3">
          <label className="text-[10px] uppercase tracking-[.14em] text-[#d0ae68]">
            Company Name
            <input
              type="text"
              value={form.company_name}
              onChange={(e) => setForm((f) => ({ ...f, company_name: e.target.value }))}
              placeholder="e.g. Bengal Leather Craft Ltd"
              className="mt-1.5 w-full border border-[#315348] bg-[#041d17] px-3 py-2 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
            />
          </label>
          <label className="text-[10px] uppercase tracking-[.14em] text-[#d0ae68]">
            Production Category
            <input
              type="text"
              value={form.production_category}
              onChange={(e) => setForm((f) => ({ ...f, production_category: e.target.value }))}
              placeholder="Leather Handbags / Jamdani Silk / Gold Vermeil"
              className="mt-1.5 w-full border border-[#315348] bg-[#041d17] px-3 py-2 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
            />
          </label>
          <label className="text-[10px] uppercase tracking-[.14em] text-[#d0ae68]">
            MOQ
            <input
              type="text"
              value={form.moq}
              onChange={(e) => setForm((f) => ({ ...f, moq: e.target.value }))}
              placeholder="e.g. 50 pcs / style"
              className="mt-1.5 w-full border border-[#315348] bg-[#041d17] px-3 py-2 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
            />
          </label>
        </div>
      )}

      {form.contact_type === 'Fashion Designer' && (
        <div className="grid gap-4 border-t border-[#24483d] pt-4 sm:grid-cols-3">
          <label className="text-[10px] uppercase tracking-[.14em] text-[#d0ae68]">
            Brand / Studio Name
            <input
              type="text"
              value={form.brand_or_studio_name}
              onChange={(e) => setForm((f) => ({ ...f, brand_or_studio_name: e.target.value }))}
              placeholder="e.g. Zarin Textile Studio"
              className="mt-1.5 w-full border border-[#315348] bg-[#041d17] px-3 py-2 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
            />
          </label>
          <label className="text-[10px] uppercase tracking-[.14em] text-[#d0ae68]">
            Specialization
            <input
              type="text"
              value={form.specialization}
              onChange={(e) => setForm((f) => ({ ...f, specialization: e.target.value }))}
              placeholder="Handbag Architecture / Silk Weaves / Jewelry"
              className="mt-1.5 w-full border border-[#315348] bg-[#041d17] px-3 py-2 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
            />
          </label>
          <label className="text-[10px] uppercase tracking-[.14em] text-[#d0ae68]">
            Portfolio URL
            <input
              type="text"
              value={form.portfolio_url}
              onChange={(e) => setForm((f) => ({ ...f, portfolio_url: e.target.value }))}
              placeholder="https://behance.net/..."
              className="mt-1.5 w-full border border-[#315348] bg-[#041d17] px-3 py-2 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
            />
          </label>
        </div>
      )}

      <label className="block border-t border-[#24483d] pt-4 text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
        Notes
        <textarea
          rows={3}
          value={form.notes}
          onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
          placeholder="Sourcing lead times, pricing notes, VIP preferences..."
          className="mt-1.5 w-full border border-[#315348] bg-[#041d17] p-2.5 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
        />
      </label>
    </div>
  );
}
