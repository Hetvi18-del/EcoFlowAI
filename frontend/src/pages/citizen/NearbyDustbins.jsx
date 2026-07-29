/**
 * Nearby Dustbins Map Page
 * OpenStreetMap with React Leaflet showing dustbin locations and live truck tracking
 */
import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { motion } from 'framer-motion';
import { MapPin, Filter, RefreshCw, AlertCircle, Truck } from 'lucide-react';
import AppShell from '../../components/common/AppShell';
import { dustbinAPI, vehicleAPI } from '../../services/api.service';
import { useSocket } from '../../context/SocketContext';

// Custom marker icons
const createIcon = (color, size = 24) => L.divIcon({
  html: `<div style="width:${size}px;height:${size}px;background:${color};border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3);"></div>`,
  iconSize: [size, size],
  iconAnchor: [size / 2, size / 2],
  className: '',
});

const BIN_COLORS = {
  normal: '#22c55e',
  near_full: '#f59e0b',
  overflow: '#ef4444',
  maintenance: '#6b7280',
  offline: '#9ca3af',
};

const FILTER_OPTIONS = [
  { label: 'All', value: '' },
  { label: 'Overflow', value: 'overflow' },
  { label: 'Near Full', value: 'near_full' },
  { label: 'Normal', value: 'normal' },
];

function MapUpdater({ center }) {
  const map = useMap();
  useEffect(() => { if (center) map.setView(center, 15); }, [center, map]);
  return null;
}

export default function NearbyDustbins() {
  const [dustbins, setDustbins] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [userLocation, setUserLocation] = useState([23.0225, 72.5714]); // Default: Ahmedabad
  const { vehicleLocations } = useSocket();

  useEffect(() => {
    // Get user location
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setUserLocation([pos.coords.latitude, pos.coords.longitude]),
        () => {}
      );
    }
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [binRes, vehicleRes] = await Promise.all([
        dustbinAPI.getAll({ status: filter || undefined }),
        vehicleAPI.getLiveLocations(),
      ]);
      setDustbins(binRes.data.dustbins || []);
      setVehicles(vehicleRes.data.vehicles || []);
    } catch {} finally { setLoading(false); }
  };

  const filtered = filter ? dustbins.filter((b) => b.status === filter) : dustbins;

  // Merge live vehicle locations from socket
  const liveVehicles = vehicles.map((v) => {
    const live = vehicleLocations[v._id];
    if (live) return { ...v, currentLocation: { ...v.currentLocation, coordinates: live.coordinates } };
    return v;
  });

  return (
    <AppShell title="Nearby Dustbins & Trucks">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="page-title">Live Waste Map</h2>
            <p className="text-gray-500 text-sm">Dustbin locations, fill levels, and live truck tracking</p>
          </div>
          <button onClick={fetchData} className="btn-secondary flex items-center gap-2 py-2 text-sm">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>

        {/* Stats Bar */}
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: 'Total Bins', value: dustbins.length, color: 'text-blue-600' },
            { label: 'Overflow', value: dustbins.filter((b) => b.status === 'overflow').length, color: 'text-red-600' },
            { label: 'Near Full', value: dustbins.filter((b) => b.status === 'near_full').length, color: 'text-amber-600' },
            { label: 'Live Trucks', value: liveVehicles.filter((v) => v.status === 'on_route').length, color: 'text-green-600' },
          ].map(({ label, value, color }) => (
            <div key={label} className="card py-3 text-center">
              <div className={`text-2xl font-bold ${color}`}>{value}</div>
              <div className="text-xs text-gray-500">{label}</div>
            </div>
          ))}
        </div>

        {/* Filter */}
        <div className="flex gap-2 flex-wrap">
          <Filter size={16} className="text-gray-400 self-center" />
          {FILTER_OPTIONS.map((opt) => (
            <button key={opt.value} onClick={() => { setFilter(opt.value); setTimeout(fetchData, 100); }}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all border ${filter === opt.value ? 'bg-primary-600 text-white border-primary-600' : 'border-gray-200 text-gray-600 dark:border-gray-600 dark:text-gray-400 hover:border-primary-400'}`}>
              {opt.label}
            </button>
          ))}
        </div>

        {/* Map */}
        <div className="map-container h-[480px]">
          <MapContainer center={userLocation} zoom={14} style={{ height: '100%', width: '100%' }} className="z-10">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapUpdater center={userLocation} />

            {/* User location */}
            <Circle center={userLocation} radius={200} color="#3b82f6" fillColor="#3b82f6" fillOpacity={0.15}>
              <Popup>📍 Your Location</Popup>
            </Circle>

            {/* Dustbins */}
            {filtered.map((bin) => (
              bin.location?.coordinates && (
                <Marker
                  key={bin._id}
                  position={[bin.location.coordinates.lat, bin.location.coordinates.lng]}
                  icon={createIcon(BIN_COLORS[bin.status] || '#22c55e')}
                >
                  <Popup>
                    <div className="min-w-[180px]">
                      <div className="font-bold text-sm mb-1">{bin.binId}</div>
                      <div className="text-xs text-gray-600">{bin.location.address}</div>
                      <div className="text-xs">{bin.location.ward}</div>
                      <div className="mt-2">
                        <div className="flex justify-between text-xs mb-1">
                          <span>Fill Level</span>
                          <span className="font-semibold">{bin.currentFillLevel}%</span>
                        </div>
                        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${bin.currentFillLevel}%`,
                              background: bin.currentFillLevel >= 90 ? '#ef4444' : bin.currentFillLevel >= 70 ? '#f59e0b' : '#22c55e',
                            }}
                          />
                        </div>
                      </div>
                      <div className="mt-1.5 flex gap-1">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${bin.status === 'overflow' ? 'bg-red-100 text-red-700' : bin.status === 'near_full' ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'}`}>
                          {bin.status?.replace(/_/g, ' ')}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-semibold capitalize">
                          {bin.type?.replace(/_/g, ' ')}
                        </span>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              )
            ))}

            {/* Live Trucks */}
            {liveVehicles.map((v) => (
              v.currentLocation?.coordinates && (
                <Marker
                  key={v._id}
                  position={[v.currentLocation.coordinates.lat, v.currentLocation.coordinates.lng]}
                  icon={createIcon('#1d4ed8', 28)}
                >
                  <Popup>
                    <div>
                      <p className="font-bold text-sm">🚛 {v.vehicleNumber}</p>
                      <p className="text-xs">Driver: {v.currentDriver?.name || 'N/A'}</p>
                      <p className="text-xs">Load: {v.currentLoad || 0} kg</p>
                      <p className="text-xs">Fuel: {v.fuelLevel}%</p>
                    </div>
                  </Popup>
                </Marker>
              )
            ))}
          </MapContainer>
        </div>

        {/* Legend */}
        <div className="card">
          <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Map Legend</h4>
          <div className="flex flex-wrap gap-4">
            {[
              { color: '#22c55e', label: 'Normal Bin' },
              { color: '#f59e0b', label: 'Near Full (>80%)' },
              { color: '#ef4444', label: 'Overflow (>95%)' },
              { color: '#6b7280', label: 'Maintenance' },
              { color: '#1d4ed8', label: 'Live Truck' },
              { color: '#3b82f6', label: 'Your Location' },
            ].map(({ color, label }) => (
              <div key={label} className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <div className="w-4 h-4 rounded-full border-2 border-white shadow-sm" style={{ background: color }} />
                {label}
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
