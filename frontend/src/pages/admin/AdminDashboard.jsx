/**
 * Admin Dashboard — Complete Command Center
 * KPI cards, live stats, charts, AI summary, quick nav, user & fleet overview
 */
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Users, AlertCircle, Truck, Trash2, TrendingUp, CheckCircle, Clock,
  Map, BarChart3, Leaf, Sparkles, RefreshCw, ArrowRight, Zap,
  Shield, Activity, Car, UserCheck, AlertOctagon, Award
} from 'lucide-react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, Title, Tooltip, Legend, ArcElement
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import AppShell from '../../components/common/AppShell';
import { analyticsAPI, aiAPI, complaintAPI } from '../../services/api.service';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import { formatDistanceToNow } from 'date-fns';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend, ArcElement);

/* ─── Small reusable components ──────────────────────────────────────────── */

function KPICard({ label, value, icon: Icon, colorClass, badge, loading, idx }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: idx * 0.04 }}
      className="stat-card"
    >
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colorClass}`}>
          <Icon size={20} />
        </div>
        {badge && (
          <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
            badge.startsWith('+') ? 'bg-green-100 text-green-700' :
            badge.startsWith('-') ? 'bg-red-100 text-red-700' :
            'bg-gray-100 text-gray-500'
          }`}>{badge}</span>
        )}
      </div>
      <div>
        <div className="text-2xl font-bold text-gray-900 dark:text-white">
          {loading ? <div className="skeleton h-7 w-16 rounded" /> : value}
        </div>
        <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{label}</div>
      </div>
    </motion.div>
  );
}

const STATUS_DOT = {
  pending:     'bg-amber-400',
  assigned:    'bg-blue-400',
  in_progress: 'bg-purple-400',
  resolved:    'bg-green-400',
  closed:      'bg-gray-400',
};

/* ─── Main Component ─────────────────────────────────────────────────────── */

export default function AdminDashboard() {
  const { user } = useAuth();
  const { liveStats } = useSocket();
  const [stats, setStats]             = useState(null);
  const [recent, setRecent]           = useState([]);
  const [loading, setLoading]         = useState(true);
  const [aiSummary, setAiSummary]     = useState('');
  const [summaryLoading, setSummaryLoading] = useState(false);

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [dashRes, complaintsRes] = await Promise.all([
        analyticsAPI.getDashboard(),
        complaintAPI.getAll({ limit: 6, sort: '-createdAt' }),
      ]);
      setStats(dashRes.data);
      setRecent(complaintsRes.data.complaints || []);
    } catch {} finally { setLoading(false); }
  };

  const fetchAISummary = async () => {
    setSummaryLoading(true);
    try {
      const { data } = await aiAPI.getMunicipalSummary();
      setAiSummary(data.summary || '');
    } catch {
      setAiSummary('AI summary unavailable at the moment. Please check your IBM watsonx.ai credentials.');
    } finally { setSummaryLoading(false); }
  };

  /* chart data */
  const monthlyTrend = stats?.monthlyTrend || [];
  const lineData = {
    labels: monthlyTrend.map((m) => m._id),
    datasets: [
      {
        label: 'Complaints',
        data: monthlyTrend.map((m) => m.count),
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59,130,246,0.08)',
        fill: true, tension: 0.4, pointRadius: 3,
      },
      {
        label: 'Resolved',
        data: monthlyTrend.map((m) => m.resolved),
        borderColor: '#22c55e',
        backgroundColor: 'rgba(34,197,94,0.08)',
        fill: true, tension: 0.4, pointRadius: 3,
      },
    ],
  };

  const doughnutData = {
    labels: ['Resolved', 'Pending', 'In Progress'],
    datasets: [{
      data: [
        stats?.overview?.resolvedComplaints || 0,
        stats?.overview?.pendingComplaints  || 0,
        Math.max(0,
          (stats?.overview?.totalComplaints || 0)
          - (stats?.overview?.resolvedComplaints || 0)
          - (stats?.overview?.pendingComplaints  || 0)
        ),
      ],
      backgroundColor: ['#22c55e', '#f59e0b', '#3b82f6'],
      borderWidth: 0,
      hoverOffset: 6,
    }],
  };

  const KPI_CARDS = [
    { label: "Today's Complaints",  value: stats?.overview?.todayComplaints  ?? '—', icon: AlertCircle,  colorClass: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20',    badge: '' },
    { label: 'Active Vehicles',      value: liveStats?.liveVehicles ?? stats?.fleet?.activeVehicles ?? '—', icon: Truck, colorClass: 'text-green-600 bg-green-50 dark:bg-green-900/20',  badge: 'live' },
    { label: 'Overflow Bins',        value: stats?.waste?.overflowBins ?? '—',       icon: Trash2,       colorClass: 'text-red-600 bg-red-50 dark:bg-red-900/20',        badge: 'alert' },
    { label: 'Resolution Rate',      value: `${stats?.overview?.resolutionRate ?? '—'}%`, icon: CheckCircle, colorClass: 'text-green-600 bg-green-50 dark:bg-green-900/20', badge: '+5%' },
    { label: 'Avg Resolution Time',  value: `${stats?.overview?.avgResolutionTime ?? '—'} min`, icon: Clock, colorClass: 'text-amber-600 bg-amber-50 dark:bg-amber-900/20',  badge: '' },
    { label: 'Carbon Saved',         value: `${stats?.waste?.carbonSaved ?? '—'} kg`, icon: Leaf,        colorClass: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20', badge: '' },
    { label: 'Total Citizens',       value: stats?.users?.totalCitizens ?? '—',      icon: Users,        colorClass: 'text-purple-600 bg-purple-50 dark:bg-purple-900/20', badge: '' },
    { label: 'Collection Efficiency',value: `${stats?.waste?.collectionEfficiency ?? '—'}%`, icon: TrendingUp, colorClass: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-900/20', badge: '' },
  ];

  return (
    <AppShell title="Admin Dashboard">
      <div className="space-y-6">

        {/* ── Welcome Banner ───────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 dark:from-gray-950 dark:to-gray-900 text-white p-5 flex items-center justify-between gap-4"
        >
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Shield size={16} className="text-primary-400" />
              <span className="text-primary-400 text-xs font-semibold uppercase tracking-widest">Admin Panel</span>
            </div>
            <h2 className="text-xl font-bold">Welcome back, {user?.name?.split(' ')[0]} 👋</h2>
            <p className="text-gray-400 text-sm mt-0.5">EcoFlow AI — Gujarat Municipal Waste Management System</p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button onClick={fetchAll} className="btn-secondary text-xs py-2 flex items-center gap-1 bg-white/10 border-white/10 text-white hover:bg-white/20">
              <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
            <Link to="/admin/map" className="btn-primary text-xs py-2 flex items-center gap-1">
              <Map size={12} /> Live Map
            </Link>
          </div>
        </motion.div>

        {/* ── KPI Grid (8 cards) ───────────────────────────────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {KPI_CARDS.map(({ label, value, icon, colorClass, badge }, idx) => (
            <KPICard key={label} label={label} value={value} icon={icon}
              colorClass={colorClass} badge={badge} loading={loading} idx={idx} />
          ))}
        </div>

        {/* ── Charts Row ───────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Monthly Trend Line Chart */}
          <div className="lg:col-span-2 card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="section-header flex items-center gap-2">
                <Activity size={16} className="text-primary-600" />
                6-Month Complaint Trend
              </h3>
              <Link to="/admin/analytics" className="text-xs text-primary-600 hover:text-primary-700 flex items-center gap-1">
                Full Analytics <ArrowRight size={12} />
              </Link>
            </div>
            <div className="h-52">
              {loading ? <div className="skeleton h-full rounded-xl" /> :
               monthlyTrend.length > 0 ? (
                <Line data={lineData} options={{
                  responsive: true, maintainAspectRatio: false,
                  plugins: { legend: { display: true, position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } } },
                  scales: {
                    x: { grid: { display: false }, ticks: { font: { size: 10 } } },
                    y: { grid: { color: '#f3f4f6' }, beginAtZero: true, ticks: { font: { size: 10 } } },
                  },
                }} />
              ) : (
                <div className="flex items-center justify-center h-full text-gray-400 text-sm">No data yet — start receiving complaints!</div>
              )}
            </div>
          </div>

          {/* Doughnut Status */}
          <div className="card">
            <h3 className="section-header mb-1">Complaint Status</h3>
            <p className="text-xs text-gray-400 mb-3">All-time overview</p>
            <div className="h-44 flex items-center justify-center">
              {loading ? <div className="skeleton w-40 h-40 rounded-full" /> : (
                <Doughnut data={doughnutData} options={{
                  responsive: true, maintainAspectRatio: false,
                  plugins: {
                    legend: { display: true, position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } },
                  },
                  cutout: '65%',
                }} />
              )}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              {[
                { label: 'Resolved', val: stats?.overview?.resolvedComplaints || 0, color: 'text-green-600' },
                { label: 'Pending',  val: stats?.overview?.pendingComplaints  || 0, color: 'text-amber-600' },
                { label: 'Total',    val: stats?.overview?.totalComplaints    || 0, color: 'text-blue-600' },
              ].map(({ label, val, color }) => (
                <div key={label}>
                  <div className={`text-lg font-bold ${color}`}>{loading ? '—' : val}</div>
                  <div className="text-[10px] text-gray-400">{label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Middle Row: AI Summary + Quick Nav ──────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

          {/* AI Municipal Summary */}
          <div className="card h-full">
            <div className="flex items-center justify-between mb-3">
              <h3 className="section-header flex items-center gap-2">
                <Sparkles className="text-primary-600" size={18} />
                IBM Granite AI Summary
              </h3>
              <button
                onClick={fetchAISummary}
                disabled={summaryLoading}
                className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1"
              >
                {summaryLoading
                  ? <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : <Zap size={12} />}
                {summaryLoading ? 'Generating...' : 'Generate'}
              </button>
            </div>
            {summaryLoading ? (
              <div className="space-y-2">
                {[1,2,3].map(i => <div key={i} className="skeleton h-4 rounded" />)}
              </div>
            ) : aiSummary ? (
              <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{aiSummary}</p>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="w-12 h-12 bg-primary-50 dark:bg-primary-900/20 rounded-2xl flex items-center justify-center mb-3">
                  <Sparkles className="text-primary-500" size={22} />
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs">
                  Click <strong>Generate</strong> to get a real-time AI-powered daily summary using IBM Granite LLM.
                </p>
              </div>
            )}
          </div>

          {/* Quick Navigation */}
          <div className="card">
            <h3 className="section-header mb-4">Quick Navigation</h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Analytics',   icon: BarChart3,   href: '/admin/analytics', color: 'bg-blue-500',   desc: 'Ward heatmaps & trends' },
                { label: 'Live Map',    icon: Map,          href: '/admin/map',       color: 'bg-green-500',  desc: 'Real-time vehicles & bins' },
                { label: 'Complaints',  icon: AlertCircle,  href: '/admin/complaints',color: 'bg-amber-500',  desc: 'Manage & assign' },
                { label: 'Users',       icon: Users,        href: '/admin/users',     color: 'bg-purple-500', desc: 'Citizens, workers, drivers' },
                { label: 'Vehicles',    icon: Car,          href: '/admin/vehicles',  color: 'bg-cyan-500',   desc: 'Fleet management' },
                { label: 'AI Chat',     icon: Sparkles,     href: '/ai-chat',         color: 'bg-indigo-500', desc: 'IBM Granite assistant' },
              ].map(({ label, icon: Icon, href, color, desc }) => (
                <Link
                  key={label}
                  to={href}
                  className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 dark:border-gray-700 hover:shadow-md hover:-translate-y-0.5 transition-all group"
                >
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${color} text-white shrink-0 group-hover:scale-110 transition-transform`}>
                    <Icon size={16} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">{label}</p>
                    <p className="text-[10px] text-gray-400 truncate">{desc}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* ── Recent Complaints ────────────────────────────────── */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-header flex items-center gap-2">
              <AlertOctagon size={16} className="text-amber-500" />
              Recent Complaints
            </h3>
            <Link to="/admin/complaints" className="text-xs text-primary-600 hover:text-primary-700 flex items-center gap-1">
              View All <ArrowRight size={12} />
            </Link>
          </div>
          {loading ? (
            <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="skeleton h-12 rounded-xl" />)}</div>
          ) : recent.length === 0 ? (
            <p className="text-center py-6 text-gray-400 text-sm">No complaints yet.</p>
          ) : (
            <div className="divide-y divide-gray-50 dark:divide-gray-700/50">
              {recent.map((c) => (
                <div key={c._id} className="flex items-center gap-3 py-3 px-1 hover:bg-gray-50 dark:hover:bg-gray-700/30 rounded-xl transition-colors">
                  <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${STATUS_DOT[c.status] || 'bg-gray-400'}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{c.title}</p>
                    <p className="text-xs text-gray-400">
                      {c.ticketId} · {c.ward} · {c.citizen?.name || 'N/A'} · {formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                      c.urgency === 'critical' ? 'bg-red-100 text-red-700' :
                      c.urgency === 'high'     ? 'bg-orange-100 text-orange-700' :
                      c.urgency === 'medium'   ? 'bg-yellow-100 text-yellow-700' :
                                                 'bg-gray-100 text-gray-500'
                    }`}>{c.urgency}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold capitalize ${
                      c.status === 'resolved'    ? 'bg-green-100 text-green-700' :
                      c.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                      c.status === 'assigned'    ? 'bg-purple-100 text-purple-700' :
                                                   'bg-amber-100 text-amber-700'
                    }`}>{c.status.replace(/_/g, ' ')}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Users & Fleet Summary ───────────────────────────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Citizens',       value: stats?.users?.totalCitizens  ?? '—', icon: '👤', bg: 'bg-purple-50 dark:bg-purple-900/10',  border: 'border-purple-100 dark:border-purple-800/30' },
            { label: 'Workers',        value: stats?.users?.totalWorkers   ?? '—', icon: '🦺', bg: 'bg-blue-50 dark:bg-blue-900/10',      border: 'border-blue-100 dark:border-blue-800/30' },
            { label: 'Drivers',        value: stats?.users?.totalDrivers   ?? '—', icon: '🚛', bg: 'bg-amber-50 dark:bg-amber-900/10',    border: 'border-amber-100 dark:border-amber-800/30' },
            { label: 'Total Vehicles', value: stats?.fleet?.totalVehicles  ?? '—', icon: '🚚', bg: 'bg-green-50 dark:bg-green-900/10',    border: 'border-green-100 dark:border-green-800/30' },
          ].map(({ label, value, icon, bg, border }) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`card ${bg} border ${border} text-center py-5`}
            >
              <div className="text-3xl mb-2">{icon}</div>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">{loading ? '—' : value}</div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{label}</div>
            </motion.div>
          ))}
        </div>

        {/* ── Waste & Collection Stats ─────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {[
            {
              label: 'Total Bins',
              value: stats?.waste?.totalDustbins ?? '—',
              sub: `${stats?.waste?.overflowBins ?? 0} overflowing`,
              color: 'text-red-500',
              icon: Trash2,
              bg: 'bg-red-50 dark:bg-red-900/10',
            },
            {
              label: 'Collection Efficiency',
              value: `${stats?.waste?.collectionEfficiency ?? '—'}%`,
              sub: `${stats?.fleet?.totalVehicles ?? 0} vehicles total`,
              color: 'text-green-500',
              icon: TrendingUp,
              bg: 'bg-green-50 dark:bg-green-900/10',
            },
            {
              label: 'Carbon Saved',
              value: `${stats?.waste?.carbonSaved ?? '—'} kg`,
              sub: `≈ ${Math.floor((stats?.waste?.carbonSaved || 0) / 21)} trees/year equivalent`,
              color: 'text-emerald-500',
              icon: Leaf,
              bg: 'bg-emerald-50 dark:bg-emerald-900/10',
            },
          ].map(({ label, value, sub, color, icon: Icon, bg }) => (
            <div key={label} className={`card ${bg} border border-gray-100 dark:border-gray-700`}>
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center`}>
                  <Icon className={color} size={20} />
                </div>
                <div>
                  <p className="text-xs text-gray-500">{label}</p>
                  <p className={`text-xl font-bold ${color}`}>{loading ? '—' : value}</p>
                </div>
              </div>
              <p className="text-xs text-gray-400">{sub}</p>
            </div>
          ))}
        </div>

      </div>
    </AppShell>
  );
}
