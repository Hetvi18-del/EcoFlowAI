/**
 * Driver Dashboard — Complete Route & GPS Management
 * Today's route, live GPS, stop management, overflow alerts, fuel & stats
 */
import { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Navigation, Truck, CheckCircle, AlertTriangle, RefreshCw,
  Play, MapPin, Fuel, Zap, Clock, Package, Route,
  ChevronRight, BarChart3, CheckCircle2
} from 'lucide-react';
import AppShell from '../../components/common/AppShell';
import { driverAPI, vehicleAPI, dustbinAPI } from '../../services/api.service';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

/* ─── Leaflet icons ───────────────────────────────────────────────────────── */
const truckIcon = L.divIcon({
  html: `<div style="font-size:28px;line-height:1;filter:drop-shadow(0 2px 6px rgba(0,0,0,0.35))">🚛</div>`,
  iconSize: [32, 32], iconAnchor: [16, 16], className: '',
});

const makeBinIcon = (status, isNext = false) => L.divIcon({
  html: `<div style="
    width:${isNext ? 20 : 14}px;height:${isNext ? 20 : 14}px;
    background:${status === 'overflow' ? '#ef4444' : status === 'near_full' ? '#f59e0b' : '#22c55e'};
    border-radius:50%;border:${isNext ? '3px' : '2px'} solid white;
    box-shadow:0 2px 8px rgba(0,0,0,0.3);
    ${isNext ? 'outline:3px solid rgba(59,130,246,0.5)' : ''}
  "></div>`,
  iconSize: [isNext ? 20 : 14, isNext ? 20 : 14],
  iconAnchor: [isNext ? 10 : 7, isNext ? 10 : 7],
  className: '',
});

/* ─── Fuel gauge component ────────────────────────────────────────────────── */
function FuelGauge({ level = 0 }) {
  const color = level <= 20 ? '#ef4444' : level <= 50 ? '#f59e0b' : '#22c55e';
  return (
    <div>
      <div className="flex justify-between text-xs text-gray-500 mb-1">
        <span className="flex items-center gap-1"><Fuel size={11} />Fuel</span>
        <span className="font-semibold" style={{ color }}>{level}%</span>
      </div>
      <div className="h-2.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-700"
          style={{ width: `${level}%`, background: color }} />
      </div>
      {level <= 20 && <p className="text-red-500 text-[10px] mt-1 font-medium">⚠ Low fuel — refuel soon</p>}
    </div>
  );
}

/* ─── Stop card ───────────────────────────────────────────────────────────── */
function StopCard({ stop, idx, isNext, onComplete, completing }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: idx * 0.04 }}
      className={`flex items-center gap-3 p-3.5 rounded-xl border transition-all ${
        stop.status === 'completed'
          ? 'border-green-200 bg-green-50 dark:border-green-800/40 dark:bg-green-900/10'
          : isNext
          ? 'border-blue-300 bg-blue-50 dark:border-blue-700 dark:bg-blue-900/20 shadow-sm'
          : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800'
      }`}
    >
      {/* Number / check */}
      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
        stop.status === 'completed'
          ? 'bg-green-500 text-white'
          : isNext
          ? 'bg-blue-500 text-white animate-pulse'
          : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
      }`}>
        {stop.status === 'completed' ? '✓' : isNext ? '→' : idx + 1}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
          {stop.location?.address || `Stop ${idx + 1}`}
        </p>
        <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
          <span className="font-mono">{stop.dustbin?.binId || '—'}</span>
          {stop.dustbin?.currentFillLevel !== undefined && (
            <span className={`px-1.5 py-0.5 rounded-full font-semibold ${
              stop.dustbin.currentFillLevel >= 90 ? 'bg-red-100 text-red-700' :
              stop.dustbin.currentFillLevel >= 70 ? 'bg-amber-100 text-amber-700' :
                                                    'bg-green-100 text-green-700'
            }`}>{stop.dustbin.currentFillLevel}% full</span>
          )}
        </div>
      </div>

      {/* Action */}
      {stop.status !== 'completed' && (
        <button
          onClick={() => onComplete(stop._id)}
          disabled={completing === stop._id}
          className={`shrink-0 text-xs font-semibold px-3 py-1.5 rounded-lg transition-all ${
            isNext
              ? 'bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50'
              : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200'
          }`}
        >
          {completing === stop._id ? '...' : 'Done ✓'}
        </button>
      )}
    </motion.div>
  );
}

/* ─── Main Component ─────────────────────────────────────────────────────── */
export default function DriverDashboard() {
  const { user } = useAuth();
  const { emitEvent } = useSocket();
  const [dashboard, setDashboard]       = useState(null);
  const [loading, setLoading]           = useState(true);
  const [currentLocation, setCurrentLoc] = useState([23.0225, 72.5714]);
  const [optimizing, setOptimizing]     = useState(false);
  const [completing, setCompleting]     = useState(null);
  const [activeTab, setActiveTab]       = useState('route'); // 'route' | 'map' | 'alerts'
  const watchRef = useRef(null);

  useEffect(() => {
    fetchDashboard();
    startGPS();
    return () => { if (watchRef.current) navigator.geolocation.clearWatch(watchRef.current); };
  }, []);

  const startGPS = () => {
    if (!('geolocation' in navigator)) return;
    watchRef.current = navigator.geolocation.watchPosition(
      ({ coords }) => {
        setCurrentLoc([coords.latitude, coords.longitude]);
        if (dashboard?.vehicle?._id) {
          emitEvent('driver:update_location', {
            vehicleId: dashboard.vehicle._id,
            lat: coords.latitude, lng: coords.longitude,
          });
          vehicleAPI.updateLocation(dashboard.vehicle._id, {
            lat: coords.latitude, lng: coords.longitude,
          }).catch(() => {});
        }
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
  };

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const { data } = await driverAPI.getDashboard();
      setDashboard(data);
    } catch {} finally { setLoading(false); }
  };

  const handleOptimize = async () => {
    const route = dashboard?.todayRoute;
    if (!route?.ward) { toast.error('No route assigned today'); return; }
    setOptimizing(true);
    try {
      const { data } = await driverAPI.optimizeRoute({
        vehicleId: dashboard.vehicle?._id,
        startLat: currentLocation[0],
        startLng: currentLocation[1],
        ward: route.ward,
      });
      toast.success(`✅ Route optimized — ${data.totalStops} stops via AI`);
      fetchDashboard();
    } catch {} finally { setOptimizing(false); }
  };

  const handleCompleteStop = async (stopId) => {
    const routeId = dashboard?.todayRoute?._id;
    if (!routeId) return;
    setCompleting(stopId);
    try {
      await driverAPI.updateStop(routeId, stopId, {
        status: 'completed',
        wasteCollected: 50,
        fillLevelAtCollection: 5,
      });
      toast.success('Stop marked as completed ✓');
      emitEvent('driver:stop_completed', { routeId, stopId });
      fetchDashboard();
    } catch {} finally { setCompleting(null); }
  };

  /* derived values */
  const vehicle    = dashboard?.vehicle;
  const todayRoute = dashboard?.todayRoute;
  const weekStats  = dashboard?.weeklyStats || {};
  const overflowBins = dashboard?.overflowBins || [];

  const stops          = todayRoute?.stops || [];
  const completedCount = stops.filter(s => s.status === 'completed').length;
  const nextStopIdx    = stops.findIndex(s => s.status !== 'completed' && s.status !== 'skipped');
  const progressPct    = stops.length > 0 ? Math.round((completedCount / stops.length) * 100) : 0;

  /* route polyline */
  const routePoints = [
    currentLocation,
    ...stops
      .filter(s => s.location?.coordinates && s.status !== 'completed')
      .map(s => [s.location.coordinates.lat, s.location.coordinates.lng]),
  ];

  return (
    <AppShell title="Driver Dashboard">
      <div className="space-y-4">

        {/* ── Vehicle Status Banner ───────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 text-white p-5"
        >
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center">
                <Truck size={28} />
              </div>
              <div>
                <p className="text-blue-200 text-xs font-semibold uppercase tracking-widest">Driver Panel</p>
                <h2 className="text-xl font-bold">
                  {vehicle?.vehicleNumber || 'No Vehicle Assigned'}
                </h2>
                <p className="text-blue-200 text-sm capitalize">
                  {vehicle?.vehicleType?.replace(/_/g, ' ') || 'N/A'} · {user?.ward || 'N/A'}
                </p>
              </div>
            </div>
            <div className="flex gap-6 text-center">
              <div>
                <div className="text-2xl font-bold">{vehicle?.fuelLevel ?? '—'}%</div>
                <div className="text-blue-200 text-xs">Fuel</div>
              </div>
              <div>
                <div className="text-2xl font-bold">{vehicle?.currentLoad ?? 0} kg</div>
                <div className="text-blue-200 text-xs">Load</div>
              </div>
              <div>
                <div className="text-2xl font-bold">{completedCount}/{stops.length}</div>
                <div className="text-blue-200 text-xs">Stops</div>
              </div>
            </div>
          </div>

          {/* Progress bar */}
          {stops.length > 0 && (
            <div className="mt-4">
              <div className="flex justify-between text-xs text-blue-200 mb-1.5">
                <span>Today&apos;s Progress</span>
                <span>{progressPct}% complete</span>
              </div>
              <div className="h-2.5 bg-white/20 rounded-full overflow-hidden">
                <div
                  className="h-full bg-white rounded-full transition-all duration-700"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}
        </motion.div>

        {/* ── Weekly Stats ────────────────────────────────────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Routes This Week', value: weekStats.totalRoutes ?? 0, icon: Route,         color: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20' },
            { label: 'Completed',         value: weekStats.completed ?? 0,   icon: CheckCircle2,  color: 'text-green-600 bg-green-50 dark:bg-green-900/20' },
            { label: 'Waste Collected',   value: `${weekStats.totalWaste ?? 0} kg`, icon: Package, color: 'text-amber-600 bg-amber-50 dark:bg-amber-900/20' },
            { label: 'Distance Covered',  value: `${weekStats.totalDistance ?? 0} km`, icon: Navigation, color: 'text-purple-600 bg-purple-50 dark:bg-purple-900/20' },
          ].map(({ label, value, icon: Icon, color }, idx) => (
            <motion.div key={label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }} className="stat-card">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${color}`}>
                <Icon size={18} />
              </div>
              <div>
                <div className="text-xl font-bold text-gray-900 dark:text-white">{loading ? '—' : value}</div>
                <div className="text-[11px] text-gray-500">{label}</div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* ── Tabs ─────────────────────────────────────────────── */}
        <div className="flex gap-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl">
          {[
            { key: 'route',  label: '📋 Route', count: stops.length },
            { key: 'map',    label: '🗺️ Live Map' },
            { key: 'alerts', label: `⚠️ Alerts${overflowBins.length ? ` (${overflowBins.length})` : ''}` },
          ].map(({ key, label }) => (
            <button key={key} onClick={() => setActiveTab(key)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === key ? 'bg-white dark:bg-gray-700 shadow text-primary-600' : 'text-gray-500'}`}>
              {label}
            </button>
          ))}
        </div>

        {/* ── Route Tab ────────────────────────────────────────── */}
        <AnimatePresence mode="wait">
          {activeTab === 'route' && (
            <motion.div key="route" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="card space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="section-header flex items-center gap-2">
                    <Navigation className="text-blue-600" size={18} />
                    Today&apos;s Collection Route
                  </h3>
                  {todayRoute && (
                    <p className="text-xs text-gray-500 mt-0.5">
                      Ward: <strong>{todayRoute.ward || 'All Wards'}</strong> ·
                      Status: <span className={`capitalize font-semibold ${
                        todayRoute.status === 'completed' ? 'text-green-600' :
                        todayRoute.status === 'in_progress' ? 'text-blue-600' : 'text-amber-600'
                      }`}>{todayRoute.status}</span>
                    </p>
                  )}
                </div>
                <div className="flex gap-2">
                  <button onClick={handleOptimize} disabled={optimizing || !todayRoute}
                    className="btn-primary text-xs py-2 px-3 flex items-center gap-1.5">
                    {optimizing ? <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Zap size={12} />}
                    {optimizing ? 'Optimizing...' : 'AI Optimize'}
                  </button>
                  <button onClick={fetchDashboard} className="btn-secondary text-xs py-2 px-3">
                    <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
                  </button>
                </div>
              </div>

              {/* Fuel gauge */}
              {vehicle && <FuelGauge level={vehicle.fuelLevel ?? 100} />}

              {/* Stops */}
              {loading ? (
                <div className="space-y-2">{[1,2,3,4].map(i => <div key={i} className="skeleton h-16 rounded-xl" />)}</div>
              ) : stops.length === 0 ? (
                <div className="text-center py-10 text-gray-400">
                  <Truck className="mx-auto mb-3 text-gray-300" size={40} />
                  <p className="font-medium">No route scheduled for today</p>
                  <p className="text-sm mt-1">Contact your admin to assign a route.</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {stops.map((stop, idx) => (
                    <StopCard
                      key={stop._id || idx}
                      stop={stop}
                      idx={idx}
                      isNext={idx === nextStopIdx}
                      onComplete={handleCompleteStop}
                      completing={completing}
                    />
                  ))}
                </div>
              )}

              {/* Summary row */}
              {stops.length > 0 && (
                <div className="grid grid-cols-3 gap-3 pt-2 border-t border-gray-100 dark:border-gray-700">
                  {[
                    { label: 'Done',      value: completedCount,            color: 'text-green-600' },
                    { label: 'Remaining', value: stops.length - completedCount, color: 'text-amber-600' },
                    { label: 'Progress',  value: `${progressPct}%`,        color: 'text-blue-600' },
                  ].map(({ label, value, color }) => (
                    <div key={label} className="text-center">
                      <div className={`text-lg font-bold ${color}`}>{value}</div>
                      <div className="text-[10px] text-gray-400">{label}</div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* ── Map Tab ─────────────────────────────────────────── */}
          {activeTab === 'map' && (
            <motion.div key="map" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="map-container h-[480px]">
                <MapContainer center={currentLocation} zoom={14} style={{ height: '100%', width: '100%' }}>
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  {/* Truck */}
                  <Marker position={currentLocation} icon={truckIcon}>
                    <Popup>
                      <strong>🚛 You are here</strong><br />
                      {user?.name}<br />
                      {vehicle?.vehicleNumber}
                    </Popup>
                  </Marker>

                  {/* Route line */}
                  {routePoints.length > 1 && (
                    <Polyline positions={routePoints} color="#3b82f6" weight={3} dashArray="6 4" opacity={0.7} />
                  )}

                  {/* Stops */}
                  {stops.map((stop, idx) => (
                    stop.location?.coordinates && (
                      <Marker
                        key={stop._id || idx}
                        position={[stop.location.coordinates.lat, stop.location.coordinates.lng]}
                        icon={makeBinIcon(stop.dustbin?.status || 'normal', idx === nextStopIdx)}
                      >
                        <Popup>
                          <div className="text-sm">
                            <strong>Stop {idx + 1}</strong>
                            {idx === nextStopIdx && <span className="ml-1 text-blue-600 font-bold">← NEXT</span>}<br />
                            {stop.location.address}<br />
                            Fill: {stop.dustbin?.currentFillLevel ?? '?'}%<br />
                            Status: <span className="capitalize">{stop.status}</span>
                          </div>
                        </Popup>
                      </Marker>
                    )
                  ))}
                </MapContainer>
              </div>
              <div className="card mt-3 flex flex-wrap gap-4 text-sm">
                {[
                  { color: '#22c55e', label: 'Normal Bin' },
                  { color: '#f59e0b', label: 'Near Full' },
                  { color: '#ef4444', label: 'Overflow' },
                  { color: '#3b82f6', label: 'Your Truck' },
                  { color: '#3b82f6', label: 'Route Path', dashed: true },
                ].map(({ color, label, dashed }) => (
                  <div key={label} className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                    <div className={`w-3 h-3 rounded-full border border-white shadow`} style={{ background: color }} />
                    {label}
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* ── Alerts Tab ──────────────────────────────────────── */}
          {activeTab === 'alerts' && (
            <motion.div key="alerts" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="card space-y-3">
              <h3 className="section-header flex items-center gap-2">
                <AlertTriangle className="text-red-500" size={18} />
                Overflow Bin Alerts
              </h3>
              {loading ? (
                <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="skeleton h-14 rounded-xl" />)}</div>
              ) : overflowBins.length === 0 ? (
                <div className="text-center py-10 text-gray-400">
                  <CheckCircle className="mx-auto mb-3 text-green-400" size={40} />
                  <p className="font-medium">All bins are normal 🎉</p>
                  <p className="text-sm">No overflow alerts at this time.</p>
                </div>
              ) : (
                overflowBins.map((bin) => (
                  <div key={bin._id} className="flex items-center gap-3 p-4 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-800">
                    <AlertTriangle className="text-red-500 shrink-0" size={18} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-red-800 dark:text-red-300 truncate">
                        {bin.location?.address || bin.binId}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-red-600 dark:text-red-400">{bin.location?.ward}</span>
                        <span className="text-xs text-gray-400">·</span>
                        <span className="text-xs font-mono">{bin.binId}</span>
                        <span className="text-xs text-gray-400">·</span>
                        <span className="text-xs text-red-600 font-semibold">{bin.currentFillLevel}% full</span>
                      </div>
                    </div>
                    {/* Fill level bar */}
                    <div className="w-20 shrink-0">
                      <div className="h-2 bg-red-200 rounded-full overflow-hidden">
                        <div className="h-full bg-red-500 rounded-full" style={{ width: `${bin.currentFillLevel}%` }} />
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold mt-1 block text-center ${
                        bin.status === 'overflow' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                      }`}>
                        {bin.status?.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </AppShell>
  );
}
