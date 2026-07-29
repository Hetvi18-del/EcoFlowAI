/**
 * Citizen Dashboard
 * Main hub for citizens: stats, recent complaints, map, quick actions
 */
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle, MapPin, Recycle, Gift, Plus, Truck, CheckCircle,
  Clock, Leaf, TrendingUp, MessageSquare, Camera
} from 'lucide-react';
import AppShell from '../../components/common/AppShell';
import { complaintAPI, rewardAPI } from '../../services/api.service';
import { useAuth } from '../../context/AuthContext';
import { formatDistanceToNow } from 'date-fns';

const STATUS_STYLES = {
  pending: 'badge-warning',
  assigned: 'badge-info',
  in_progress: 'badge-info',
  resolved: 'badge-success',
  closed: 'badge-gray',
  rejected: 'badge-danger',
};

const URGENCY_STYLES = {
  low: 'urgency-low',
  medium: 'urgency-medium',
  high: 'urgency-high',
  critical: 'urgency-critical',
};

export default function CitizenDashboard() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [stats, setStats] = useState(null);
  const [rewards, setRewards] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [cRes, rRes] = await Promise.all([
          complaintAPI.getAll({ limit: 5 }),
          rewardAPI.getAll(),
        ]);
        setComplaints(cRes.data.complaints || []);
        setRewards(rRes.data);

        // Build stats from complaints
        const all = cRes.data.complaints || [];
        setStats({
          total: cRes.data.totalRecords || all.length,
          pending: all.filter((c) => ['pending', 'assigned'].includes(c.status)).length,
          resolved: all.filter((c) => c.status === 'resolved').length,
          points: rRes.data.totalPoints || 0,
        });
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const quickActions = [
    { icon: Plus, label: 'New Complaint', href: '/citizen/complaint/new', color: 'bg-red-500 text-white' },
    { icon: MapPin, label: 'Nearby Bins', href: '/citizen/dustbins', color: 'bg-blue-500 text-white' },
    { icon: Camera, label: 'Waste Checker', href: '/citizen/waste-checker', color: 'bg-green-500 text-white' },
    { icon: MessageSquare, label: 'AI Assistant', href: '/ai-chat', color: 'bg-purple-500 text-white' },
    { icon: Gift, label: 'My Rewards', href: '/citizen/rewards', color: 'bg-amber-500 text-white' },
    { icon: Truck, label: 'Track Truck', href: '/citizen/dustbins', color: 'bg-indigo-500 text-white' },
  ];

  return (
    <AppShell title="Citizen Dashboard">
      {/* Welcome Banner */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass rounded-2xl p-5 mb-6 bg-gradient-to-r from-primary-600 to-eco-600 text-white border-0"
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-bold">Hello, {user?.name?.split(' ')[0]}! 👋</h2>
            <p className="text-primary-100 text-sm mt-1">Together we're keeping {user?.ward || 'your ward'} clean and green.</p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-bold">{stats?.points || user?.rewardPoints || 0}</div>
            <div className="text-primary-200 text-xs">Green Points</div>
          </div>
        </div>
        {/* Progress bar */}
        <div className="mt-4">
          <div className="flex justify-between text-xs text-primary-200 mb-1">
            <span>Eco Level</span>
            <span>{Math.min(Math.floor(((stats?.points || 0) % 500) / 5), 100)}%</span>
          </div>
          <div className="h-2 bg-white/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-white rounded-full transition-all duration-1000"
              style={{ width: `${Math.min(Math.floor(((stats?.points || 0) % 500) / 5), 100)}%` }}
            />
          </div>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Complaints', value: stats?.total ?? '—', icon: AlertCircle, color: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20' },
          { label: 'Pending', value: stats?.pending ?? '—', icon: Clock, color: 'text-amber-600 bg-amber-50 dark:bg-amber-900/20' },
          { label: 'Resolved', value: stats?.resolved ?? '—', icon: CheckCircle, color: 'text-green-600 bg-green-50 dark:bg-green-900/20' },
          { label: 'Green Points', value: stats?.points ?? user?.rewardPoints ?? '—', icon: Gift, color: 'text-purple-600 bg-purple-50 dark:bg-purple-900/20' },
        ].map(({ label, value, icon: Icon, color }, idx) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            className="stat-card"
          >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
              <Icon size={20} />
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">{loading ? '—' : value}</div>
              <div className="text-xs text-gray-500 dark:text-gray-400">{label}</div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="mb-6">
        <h3 className="section-header mb-4">Quick Actions</h3>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {quickActions.map(({ icon: Icon, label, href, color }, idx) => (
            <motion.div key={label} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: idx * 0.04 }}>
              <Link to={href} className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 hover:shadow-md hover:-translate-y-0.5 transition-all">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm ${color}`}>
                  <Icon size={22} />
                </div>
                <span className="text-xs font-medium text-gray-600 dark:text-gray-400 text-center leading-tight">{label}</span>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Recent Complaints */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="section-header">Recent Complaints</h3>
          <Link to="/citizen/complaint/new" className="btn-outline text-sm py-1.5 px-4 flex items-center gap-1">
            <Plus size={14} /> New
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton h-16 rounded-xl" />
            ))}
          </div>
        ) : complaints.length === 0 ? (
          <div className="text-center py-10">
            <Leaf className="mx-auto text-gray-300 dark:text-gray-600 mb-3" size={48} />
            <p className="text-gray-500 dark:text-gray-400">No complaints yet. Great job keeping your area clean! 🌿</p>
            <Link to="/citizen/complaint/new" className="btn-primary mt-4 inline-flex items-center gap-2">
              <Plus size={16} /> Submit First Complaint
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-700">
            {complaints.map((c) => (
              <Link key={c._id} to={`/citizen/complaint/${c._id}`} className="flex items-start gap-3 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/30 rounded-xl px-2 -mx-2 transition-colors">
                <div className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-700 flex items-center justify-center shrink-0 mt-0.5">
                  <AlertCircle size={16} className="text-gray-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{c.title}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {c.ticketId} • {c.ward} • {formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}
                  </p>
                </div>
                <div className="shrink-0 flex flex-col items-end gap-1">
                  <span className={STATUS_STYLES[c.status] || 'badge-gray'}>{c.status}</span>
                  <span className={URGENCY_STYLES[c.urgency] || ''}>{c.urgency}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
