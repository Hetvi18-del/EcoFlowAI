/**
 * Worker Dashboard
 * Assigned complaints, task list, performance, navigation
 */
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle, Clock, AlertCircle, MapPin, RefreshCw, ChevronRight, TrendingUp } from 'lucide-react';
import AppShell from '../../components/common/AppShell';
import { workerAPI, complaintAPI } from '../../services/api.service';
import { useAuth } from '../../context/AuthContext';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';

const URGENCY_COLORS = {
  low: 'bg-blue-50 border-blue-200 text-blue-700',
  medium: 'bg-yellow-50 border-yellow-200 text-yellow-700',
  high: 'bg-orange-50 border-orange-200 text-orange-700',
  critical: 'bg-red-50 border-red-200 text-red-700',
};

const STATUS_STEPS = ['pending', 'assigned', 'in_progress', 'resolved'];

export default function WorkerDashboard() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => { fetchDashboard(); }, []);

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const { data } = await workerAPI.getDashboard();
      setDashboard(data);
    } catch {} finally { setLoading(false); }
  };

  const updateStatus = async (complaintId, status) => {
    setUpdatingId(complaintId);
    try {
      await complaintAPI.updateStatus(complaintId, { status, note: `Status updated to ${status} by ${user.name}` });
      toast.success(`Status updated to ${status}`);
      fetchDashboard();
    } catch {} finally { setUpdatingId(null); }
  };

  const perf = dashboard?.performance || {};

  return (
    <AppShell title="Worker Dashboard">
      <div className="space-y-5">
        {/* Performance Summary */}
        <div className="card bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-0">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold">Hello, {user?.name?.split(' ')[0]}! 👷</h2>
              <p className="text-blue-200 text-sm">{user?.ward || 'Ward'} — Sanitation Worker</p>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold">{perf.resolutionRate || 0}%</div>
              <div className="text-blue-200 text-xs">Resolution Rate</div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4 mt-4">
            {[
              { label: 'Total Assigned', value: perf.totalAssigned || 0 },
              { label: 'Resolved', value: perf.resolved || 0 },
              { label: 'Pending', value: perf.pending || 0 },
            ].map(({ label, value }) => (
              <div key={label} className="bg-white/10 rounded-xl p-3 text-center">
                <div className="text-2xl font-bold">{value}</div>
                <div className="text-blue-200 text-xs">{label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Assigned Today', value: dashboard?.recentComplaints?.filter((c) => c.status === 'assigned').length || 0, icon: AlertCircle, color: 'text-amber-600 bg-amber-50' },
            { label: 'In Progress', value: dashboard?.recentComplaints?.filter((c) => c.status === 'in_progress').length || 0, icon: Clock, color: 'text-blue-600 bg-blue-50' },
            { label: 'Resolved', value: perf.resolved || 0, icon: CheckCircle, color: 'text-green-600 bg-green-50' },
            { label: 'Total', value: perf.totalAssigned || 0, icon: TrendingUp, color: 'text-purple-600 bg-purple-50' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="stat-card">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
                <Icon size={18} />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900 dark:text-white">{value}</div>
                <div className="text-xs text-gray-500">{label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Assigned Complaints */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-header">My Assigned Tasks</h3>
            <button onClick={fetchDashboard} className="btn-secondary py-1.5 text-xs flex items-center gap-1">
              <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>

          {loading ? (
            <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="skeleton h-24 rounded-xl" />)}</div>
          ) : (dashboard?.recentComplaints || []).length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <CheckCircle className="mx-auto mb-2 text-green-400" size={40} />
              <p>All caught up! No complaints assigned.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {(dashboard?.recentComplaints || []).map((c) => (
                <motion.div key={c._id} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}
                  className={`border rounded-2xl p-4 ${URGENCY_COLORS[c.urgency] || 'bg-gray-50 border-gray-200'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-mono font-semibold">{c.ticketId}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold capitalize ${c.status === 'resolved' ? 'bg-green-100 text-green-700' : 'bg-white/60 text-inherit'}`}>{c.status}</span>
                      </div>
                      <p className="font-medium text-sm truncate">{c.title}</p>
                      <div className="flex items-center gap-3 mt-1 text-xs opacity-75">
                        <span className="flex items-center gap-1"><MapPin size={10} />{c.ward}</span>
                        <span>👤 {c.citizen?.name || 'N/A'}</span>
                        <span>🕐 {formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}</span>
                      </div>
                    </div>
                    {/* Status Actions */}
                    {c.status !== 'resolved' && (
                      <div className="flex flex-col gap-1 shrink-0">
                        {c.status === 'assigned' && (
                          <button onClick={() => updateStatus(c._id, 'in_progress')} disabled={updatingId === c._id}
                            className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 whitespace-nowrap disabled:opacity-50">
                            {updatingId === c._id ? '...' : 'Start Work'}
                          </button>
                        )}
                        {c.status === 'in_progress' && (
                          <button onClick={() => updateStatus(c._id, 'resolved')} disabled={updatingId === c._id}
                            className="text-xs bg-green-600 text-white px-3 py-1.5 rounded-lg hover:bg-green-700 whitespace-nowrap disabled:opacity-50">
                            {updatingId === c._id ? '...' : 'Mark Resolved ✓'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
