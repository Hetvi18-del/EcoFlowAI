/**
 * Admin Users Page
 */
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, Search, RefreshCw, CheckCircle, XCircle, Crown } from 'lucide-react';
import AppShell from '../../components/common/AppShell';
import { userAPI } from '../../services/api.service';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';

const ROLE_BADGES = {
  citizen: 'bg-green-100 text-green-700',
  worker: 'bg-blue-100 text-blue-700',
  driver: 'bg-orange-100 text-orange-700',
  admin: 'bg-purple-100 text-purple-700',
};

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ role: '', search: '', page: 1 });
  const [pagination, setPagination] = useState({});
  const [togglingId, setTogglingId] = useState(null);

  useEffect(() => { fetchUsers(); }, [filters]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { data } = await userAPI.getAll({
        role: filters.role || undefined,
        search: filters.search || undefined,
        page: filters.page,
        limit: 20,
      });
      setUsers(data.users || []);
      setPagination(data);
    } catch {} finally { setLoading(false); }
  };

  const toggleActive = async (userId) => {
    setTogglingId(userId);
    try {
      const { data } = await userAPI.toggleActive(userId);
      toast.success(data.message);
      fetchUsers();
    } catch {} finally { setTogglingId(null); }
  };

  return (
    <AppShell title="User Management">
      <div className="space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h2 className="page-title flex items-center gap-2"><Users size={24} />User Management</h2>
          <button onClick={fetchUsers} className="btn-secondary text-sm flex items-center gap-2">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>

        {/* Filters */}
        <div className="card flex flex-wrap gap-4">
          <div className="flex-1 min-w-48">
            <label className="label text-xs">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-3 text-gray-400" size={14} />
              <input
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
                placeholder="Search name or email..."
                className="input pl-9 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="label text-xs">Role</label>
            <select value={filters.role} onChange={(e) => setFilters({ ...filters, role: e.target.value, page: 1 })} className="input py-2 text-sm">
              <option value="">All Roles</option>
              <option value="citizen">Citizen</option>
              <option value="worker">Worker</option>
              <option value="driver">Driver</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: 'Total', value: pagination.totalRecords || 0, color: 'text-gray-900 dark:text-white' },
            { label: 'Citizens', value: users.filter(u => u.role === 'citizen').length, color: 'text-green-600' },
            { label: 'Workers', value: users.filter(u => u.role === 'worker').length, color: 'text-blue-600' },
            { label: 'Drivers', value: users.filter(u => u.role === 'driver').length, color: 'text-orange-600' },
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
            <div className="space-y-3">{[1, 2, 3, 4].map(i => <div key={i} className="skeleton h-14 rounded-xl" />)}</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-700">
                  {['Name', 'Email', 'Phone', 'Role', 'Ward', 'Points', 'Status', 'Joined', 'Actions'].map((h) => (
                    <th key={h} className="text-left py-3 px-3 text-xs font-semibold text-gray-500 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-700/50">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 flex items-center justify-center font-bold text-xs">
                          {u.name?.[0]?.toUpperCase()}
                        </div>
                        <span className="font-medium text-gray-900 dark:text-white">{u.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-gray-600 dark:text-gray-400 text-xs">{u.email}</td>
                    <td className="py-3 px-3 text-gray-600 dark:text-gray-400 text-xs">{u.phone || '—'}</td>
                    <td className="py-3 px-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${ROLE_BADGES[u.role]}`}>{u.role}</span>
                    </td>
                    <td className="py-3 px-3 text-xs text-gray-600 dark:text-gray-400">{u.ward || '—'}</td>
                    <td className="py-3 px-3 text-xs font-semibold text-primary-600">{u.rewardPoints || 0}</td>
                    <td className="py-3 px-3">
                      <span className={`flex items-center gap-1 text-xs font-medium ${u.isActive ? 'text-green-600' : 'text-red-500'}`}>
                        {u.isActive ? <CheckCircle size={12} /> : <XCircle size={12} />}
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs text-gray-500">
                      {u.createdAt ? formatDistanceToNow(new Date(u.createdAt), { addSuffix: true }) : '—'}
                    </td>
                    <td className="py-3 px-3">
                      <button onClick={() => toggleActive(u._id)} disabled={togglingId === u._id}
                        className={`text-xs font-medium px-2 py-1 rounded-lg transition-colors ${u.isActive ? 'text-red-600 hover:bg-red-50' : 'text-green-600 hover:bg-green-50'}`}>
                        {togglingId === u._id ? '...' : u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {users.length === 0 && !loading && (
            <div className="text-center py-10 text-gray-400">No users found</div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
