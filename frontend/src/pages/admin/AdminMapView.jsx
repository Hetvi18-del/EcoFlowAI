/**
 * Admin Live Map Page
 * Real-time vehicle tracking, complaint heatmap, dustbin locations, ward boundaries
 */
import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, CircleMarker, useMap } from 'react-leaflet';
import L from 'leaflet';
import { motion } from 'framer-motion';
import { RefreshCw, Filter } from 'lucide-react';
import AppShell from '../../components/common/AppShell';
import { analyticsAPI, vehicleAPI, dustbinAPI } from '../../services/api.service';
import { useSocket } from '../../context/SocketContext';

const createTruckIcon = () => L.divIcon({
  html: `<div style="font-size:24px;line-height:1;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.3))">🚛</div>`,
  iconSize: [28, 28], iconAnchor: [14, 14], className: '',
});

export default function AdminMapView() {
  const { vehicleLocations } = useSocket();
  const [liveData, setLiveData] = useState(null);
  const [dustbins, setDustbins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showBins, setShowBins] = useState(true);
  const [showComplaints, setShowComplaints] = useState(true);
  const [showTrucks, setShowTrucks] = useState(true);

  const CENTER = [23.0225, 72.5714]; // Ahmedabad

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [liveRes, binRes] = await Promise.all([
        analyticsAPI.getLiveData(),
        dustbinAPI.getAll(),
      ]);
      setLiveData(liveRes.data);
      setDustbins(binRes.data.dustbins || []);
    } catch {} finally { setLoading(false); }
  };

  const vehicles = (liveData?.activeVehicles || []).map((v) => {
    const live = vehicleLocations[v._id];
    return live ? { ...v, currentLocation: { ...v.currentLocation, coordinates: live.coordinates } } : v;
  });

  const complaints = liveData?.recentComplaints || [];

  return (
    <AppShell title="Live Map">
      <div className="space-y-4">
        {/* Controls */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 className="page-title">Live Operations Map</h2>
            <p className="text-gray-500 text-sm">Real-time vehicle tracking, complaint heatmap, bin monitoring</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            {[
              { key: 'showTrucks', label: '🚛 Trucks', value: showTrucks, setter: setShowTrucks },
              { key: 'showBins', label: '🗑️ Bins', value: showBins, setter: setShowBins },
              { key: 'showComplaints', label: '📍 Complaints', value: showComplaints, setter: setShowComplaints },
            ].map(({ key, label, value, setter }) => (
              <button key={key} onClick={() => setter(!value)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${value ? 'bg-primary-600 text-white border-primary-600' : 'border-gray-300 text-gray-500 dark:border-gray-600'}`}>
                {label} {value ? 'ON' : 'OFF'}
              </button>
            ))}
            <button onClick={fetchData} className="btn-secondary text-sm py-1.5 flex items-center gap-1">
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        {/* Map */}
        <div className="map-container h-[520px]">
          <MapContainer center={CENTER} zoom={13} style={{ height: '100%', width: '100%' }}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {/* Live Trucks */}
            {showTrucks && vehicles.map((v) => (
              v.currentLocation?.coordinates && (
                <Marker key={v._id} position={[v.currentLocation.coordinates.lat, v.currentLocation.coordinates.lng]} icon={createTruckIcon()}>
                  <Popup>
                    <div className="min-w-[160px]">
                      <p className="font-bold">🚛 {v.vehicleNumber}</p>
                      <p className="text-xs text-gray-600">Driver: {v.currentDriver?.name || 'N/A'}</p>
                      <p className="text-xs">Load: {v.currentLoad || 0} kg</p>
                      <p className="text-xs">Fuel: {v.fuelLevel || 0}%</p>
                    </div>
                  </Popup>
                </Marker>
              )
            ))}

            {/* Dustbins */}
            {showBins && dustbins.map((bin) => (
              bin.location?.coordinates && (
                <CircleMarker
                  key={bin._id}
                  center={[bin.location.coordinates.lat, bin.location.coordinates.lng]}
                  radius={bin.status === 'overflow' ? 10 : bin.status === 'near_full' ? 7 : 5}
                  color={bin.status === 'overflow' ? '#ef4444' : bin.status === 'near_full' ? '#f59e0b' : '#22c55e'}
                  fillColor={bin.status === 'overflow' ? '#ef4444' : bin.status === 'near_full' ? '#f59e0b' : '#22c55e'}
                  fillOpacity={0.8}
                >
                  <Popup>
                    <div>
                      <p className="font-bold text-sm">{bin.binId}</p>
                      <p className="text-xs">{bin.location.ward}</p>
                      <p className="text-xs">{bin.currentFillLevel}% full</p>
                      <p className="text-xs capitalize">{bin.status?.replace(/_/g, ' ')}</p>
                    </div>
                  </Popup>
                </CircleMarker>
              )
            ))}

            {/* Complaint Pins */}
            {showComplaints && complaints.map((c) => (
              c.location?.coordinates && (
                <CircleMarker
                  key={c._id}
                  center={[c.location.coordinates.lat, c.location.coordinates.lng]}
                  radius={c.urgency === 'critical' ? 10 : c.urgency === 'high' ? 8 : 6}
                  color={c.urgency === 'critical' ? '#7c3aed' : c.urgency === 'high' ? '#ea580c' : '#d97706'}
                  fillColor={c.urgency === 'critical' ? '#7c3aed' : c.urgency === 'high' ? '#ea580c' : '#d97706'}
                  fillOpacity={0.7}
                >
                  <Popup>
                    <div>
                      <p className="font-bold text-sm">{c.ticketId}</p>
                      <p className="text-xs">{c.title}</p>
                      <p className="text-xs capitalize text-red-600">⚠ {c.urgency}</p>
                      <p className="text-xs">{c.ward}</p>
                    </div>
                  </Popup>
                </CircleMarker>
              )
            ))}
          </MapContainer>
        </div>

        {/* Legend */}
        <div className="card grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { items: [{ color: '#22c55e', label: 'Normal Bin' }, { color: '#f59e0b', label: 'Near Full Bin' }, { color: '#ef4444', label: 'Overflow Bin' }], title: '🗑️ Dustbins' },
            { items: [{ color: '#d97706', label: 'Low/Medium Complaint' }, { color: '#ea580c', label: 'High Urgency' }, { color: '#7c3aed', label: 'Critical' }], title: '📍 Complaints' },
            { items: [{ color: '#1d4ed8', label: 'Live Truck' }], title: '🚛 Vehicles' },
            { items: [], title: '', description: `Live Trucks: ${vehicles.length} | Pending Complaints: ${complaints.length} | Overflow Bins: ${dustbins.filter(b => b.status === 'overflow').length}` },
          ].map(({ items, title, description }, i) => (
            <div key={i}>
              <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">{title}</p>
              {description ? (
                <p className="text-xs text-gray-500">{description}</p>
              ) : (
                <div className="space-y-1.5">
                  {items.map(({ color, label }) => (
                    <div key={label} className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
                      <div className="w-3 h-3 rounded-full" style={{ background: color }} />
                      {label}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
