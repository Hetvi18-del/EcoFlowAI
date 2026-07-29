/**
 * Admin Complaints Management
 */
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Filter, RefreshCw, AlertCircle, CheckCircle, Clock, User } from 'lucide-react';
import AppShell from '../../components/common/AppShell';
import { complaintAPI, workerAPI } from '../../services/api.service';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';

const STATUS_OPTS = ['', 'pending', 'assigned', 'in_progress', 'resolved', 'closed'];
const URGENCY_OPTS = ['', 'low', 'medium', 'high', 'critical'];

const STATUS_COLORS = {
  pending: 'bg-amber-100 text-amber-700',
  assigned: 'bg-blue-100 text-blue-700',
  in_progress: 'bg-purple-100 text-purple-700',
  resolved: 'bg-green-100 text-green-700',
  closed: 'bg-gray-100 text-gray-600',
  rejected: 'bg-red-100 text-red-700',
};

const URGENCY_COLORS = {
  low: 'bg-gray-100 text-gray-600',
  medium: 'bg-yellow-100 text-yellow-700',
  high: 'bg-orange-100 text-orange-700',
  critical: 'bg-red-100 text-red-700',
};

export default function AdminComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', urgency: '', page: 1 });
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [assignWorker, setAssignWorker] = useState('');
  const [assigning, setAssigning] = useState(false);

  useEffect(() => { fetchComplaints(); }, [filters]);
  useEffect(() => {
    workerAPI.getDashboard && workerAPI.getDashboard().catch(() => {});
    // Fetch workers list for assignment
  }, []);

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const { data } = await complaintAPI.getAll({
        status: filters.status || undefined,
        urgency: filters.urgency || undefined,
        page: filters.page,
        limit: 20,
      });
      setComplaints(data.complaints || []);
      setPagination(data);
    } catch {} finally { setLoading(false); }
  };

  const handleAssign = async (complaintId) => {
    if (!assignWorker) { toast.error('Select a worker'); return; }
    setAssigning(true);
    try {
      await complaintAPI.assign(complaintId, { workerId: assignWorker, department: 'waste_collection_team' });
      toast.success('Complaint assigned!');
      setSelectedComplaint(null);
      fetchComplaints();
    } catch {} finally { setAssigning(false); }
  };

  return (
    <AppShell title="Complaint Management">
      <div className="space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h2 className="page-title">Complaints</h2>
          <button onClick={fetchComplaints} className="btn-secondary text-sm flex items-center gap-2">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>

        {/* Filters */}
        <div className="card flex flex-wrap gap-4">
          <div>
            <label className="label text-xs">Status</label>
            <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })} className="input py-2 text-sm">
              {STATUS_OPTS.map((s) => <option key={s} value={s}>{s || 'All Statuses'}</option>)}
            </select>
          </div>
          <div>
            <label className="label text-xs">Urgency</label>
            <select value={filters.urgency} onChange={(e) => setFilters({ ...filters, urgency: e.target.value, page: 1 })} className="input py-2 text-sm">
              {URGENCY_OPTS.map((u) => <option key={u} value={u}>{u || 'All Urgencies'}</option>)}
            </select>
          </div>
        </div>

        {/* Stats Summary */}
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: 'Total', value: pagination.totalRecords || 0, color: 'text-blue-600' },
            { label: 'Pending', value: complaints.filter(c => c.status === 'pending').length, color: 'text-amber-600' },
            { label: 'In Progress', value: complaints.filter(c => c.status === 'in_progress').length, color: 'text-purple-600' },
            { label: 'Resolved', value: complaints.filter(c => c.status === 'resolved').length, color: 'text-green-600' },
          ].map(({ label, value, color }) => (
            <div key={label} className="card py-3 text-center">
              <div className={`text-2xl font-bold ${color}`}>{value}</div>
              <div className="text-xs text-gray-500">{label}</div>
            </div>
          ))}
        </div>

        {/* Table */}
        <div className="card overflow-x-auto">
          {loading ? (
            <div className="space-y-3">{[1, 2, 3, 4, 5].map(i => <div key={i} className="skeleton h-14 rounded-xl" />)}</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-700">
                  {['Ticket ID', 'Title', 'Citizen', 'Ward', 'Category', 'Urgency', 'Status', 'Created', 'Actions'].map((h) => (
                    <th key={h} className="text-left py-3 px-3 text-xs font-semibold text-gray-500 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-700/50">
                {complaints.map((c) => (
                  <tr key={c._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                    <td className="py-3 px-3 font-mono text-xs text-blue-600">{c.ticketId}</td>
                    <td className="py-3 px-3 max-w-[200px]">
                      <p className="font-medium text-gray-900 dark:text-white truncate">{c.title}</p>
                    </td>
                    <td className="py-3 px-3 text-gray-600 dark:text-gray-400 text-xs">{c.citizen?.name || 'N/A'}</td>
                    <td className="py-3 px-3 text-gray-600 dark:text-gray-400 text-xs">{c.ward}</td>
                    <td className="py-3 px-3 text-xs capitalize text-gray-600">{c.category?.replace(/_/g, ' ')}</td>
                    <td className="py-3 px-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${URGENCY_COLORS[c.urgency]}`}>{c.urgency}</span>
                    </td>
                    <td className="py-3 px-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${STATUS_COLORS[c.status]}`}>{c.status}</span>
                    </td>
                    <td className="py-3 px-3 text-xs text-gray-500">{formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}</td>
                    <td className="py-3 px-3">
                      {c.status === 'pending' && (
                        <button onClick={() => setSelectedComplaint(c)} className="text-xs text-primary-600 hover:text-primary-700 font-medium">
                          Assign
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {complaints.length === 0 && !loading && (
            <div className="text-center py-10 text-gray-400">No complaints found</div>
          )}
        </div>

        {/* Assign Modal */}
        {selectedComplaint && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-md shadow-2xl">
              <h3 className="text-lg font-bold mb-4">Assign Complaint</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                <strong>{selectedComplaint.ticketId}</strong>: {selectedComplaint.title}
              </p>
              <div className="mb-4">
                <label className="label">Select Worker</label>
                <input
                  placeholder="Worker ID (paste from Users page)"
                  value={assignWorker}
                  onChange={(e) => setAssignWorker(e.target.value)}
                  className="input"
                />
              </div>
              <div className="flex gap-3">
                <button onClick={() => handleAssign(selectedComplaint._id)} disabled={assigning} className="btn-primary flex-1 flex items-center justify-center gap-2">
                  {assigning ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : null}
                  {assigning ? 'Assigning...' : 'Assign Worker'}
                </button>
                <button onClick={() => setSelectedComplaint(null)} className="btn-secondary flex-1">Cancel</button>
              </div>
            </motion.div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
