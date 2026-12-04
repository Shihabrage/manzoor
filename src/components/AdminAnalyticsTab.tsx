import {
  Activity,
  CheckCircle2,
  Clock,
  Code2,
  Download,
  ExternalLink,
  Eye,
  Filter,
  Globe,
  MessageCircle,
  Monitor,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  UserX,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  formatBDT,
  formatWhatsAppUrl,
  getAdminAnalytics,
  getAdminLeads,
  getAdminTrackingSettings,
  updateAdminLeadStatus,
  updateAdminTrackingSettings,
  type AbandonedLeadRecord,
  type AdminAnalyticsResponse,
  type AnalyticsRange,
  type TrackingSettings,
} from '@/lib/store-api';

type SubTab = 'overview' | 'leads' | 'tracking';

type Props = {
  token: string;
  showToast: (msg: string) => void;
  onPendingLeadsCount?: (count: number) => void;
};

const DEFAULT_TRACKING_SETTINGS: TrackingSettings = {
  meta_enabled: false,
  meta_pixel_id: '',
  meta_capi_token: '',
  ga4_enabled: false,
  ga4_measurement_id: '',
  ga4_api_secret: '',
  gtm_enabled: false,
  gtm_container_id: '',
  clarity_enabled: false,
  clarity_project_id: '',
  custom_head_script: '',
};

function formatDwell(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s}s`;
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
}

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

export default function AdminAnalyticsTab({ token, showToast, onPendingLeadsCount }: Props) {
  const [subTab, setSubTab] = useState<SubTab>('overview');
  const [range, setRange] = useState<AnalyticsRange>('monthly');

  const [analytics, setAnalytics] = useState<AdminAnalyticsResponse | null>(null);
  const [leads, setLeads] = useState<AbandonedLeadRecord[]>([]);
  const [settings, setSettings] = useState<TrackingSettings>(DEFAULT_TRACKING_SETTINGS);

  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [loadingLeads, setLoadingLeads] = useState(false);
  const [loadingSettings, setLoadingSettings] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [error, setError] = useState('');

  // Leads filters
  const [leadSearch, setLeadSearch] = useState('');
  const [leadStatusFilter, setLeadStatusFilter] = useState<'all' | 'Pending' | 'Contacted' | 'Converted'>('all');
  const [updatingLeadId, setUpdatingLeadId] = useState<number | null>(null);

  const loadAnalytics = useCallback(
    async (selectedRange: AnalyticsRange) => {
      setLoadingAnalytics(true);
      setError('');
      try {
        const res = await getAdminAnalytics(token, selectedRange);
        setAnalytics(res);
        onPendingLeadsCount?.(res.kpis.pending_leads);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load analytics.');
      } finally {
        setLoadingAnalytics(false);
      }
    },
    [token, onPendingLeadsCount],
  );

  const loadLeads = useCallback(async () => {
    setLoadingLeads(true);
    try {
      const res = await getAdminLeads(token);
      setLeads(res);
      const pendingCount = res.filter((l) => l.status === 'Pending').length;
      onPendingLeadsCount?.(pendingCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load abandoned leads.');
    } finally {
      setLoadingLeads(false);
    }
  }, [token, onPendingLeadsCount]);

  const loadTrackingSettings = useCallback(async () => {
    setLoadingSettings(true);
    try {
      const res = await getAdminTrackingSettings(token);
      setSettings(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tracking settings.');
    } finally {
      setLoadingSettings(false);
    }
  }, [token]);

  useEffect(() => {
    void loadAnalytics(range);
  }, [range, loadAnalytics]);

  useEffect(() => {
    void loadLeads();
    void loadTrackingSettings();
  }, [loadLeads, loadTrackingSettings]);

  const filteredLeads = useMemo(() => {
    const q = leadSearch.trim().toLowerCase();
    return leads.filter((lead) => {
      if (leadStatusFilter !== 'all' && lead.status !== leadStatusFilter) return false;
      if (!q) return true;
      const itemsStr = lead.cart_items.map((it) => it.name).join(' ').toLowerCase();
      return (
        lead.customer_name.toLowerCase().includes(q) ||
        lead.customer_phone.toLowerCase().includes(q) ||
        lead.customer_email.toLowerCase().includes(q) ||
        lead.shipping_address.toLowerCase().includes(q) ||
        itemsStr.includes(q)
      );
    });
  }, [leads, leadSearch, leadStatusFilter]);

  async function handleLeadStatusChange(leadId: number, status: AbandonedLeadRecord['status']) {
    setUpdatingLeadId(leadId);
    try {
      await updateAdminLeadStatus(token, leadId, status);
      setLeads((prev) => {
        const next = prev.map((item) => (item.id === leadId ? { ...item, status } : item));
        onPendingLeadsCount?.(next.filter((l) => l.status === 'Pending').length);
        return next;
      });
      showToast(`Lead marked as ${status}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update lead status.');
    } finally {
      setUpdatingLeadId(null);
    }
  }

  function handleExportLeadsCsv() {
    const headers = [
      'ID',
      'Customer Name',
      'Phone',
      'Email',
      'Address',
      'Cart Items',
      'Cart Value (BDT)',
      'Status',
      'Order Number',
      'Source',
      'Created At',
    ];
    const rows = filteredLeads.map((l) => [
      l.id,
      l.customer_name || 'Guest',
      l.customer_phone,
      l.customer_email,
      l.shipping_address,
      l.cart_items.map((it) => `${it.name} x${it.quantity}`).join(' | '),
      l.cart_value,
      l.status,
      l.order_number || '',
      l.utm_source || 'direct',
      l.created_at,
    ]);
    const csv = [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.map(escapeCsvCell).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `manzoor-abandoned-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredLeads.length} leads to CSV`);
  }

  async function handleSaveSettings(event: FormEvent) {
    event.preventDefault();
    setSavingSettings(true);
    setError('');
    try {
      await updateAdminTrackingSettings(token, settings);
      showToast('Tracking & server-side tag settings saved');
      await loadTrackingSettings();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save tracking settings.');
    } finally {
      setSavingSettings(false);
    }
  }

  const pendingLeadsCount = leads.filter((l) => l.status === 'Pending').length;
  const devicePieColors = ['#d3b46e', '#589c86'];

  return (
    <div className="space-y-6">
      {/* Header + Global Date-Range Filter */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-[#24483d] bg-[#072a22] p-5">
        <div>
          <p className="mono text-[9px] uppercase tracking-[.22em] text-[#d0ae68]">
            Lean Growth Telemetry · First-Party + Server-Side CAPI
          </p>
          <h2 className="serif mt-1 text-3xl text-[#f3eddf]">Data Analytics &amp; Lead Recovery</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex border border-[#24483d] bg-[#041d17] p-0.5">
            {(
              [
                { id: 'weekly', label: 'Weekly' },
                { id: 'monthly', label: 'Monthly' },
                { id: 'overall', label: 'Overall' },
              ] as Array<{ id: AnalyticsRange; label: string }>
            ).map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setRange(preset.id)}
                className={`px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.14em] transition ${
                  range === preset.id
                    ? 'bg-[#d3b46e] text-[#031c17]'
                    : 'text-[#c5c3b6] hover:text-[#f3eddf]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              void loadAnalytics(range);
              void loadLeads();
              void loadTrackingSettings();
            }}
            className="inline-flex items-center gap-1.5 border border-[#315348] bg-[#041d17] px-3 py-2 text-[10px] font-medium uppercase tracking-[.14em] text-[#e3c88f] hover:border-[#d3b46e]"
          >
            <RefreshCw size={12} className={loadingAnalytics || loadingLeads ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {/* 3 Sub-Tabs Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-[#24483d] pb-3">
        {(
          [
            { id: 'overview', label: 'Overview & Behavior', icon: TrendingUp },
            { id: 'leads', label: 'Abandoned Leads', icon: UserX, badge: pendingLeadsCount },
            { id: 'tracking', label: 'Tracking & Tags', icon: Code2 },
          ] as Array<{ id: SubTab; label: string; icon: typeof TrendingUp; badge?: number }>
        ).map((item) => {
          const Icon = item.icon;
          const active = subTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`inline-flex items-center gap-2 border px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[.16em] transition ${
                active
                  ? 'border-[#d3b46e] bg-[#d3b46e] text-[#031c17]'
                  : 'border-[#24483d] bg-[#072a22] text-[#d0cbbb] hover:border-[#d3b46e] hover:text-[#f3eddf]'
              }`}
            >
              <Icon size={14} />
              <span>{item.label}</span>
              {item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                    active ? 'bg-[#031c17] text-[#e3c88f]' : 'bg-[#d3b46e] text-[#031c17]'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="border border-[#a8514a] bg-[#361614] px-4 py-3 text-xs text-[#f8c4be]">
          {error}
        </div>
      )}

      {/* ==================== SUB-TAB 1: OVERVIEW & BEHAVIOR ==================== */}
      {subTab === 'overview' && (
        <div className="space-y-6">
          {/* 4 Primary KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="border border-[#24483d] bg-[#072a22] p-5">
              <p className="mono text-[9px] uppercase tracking-[.18em] text-[#d0ae68]">Total Revenue</p>
              <p className="serif mt-2 text-4xl text-[#f3eddf]">
                {formatBDT(analytics?.kpis.total_revenue ?? 0)}
              </p>
              <p className="mt-1 text-[11px] text-[#9ea79d]">
                {range === 'weekly' ? 'Last 7 days' : range === 'monthly' ? 'Last 30 days' : 'All-time'} active revenue
              </p>
            </div>

            <div className="border border-[#24483d] bg-[#072a22] p-5">
              <p className="mono text-[9px] uppercase tracking-[.18em] text-[#d0ae68]">Total Orders</p>
              <p className="serif mt-2 text-4xl text-[#f3eddf]">{analytics?.kpis.total_orders ?? 0}</p>
              <p className="mt-1 text-[11px] text-[#9ea79d]">
                {analytics?.kpis.unique_visitors ?? 0} unique sessions · {analytics?.kpis.whatsapp_clicks ?? 0} WhatsApp clicks
              </p>
            </div>

            <div className="border border-[#24483d] bg-[#072a22] p-5">
              <p className="mono text-[9px] uppercase tracking-[.18em] text-[#d0ae68]">Average Order Value (AOV)</p>
              <p className="serif mt-2 text-4xl text-[#e3c88f]">{formatBDT(analytics?.kpis.aov ?? 0)}</p>
              <p className="mt-1 text-[11px] text-[#9ea79d]">Excluding cancelled orders</p>
            </div>

            <div className="border border-[#24483d] bg-[#072a22] p-5">
              <p className="mono text-[9px] uppercase tracking-[.18em] text-[#d0ae68]">Conversion Rate</p>
              <p className="serif mt-2 text-4xl text-[#b9d9ba]">
                {(analytics?.kpis.conversion_rate ?? 0).toFixed(2)}%
              </p>
              <p className="mt-1 text-[11px] text-[#9ea79d]">
                {analytics?.kpis.pending_leads ?? 0} pending abandoned leads to recover
              </p>
            </div>
          </div>

          {/* Sales Trend Chart + Conversion Funnel */}
          <div className="grid gap-6 xl:grid-cols-[1.35fr_.65fr]">
            <div className="border border-[#24483d] bg-[#072a22] p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="serif text-2xl text-[#f3eddf]">Sales Trend</h3>
                  <p className="text-[11px] text-[#9ea79d]">Daily revenue (BDT) &amp; order volume</p>
                </div>
                <Activity size={16} className="text-[#d0ae68]" />
              </div>

              {analytics && analytics.sales_trend.length > 0 ? (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={analytics.sales_trend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="manzoorGoldFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#d3b46e" stopOpacity={0.45} />
                          <stop offset="95%" stopColor="#d3b46e" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#183f35" />
                      <XAxis dataKey="day" stroke="#9ea79d" tick={{ fontSize: 10 }} />
                      <YAxis stroke="#9ea79d" tick={{ fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#041d17',
                          borderColor: '#315348',
                          color: '#f3eddf',
                          fontSize: '11px',
                        }}
                        formatter={(val: unknown, name: unknown) => [
                          name === 'revenue' ? formatBDT(Number(val) || 0) : Number(val) || 0,
                          name === 'revenue' ? 'Revenue' : 'Orders',
                        ]}
                      />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        stroke="#d3b46e"
                        strokeWidth={2}
                        fill="url(#manzoorGoldFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="grid h-64 place-items-center border border-dashed border-[#24483d] text-xs text-[#9ea79d]">
                  No completed orders in this period yet.
                </div>
              )}
            </div>

            {/* 4-Step Conversion Funnel */}
            <div className="border border-[#24483d] bg-[#072a22] p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="serif text-2xl text-[#f3eddf]">Conversion Funnel</h3>
                  <p className="text-[11px] text-[#9ea79d]">Session drop-off across buying steps</p>
                </div>
                <Sparkles size={16} className="text-[#d0ae68]" />
              </div>

              <div className="space-y-3.5">
                {(analytics?.funnel ?? []).map((step, idx) => (
                  <div key={step.step}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-[#f3eddf]">
                        {idx + 1}. {step.step}
                      </span>
                      <span className="font-mono text-[11px] text-[#e3c88f]">
                        {step.count}{' '}
                        <span className="text-[#9ea79d]">
                          ({idx === 0 ? '100%' : `${step.rate_from_prev}% from prev`})
                        </span>
                      </span>
                    </div>
                    <div className="h-2.5 w-full bg-[#041d17]">
                      <div
                        className="h-full bg-[#d3b46e] transition-all"
                        style={{ width: `${Math.max(step.count > 0 ? 6 : 0, step.rate_from_start)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#24483d] pt-3 text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#c5c3b6]">
                  <MessageCircle size={13} className="text-[#b9d9ba]" />
                  WhatsApp Assisted Inquiries
                </span>
                <span className="font-mono font-semibold text-[#b9d9ba]">
                  {analytics?.kpis.whatsapp_clicks ?? 0}
                </span>
              </div>
            </div>
          </div>

          {/* Product Interest & Dwell Time + Top-Selling Products */}
          <div className="grid gap-6 xl:grid-cols-2">
            {/* Highest-Interest Products (Views + Dwell Time) */}
            <div className="border border-[#24483d] bg-[#072a22] p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="serif text-2xl text-[#f3eddf]">Highest-Interest Products</h3>
                  <p className="text-[11px] text-[#9ea79d]">
                    Ranked by page views &amp; active average dwell time
                  </p>
                </div>
                <div className="flex items-center gap-2 text-[#d0ae68]">
                  <Eye size={15} />
                  <Clock size={15} />
                </div>
              </div>

              {analytics && analytics.highest_interest_products.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#24483d] text-[10px] uppercase tracking-[.14em] text-[#9ea79d]">
                      <tr>
                        <th className="py-2 pr-3">Product</th>
                        <th className="py-2 px-2 text-right">Views</th>
                        <th className="py-2 px-2 text-right">Avg Dwell</th>
                        <th className="py-2 px-2 text-right">ATC</th>
                        <th className="py-2 pl-2 text-right">WA</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#183f35]">
                      {analytics.highest_interest_products.map((item) => (
                        <tr key={item.product_slug}>
                          <td className="py-2.5 pr-3 font-medium text-[#f3eddf]">
                            {item.product_name || item.product_slug}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono text-[#e3c88f]">{item.views}</td>
                          <td className="py-2.5 px-2 text-right font-mono text-[#b9d9ba]">
                            {formatDwell(item.avg_dwell_seconds)}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono text-[#d0cbbb]">
                            {item.add_to_carts}
                          </td>
                          <td className="py-2.5 pl-2 text-right font-mono text-[#9ea79d]">
                            {item.whatsapp_clicks}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="border border-dashed border-[#24483d] p-6 text-center text-xs text-[#9ea79d]">
                  Product views &amp; dwell times will appear here automatically as visitors browse pieces.
                </p>
              )}
            </div>

            {/* Top-Selling Products (BarChart + Table) */}
            <div className="border border-[#24483d] bg-[#072a22] p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="serif text-2xl text-[#f3eddf]">Top-Selling Products</h3>
                  <p className="text-[11px] text-[#9ea79d]">Ranked by units sold &amp; revenue</p>
                </div>
                <TrendingUp size={16} className="text-[#d0ae68]" />
              </div>

              {analytics && analytics.top_products.length > 0 ? (
                <>
                  <div className="mb-4 h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={analytics.top_products.slice(0, 5)}
                        layout="vertical"
                        margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#183f35" />
                        <XAxis type="number" stroke="#9ea79d" tick={{ fontSize: 10 }} />
                        <YAxis
                          type="category"
                          dataKey="product_name"
                          width={125}
                          stroke="#d0cbbb"
                          tick={{ fontSize: 10 }}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#041d17',
                            borderColor: '#315348',
                            color: '#f3eddf',
                            fontSize: '11px',
                          }}
                          formatter={(val: unknown) => [formatBDT(Number(val) || 0), 'Revenue']}
                        />
                        <Bar dataKey="revenue" fill="#d3b46e" radius={[0, 2, 2, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#24483d] text-[10px] uppercase tracking-[.14em] text-[#9ea79d]">
                        <tr>
                          <th className="py-2 pr-3">Product</th>
                          <th className="py-2 px-2 text-right">Units</th>
                          <th className="py-2 pl-2 text-right">Revenue</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#183f35]">
                        {analytics.top_products.map((prod) => (
                          <tr key={prod.product_slug}>
                            <td className="py-2 pr-3 text-[#f3eddf]">{prod.product_name}</td>
                            <td className="py-2 px-2 text-right font-mono text-[#d0cbbb]">{prod.units_sold}</td>
                            <td className="py-2 pl-2 text-right font-mono text-[#e3c88f]">
                              {formatBDT(prod.revenue)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <p className="border border-dashed border-[#24483d] p-6 text-center text-xs text-[#9ea79d]">
                  No product sales recorded in this period yet.
                </p>
              )}
            </div>
          </div>

          {/* Traffic Sources (UTM) + Mobile vs. Desktop */}
          <div className="grid gap-6 xl:grid-cols-[1.3fr_.7fr]">
            <div className="border border-[#24483d] bg-[#072a22] p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="serif text-2xl text-[#f3eddf]">Traffic Sources &amp; UTM Attribution</h3>
                  <p className="text-[11px] text-[#9ea79d]">
                    Direct, Social, Organic, AI search, and tagged UTM campaigns
                  </p>
                </div>
                <Globe size={16} className="text-[#d0ae68]" />
              </div>

              {analytics && analytics.traffic_sources.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#24483d] text-[10px] uppercase tracking-[.14em] text-[#9ea79d]">
                      <tr>
                        <th className="py-2 pr-3">Source</th>
                        <th className="py-2 px-2">Medium</th>
                        <th className="py-2 px-2">Campaign</th>
                        <th className="py-2 px-2 text-right">Sessions</th>
                        <th className="py-2 px-2 text-right">Orders</th>
                        <th className="py-2 pl-2 text-right">Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#183f35]">
                      {analytics.traffic_sources.map((src, i) => (
                        <tr key={`${src.source}-${src.medium}-${src.campaign}-${i}`}>
                          <td className="py-2.5 pr-3 font-medium capitalize text-[#f3eddf]">{src.source}</td>
                          <td className="py-2.5 px-2 text-[#c5c3b6]">{src.medium || 'direct'}</td>
                          <td className="py-2.5 px-2 font-mono text-[11px] text-[#9ea79d]">
                            {src.campaign || '—'}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono text-[#d0cbbb]">{src.visits}</td>
                          <td className="py-2.5 px-2 text-right font-mono text-[#b9d9ba]">{src.orders}</td>
                          <td className="py-2.5 pl-2 text-right font-mono text-[#e3c88f]">
                            {formatBDT(src.revenue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="border border-dashed border-[#24483d] p-6 text-center text-xs text-[#9ea79d]">
                  Traffic sources will populate as shoppers arrive from Direct, Facebook, Google, or UTM links.
                </p>
              )}
            </div>

            {/* Mobile vs. Desktop */}
            <div className="border border-[#24483d] bg-[#072a22] p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="serif text-2xl text-[#f3eddf]">Mobile vs. Desktop</h3>
                  <p className="text-[11px] text-[#9ea79d]">Active visitor device split</p>
                </div>
                <div className="flex items-center gap-1.5 text-[#d0ae68]">
                  <Smartphone size={15} />
                  <Monitor size={15} />
                </div>
              </div>

              {analytics && analytics.devices.some((d) => d.visits > 0) ? (
                <div className="flex flex-col items-center">
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={analytics.devices}
                          dataKey="visits"
                          nameKey="device"
                          cx="50%"
                          cy="50%"
                          innerRadius={42}
                          outerRadius={68}
                          paddingAngle={4}
                        >
                          {analytics.devices.map((entry, idx) => (
                            <Cell key={entry.device} fill={devicePieColors[idx % devicePieColors.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#041d17',
                            borderColor: '#315348',
                            color: '#f3eddf',
                            fontSize: '11px',
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-2 grid w-full grid-cols-2 gap-3 text-xs">
                    {analytics.devices.map((d, idx) => (
                      <div key={d.device} className="border border-[#24483d] bg-[#041d17] p-3">
                        <div className="flex items-center gap-2">
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: devicePieColors[idx % devicePieColors.length] }}
                          />
                          <span className="text-[#c5c3b6]">{d.device}</span>
                        </div>
                        <p className="mt-1 font-mono text-lg font-semibold text-[#f3eddf]">
                          {d.share_pct}%{' '}
                          <span className="text-[11px] font-normal text-[#9ea79d]">({d.visits})</span>
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid h-44 place-items-center border border-dashed border-[#24483d] text-xs text-[#9ea79d]">
                  No device sessions recorded yet.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== SUB-TAB 2: ABANDONED LEADS ==================== */}
      {subTab === 'leads' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border border-[#24483d] bg-[#072a22] p-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9ea79d]" />
                <input
                  type="search"
                  value={leadSearch}
                  onChange={(e) => setLeadSearch(e.target.value)}
                  placeholder="Search name, phone, email, or product..."
                  className="w-64 border border-[#315348] bg-[#041d17] py-2 pl-8 pr-3 text-xs text-[#f3eddf] outline-none focus:border-[#d3b46e]"
                />
              </div>

              <div className="inline-flex items-center gap-1 border border-[#24483d] bg-[#041d17] p-0.5">
                <Filter size={12} className="ml-2 text-[#9ea79d]" />
                {(['all', 'Pending', 'Contacted', 'Converted'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setLeadStatusFilter(st)}
                    className={`px-2.5 py-1 text-[10px] font-medium uppercase tracking-[.12em] ${
                      leadStatusFilter === st ? 'bg-[#d3b46e] text-[#031c17]' : 'text-[#c5c3b6] hover:text-white'
                    }`}
                  >
                    {st === 'all' ? 'All' : st}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleExportLeadsCsv}
              disabled={filteredLeads.length === 0}
              className="inline-flex items-center gap-1.5 border border-[#d3b46e] bg-[#d3b46e] px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[.14em] text-[#031c17] hover:bg-[#e2c47f] disabled:opacity-40"
            >
              <Download size={13} />
              Export CSV ({filteredLeads.length})
            </button>
          </div>

          <div className="overflow-x-auto border border-[#24483d] bg-[#072a22]">
            {filteredLeads.length === 0 ? (
              <div className="p-10 text-center text-xs text-[#9ea79d]">
                {leads.length === 0
                  ? 'No abandoned checkout leads captured yet. When a shopper enters a phone number or email on checkout without ordering, they appear here immediately.'
                  : 'No leads match your current search or filter.'}
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#24483d] bg-[#041d17] text-[10px] uppercase tracking-[.14em] text-[#d0ae68]">
                  <tr>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Contact</th>
                    <th className="p-3">Cart Items &amp; Value</th>
                    <th className="p-3">Date / Time</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Follow-Up</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#183f35]">
                  {filteredLeads.map((lead) => {
                    const itemsSummary = lead.cart_items
                      .map((it) => `${it.name} × ${it.quantity}`)
                      .join(', ');
                    const waFollowUpMessage = [
                      `Assalamu Alaikum${lead.customer_name ? ` ${lead.customer_name}` : ''},`,
                      `This is MANZOOR Gulshan Studio. We noticed you left ${itemsSummary || 'a piece'} (${formatBDT(lead.cart_value)}) in your bag.`,
                      'We offer complimentary white-glove delivery and Dhaka Open-Box COD inspection. Would you like us to reserve your piece or share live photos?',
                    ].join(' ');
                    const waUrl = lead.customer_phone
                      ? formatWhatsAppUrl(lead.customer_phone, waFollowUpMessage, false)
                      : '';

                    return (
                      <tr key={lead.id} className="align-top hover:bg-[#0a352b]">
                        <td className="p-3">
                          <p className="font-semibold text-[#f3eddf]">{lead.customer_name || 'Unnamed Guest'}</p>
                          {lead.shipping_address && (
                            <p className="mt-0.5 max-w-[210px] text-[11px] text-[#9ea79d]">
                              {lead.shipping_address}
                            </p>
                          )}
                          <span className="mt-1 inline-block font-mono text-[9px] uppercase tracking-[.12em] text-[#8d9c92]">
                            Source: {lead.utm_source || 'direct'}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-[11px]">
                          {lead.customer_phone && <p className="text-[#e3c88f]">{lead.customer_phone}</p>}
                          {lead.customer_email && <p className="mt-0.5 text-[#c5c3b6]">{lead.customer_email}</p>}
                        </td>
                        <td className="p-3">
                          <ul className="space-y-0.5 text-[11px] text-[#d0cbbb]">
                            {lead.cart_items.map((it, idx) => (
                              <li key={`${it.slug}-${idx}`}>
                                {it.name} × {it.quantity}
                              </li>
                            ))}
                          </ul>
                          <p className="mt-1 font-mono text-xs font-semibold text-[#e3c88f]">
                            {formatBDT(lead.cart_value)}
                          </p>
                        </td>
                        <td className="p-3 text-[11px] text-[#c5c3b6]">
                          <p>{formatDateTime(lead.updated_at || lead.created_at)}</p>
                          {lead.order_number && (
                            <p className="mt-1 font-mono text-[10px] text-[#b9d9ba]">
                              Order: {lead.order_number}
                            </p>
                          )}
                        </td>
                        <td className="p-3">
                          <select
                            aria-label={`Lead status for ${lead.customer_name || lead.customer_phone}`}
                            disabled={updatingLeadId === lead.id}
                            value={lead.status}
                            onChange={(e) =>
                              void handleLeadStatusChange(
                                lead.id,
                                e.target.value as AbandonedLeadRecord['status'],
                              )
                            }
                            className={`border px-2.5 py-1.5 text-[11px] font-semibold outline-none ${
                              lead.status === 'Converted'
                                ? 'border-[#589c86] bg-[#0b3328] text-[#b9d9ba]'
                                : lead.status === 'Contacted'
                                  ? 'border-[#d3b46e] bg-[#2a2515] text-[#e3c88f]'
                                  : 'border-[#a87c4a] bg-[#2a1d14] text-[#f3cfa0]'
                            }`}
                          >
                            <option value="Pending">Pending</option>
                            <option value="Contacted">Contacted</option>
                            <option value="Converted">Converted</option>
                          </select>
                        </td>
                        <td className="p-3 text-right">
                          {waUrl ? (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noreferrer"
                              onClick={() => {
                                if (lead.status === 'Pending') {
                                  void handleLeadStatusChange(lead.id, 'Contacted');
                                }
                              }}
                              className="inline-flex items-center gap-1.5 border border-[#589c86] bg-[#0b3328] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.12em] text-[#b9d9ba] hover:border-[#d3b46e] hover:text-[#e3c88f]"
                            >
                              <MessageCircle size={12} />
                              WhatsApp
                              <ExternalLink size={10} />
                            </a>
                          ) : (
                            <span className="text-[10px] text-[#8d9c92]">Email only</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ==================== SUB-TAB 3: TRACKING & TAGS ==================== */}
      {subTab === 'tracking' && (
        <form onSubmit={handleSaveSettings} className="space-y-6">
          <div className="flex items-start gap-3 border border-[#2b5245] bg-[#041d17] p-4 text-xs text-[#d0cbbb]">
            <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#b9d9ba]" />
            <div>
              <p className="font-semibold text-[#f3eddf]">
                Non-Blocking Server-Side Deduplication &amp; SHA-256 Privacy Active
              </p>
              <p className="mt-1 leading-relaxed text-[#9ea79d]">
                Core storefront events (<code>ViewContent</code>, <code>AddToCart</code>,{' '}
                <code>InitiateCheckout</code>, <code>Purchase</code>) forward asynchronously via{' '}
                <code>POST /api/tracking/event</code> using a shared <code>event_id</code>, capturing{' '}
                <code>_fbp</code>, <code>_fbc</code>, Client IP, and User-Agent while SHA-256 hashing customer
                phones &amp; emails before leaving Cloudflare. Admin browsers are automatically excluded.
              </p>
            </div>
          </div>

          {loadingSettings ? (
            <div className="border border-[#24483d] bg-[#072a22] p-8 text-center text-xs text-[#9ea79d]">
              Loading tracking configuration...
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Meta Pixel + CAPI */}
              <div className="border border-[#24483d] bg-[#072a22] p-5">
                <div className="flex items-center justify-between gap-4 border-b border-[#24483d] pb-3">
                  <div>
                    <h3 className="serif text-2xl text-[#f3eddf]">Meta / Facebook Pixel &amp; CAPI</h3>
                    <p className="text-[11px] text-[#9ea79d]">
                      Browser pixel + Server-Side Conversions API (v21.0)
                    </p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#e3c88f]">
                    <input
                      type="checkbox"
                      checked={settings.meta_enabled}
                      onChange={(e) => setSettings((s) => ({ ...s, meta_enabled: e.target.checked }))}
                      className="h-4 w-4 accent-[#d3b46e]"
                    />
                    Enabled
                  </label>
                </div>

                <div className="mt-4 space-y-4">
                  <label className="block text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
                    Meta Pixel ID
                    <input
                      type="text"
                      value={settings.meta_pixel_id}
                      onChange={(e) => setSettings((s) => ({ ...s, meta_pixel_id: e.target.value }))}
                      placeholder="e.g. 123456789012345"
                      className="mt-1.5 w-full border border-[#315348] bg-[#041d17] px-3 py-2 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
                    />
                  </label>

                  <label className="block text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
                    Conversions API (CAPI) Access Token (Server-Only)
                    <input
                      type="password"
                      autoComplete="off"
                      value={settings.meta_capi_token}
                      onChange={(e) => setSettings((s) => ({ ...s, meta_capi_token: e.target.value }))}
                      placeholder="EAAG..."
                      className="mt-1.5 w-full border border-[#315348] bg-[#041d17] px-3 py-2 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
                    />
                  </label>
                </div>
              </div>

              {/* Google GA4 + GTM */}
              <div className="border border-[#24483d] bg-[#072a22] p-5">
                <div className="flex items-center justify-between gap-4 border-b border-[#24483d] pb-3">
                  <div>
                    <h3 className="serif text-2xl text-[#f3eddf]">Google Analytics 4 &amp; Tag Manager</h3>
                    <p className="text-[11px] text-[#9ea79d]">
                      GA4 Measurement Protocol (server-side) + GTM container
                    </p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#e3c88f]">
                    <input
                      type="checkbox"
                      checked={settings.ga4_enabled}
                      onChange={(e) => setSettings((s) => ({ ...s, ga4_enabled: e.target.checked }))}
                      className="h-4 w-4 accent-[#d3b46e]"
                    />
                    GA4 On
                  </label>
                </div>

                <div className="mt-4 space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
                      GA4 Measurement ID
                      <input
                        type="text"
                        value={settings.ga4_measurement_id}
                        onChange={(e) => setSettings((s) => ({ ...s, ga4_measurement_id: e.target.value }))}
                        placeholder="G-XXXXXXXXXX"
                        className="mt-1.5 w-full border border-[#315348] bg-[#041d17] px-3 py-2 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
                      />
                    </label>
                    <label className="block text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
                      GA4 API Secret (Server-Only)
                      <input
                        type="password"
                        autoComplete="off"
                        value={settings.ga4_api_secret}
                        onChange={(e) => setSettings((s) => ({ ...s, ga4_api_secret: e.target.value }))}
                        placeholder="Measurement Protocol secret"
                        className="mt-1.5 w-full border border-[#315348] bg-[#041d17] px-3 py-2 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
                      />
                    </label>
                  </div>

                  <div className="border-t border-[#183f35] pt-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
                        Google Tag Manager (GTM)
                      </span>
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#e3c88f]">
                        <input
                          type="checkbox"
                          checked={settings.gtm_enabled}
                          onChange={(e) => setSettings((s) => ({ ...s, gtm_enabled: e.target.checked }))}
                          className="h-4 w-4 accent-[#d3b46e]"
                        />
                        GTM On
                      </label>
                    </div>
                    <input
                      type="text"
                      value={settings.gtm_container_id}
                      onChange={(e) => setSettings((s) => ({ ...s, gtm_container_id: e.target.value }))}
                      placeholder="GTM-XXXXXXX"
                      className="w-full border border-[#315348] bg-[#041d17] px-3 py-2 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
                    />
                  </div>
                </div>
              </div>

              {/* Microsoft Clarity */}
              <div className="border border-[#24483d] bg-[#072a22] p-5">
                <div className="flex items-center justify-between gap-4 border-b border-[#24483d] pb-3">
                  <div>
                    <h3 className="serif text-2xl text-[#f3eddf]">Microsoft Clarity</h3>
                    <p className="text-[11px] text-[#9ea79d]">Free heatmaps &amp; shopper session recordings</p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#e3c88f]">
                    <input
                      type="checkbox"
                      checked={settings.clarity_enabled}
                      onChange={(e) => setSettings((s) => ({ ...s, clarity_enabled: e.target.checked }))}
                      className="h-4 w-4 accent-[#d3b46e]"
                    />
                    Enabled
                  </label>
                </div>

                <label className="mt-4 block text-[10px] uppercase tracking-[.14em] text-[#d0cbbb]">
                  Clarity Project ID
                  <input
                    type="text"
                    value={settings.clarity_project_id}
                    onChange={(e) => setSettings((s) => ({ ...s, clarity_project_id: e.target.value }))}
                    placeholder="e.g. q9x4k8m2ab"
                    className="mt-1.5 w-full border border-[#315348] bg-[#041d17] px-3 py-2 text-xs normal-case text-[#f3eddf] outline-none focus:border-[#d3b46e]"
                  />
                </label>
              </div>

              {/* Custom <head> Script Injection */}
              <div className="border border-[#24483d] bg-[#072a22] p-5">
                <div className="border-b border-[#24483d] pb-3">
                  <h3 className="serif text-2xl text-[#f3eddf]">Custom &lt;head&gt; Script</h3>
                  <p className="text-[11px] text-[#9ea79d]">
                    Optional verification tags (TikTok Pixel, Search Console meta, etc.)
                  </p>
                </div>

                <textarea
                  rows={4}
                  value={settings.custom_head_script}
                  onChange={(e) => setSettings((s) => ({ ...s, custom_head_script: e.target.value }))}
                  placeholder='<meta name="google-site-verification" content="..." />'
                  className="mt-4 w-full border border-[#315348] bg-[#041d17] p-3 font-mono text-[11px] text-[#f3eddf] outline-none focus:border-[#d3b46e]"
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 border border-[#24483d] bg-[#072a22] p-4">
            <div className="flex items-center gap-2 text-xs text-[#9ea79d]">
              <CheckCircle2 size={14} className="text-[#b9d9ba]" />
              {settings.updated_at
                ? `Last updated: ${formatDateTime(settings.updated_at)}`
                : 'Changes take effect immediately on storefront visits.'}
            </div>
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 border border-[#d3b46e] bg-[#d3b46e] px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[.16em] text-[#031c17] hover:bg-[#e2c47f] disabled:opacity-50"
            >
              <Save size={14} />
              {savingSettings ? 'Saving...' : 'Save Tracking Settings'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
