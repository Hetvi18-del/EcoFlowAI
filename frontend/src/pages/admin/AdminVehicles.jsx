/**
 * Admin Vehicles Page
 */
import { useState, useEffect } from 'react';
import { Truck, RefreshCw, Plus, Battery } from 'lucide-react';
import AppShell from '../../components/common/AppShell';
import { vehicleAPI } from '../../services/api.service';
import toast from 'react-hot-toast';

const STATUS_COLORS = {
  available: 'bg-green-100 text-green-700',
  on_route: 'bg-blue-100 text-blue-700',
  maintenance: 'bg-amber-100 text-amber-700',
  breakdown: 'bg-red-100 text-red-700',
  offline: 'bg-gray-100 text-gray-600',
};

export default function AdminVehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newVehicle, setNewVehicle] = useState({ vehicleNumber: '', vehicleType: 'compactor_truck', capacity: 1000, fuelType: 'diesel' });
  const [adding, setAdding] = useState(false);

  useEffect(() => { fetchVehicles(); }, []);

  const fetchVehicles = async () => {
    setLoading(true);
    try {
      const { data } = await vehicleAPI.getAll();
      setVehicles(data.vehicles || []);
    } catch {} finally { setLoading(false); }
  };

  const handleAdd = async () => {
    if (!newVehicle.vehicleNumber) { toast.error('Vehicle number is required'); return; }
    setAdding(true);
    try {
      await vehicleAPI.create(newVehicle);
      toast.success('Vehicle added!');
      setShowAdd(false);
      fetchVehicles();
    } catch {} finally { setAdding(false); }
  };

  return (
    <AppShell title="Vehicle Management">
      <div className="space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h2 className="page-title flex items-center gap-2"><Truck size={24} />Fleet Management</h2>
          <div className="flex gap-2">
            <button onClick={() => setShowAdd(true)} className="btn-primary text-sm flex items-center gap-2"><Plus size={14} />Add Vehicle</button>
            <button onClick={fetchVehicles} className="btn-secondary text-sm"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} /></button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 lg:grid-cols-5 gap-3">
          {[
            { label: 'Total', value: vehicles.length },
            { label: 'On Route', value: vehicles.filter(v => v.status === 'on_route').length },
            { label: 'Available', value: vehicles.filter(v => v.status === 'available').length },
            { label: 'Maintenance', value: vehicles.filter(v => v.status === 'maintenance').length },
            { label: 'Offline', value: vehicles.filter(v => v.status === 'offline').length },
          ].map(({ label, value }) => (
            <div key={label} className="card py-3 text-center">
              <div className="text-xl font-bold text-gray-900 dark:text-white">{value}</div>
              <div className="text-xs text-gray-500">{label}</div>
            </div>
          ))}
        </div>

        {/* Vehicle Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading ? (
            Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-48 rounded-2xl" />)
          ) : vehicles.map((v) => (
            <div key={v._id} className="card space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
                    <Truck className="text-blue-600" size={20} />
                  </div>
                  <div>
                    <p className="font-bold text-gray-900 dark:text-white">{v.vehicleNumber}</p>
                    <p className="text-xs text-gray-500 capitalize">{v.vehicleType?.replace(/_/g, ' ')}</p>
                  </div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${STATUS_COLORS[v.status]}`}>{v.status?.replace(/_/g, ' ')}</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-gray-500 text-xs">Driver</span><p className="font-medium text-gray-800 dark:text-gray-200 truncate">{v.currentDriver?.name || 'Unassigned'}</p></div>
                <div><span className="text-gray-500 text-xs">Capacity</span><p className="font-medium">{v.capacity} kg</p></div>
                <div><span className="text-gray-500 text-xs">Current Load</span><p className="font-medium">{v.currentLoad || 0} kg</p></div>
                <div><span className="text-gray-500 text-xs">Fuel Type</span><p className="font-medium capitalize">{v.fuelType}</p></div>
              </div>
              <div>
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                  <span className="flex items-center gap-1"><Battery size={12} />Fuel Level</span>
                  <span>{v.fuelLevel || 0}%</span>
                </div>
                <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${v.fuelLevel || 0}%`,
                      background: (v.fuelLevel || 0) < 25 ? '#ef4444' : (v.fuelLevel || 0) < 50 ? '#f59e0b' : '#22c55e',
                    }}
                  />
                </div>
              </div>
              {v.assignedWards?.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {v.assignedWards.slice(0, 3).map((ward) => (
                    <span key={ward} className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 px-2 py-0.5 rounded-full">{ward}</span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {vehicles.length === 0 && !loading && (
          <div className="text-center py-12 text-gray-400">
            <Truck className="mx-auto mb-3" size={48} />
            <p>No vehicles registered. Click "Add Vehicle" to get started.</p>
          </div>
        )}

        {/* Add Vehicle Modal */}
        {showAdd && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-md shadow-2xl">
              <h3 className="text-lg font-bold mb-4">Add New Vehicle</h3>
              <div className="space-y-4">
                {[
                  { key: 'vehicleNumber', label: 'Vehicle Number', placeholder: 'GJ01AB1234' },
                  { key: 'capacity', label: 'Capacity (kg)', placeholder: '1000', type: 'number' },
                ].map(({ key, label, placeholder, type = 'text' }) => (
                  <div key={key}>
                    <label className="label">{label}</label>
                    <input type={type} value={newVehicle[key]} onChange={(e) => setNewVehicle({ ...newVehicle, [key]: e.target.value })}
                      placeholder={placeholder} className="input" />
                  </div>
                ))}
                <div>
                  <label className="label">Vehicle Type</label>
                  <select value={newVehicle.vehicleType} onChange={(e) => setNewVehicle({ ...newVehicle, vehicleType: e.target.value })} className="input">
                    {['compactor_truck', 'tipper_truck', 'auto_rickshaw', 'mini_truck', 'container_truck'].map((t) => (
                      <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Fuel Type</label>
                  <select value={newVehicle.fuelType} onChange={(e) => setNewVehicle({ ...newVehicle, fuelType: e.target.value })} className="input">
                    {['diesel', 'cng', 'electric', 'petrol'].map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button onClick={handleAdd} disabled={adding} className="btn-primary flex-1 flex items-center justify-center gap-2">
                  {adding ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Plus size={16} />}
                  {adding ? 'Adding...' : 'Add Vehicle'}
                </button>
                <button onClick={() => setShowAdd(false)} className="btn-secondary flex-1">Cancel</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
