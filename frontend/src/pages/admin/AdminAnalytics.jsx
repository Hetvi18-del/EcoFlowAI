/**
 * Admin Analytics Page
 * Ward analytics, heatmaps, collection efficiency, AI predictions
 */
import { useState, useEffect } from 'react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, Title, Tooltip, Legend, ArcElement
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { motion } from 'framer-motion';
import { BarChart3, TrendingUp, Sparkles, RefreshCw, MapPin } from 'lucide-react';
import AppShell from '../../components/common/AppShell';
import { analyticsAPI, aiAPI } from '../../services/api.service';
import toast from 'react-hot-toast';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend, ArcElement);

const PERIOD_OPTIONS = [
  { label: '7 Days', value: '7' },
  { label: '30 Days', value: '30' },
  { label: '90 Days', value: '90' },
];

export default function AdminAnalytics() {
  const [wardStats, setWardStats] = useState([]);
  const [carbonData, setCarbonData] = useState(null);
  const [efficiency, setEfficiency] = useState([]);
  const [predictions, setPredictions] = useState(null);
  const [period, setPeriod] = useState('30');
  const [loading, setLoading] = useState(true);
  const [predLoading, setPredLoading] = useState(false);

  useEffect(() => {
    fetchAll();
  }, [period]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [wardRes, carbonRes, effRes] = await Promise.all([
        analyticsAPI.getWardAnalytics({ period }),
        analyticsAPI.getCarbon(),
        analyticsAPI.getCollectionEfficiency({ period }),
      ]);
      setWardStats(wardRes.data.wardStats || []);
      setCarbonData(carbonRes.data);
      setEfficiency(effRes.data.routeEfficiency || []);
    } catch {} finally { setLoading(false); }
  };

  const fetchPredictions = async () => {
    setPredLoading(true);
    try {
      const { data } = await aiAPI.wardPredictions({ wardData: wardStats });
      setPredictions(data.predictions);
      toast.success('AI predictions generated!');
    } catch {} finally { setPredLoading(false); }
  };

  const wardBarData = {
    labels: wardStats.slice(0, 10).map((w) => w._id || 'Unknown'),
    datasets: [
      { label: 'Total', data: wardStats.slice(0, 10).map((w) => w.totalComplaints), backgroundColor: '#3b82f6' },
      { label: 'Resolved', data: wardStats.slice(0, 10).map((w) => w.resolved), backgroundColor: '#22c55e' },
      { label: 'Pending', data: wardStats.slice(0, 10).map((w) => w.pending), backgroundColor: '#f59e0b' },
    ],
  };

  const carbonLineData = {
    labels: carbonData?.monthlyCarbon?.map((m) => m._id) || [],
    datasets: [{
      label: 'Waste Collected (kg)',
      data: carbonData?.monthlyCarbon?.map((m) => m.wasteSaved) || [],
      borderColor: '#22c55e',
      backgroundColor: '#22c55e20',
      fill: true,
      tension: 0.4,
    }],
  };

  const efficiencyData = {
    labels: efficiency.map((e) => e._id),
    datasets: [
      { label: 'Total Routes', data: efficiency.map((e) => e.totalRoutes), backgroundColor: '#93c5fd' },
      { label: 'Completed', data: efficiency.map((e) => e.completed), backgroundColor: '#22c55e' },
    ],
  };

  return (
    <AppShell title="Ward Analytics">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 className="page-title flex items-center gap-2">
              <BarChart3 className="text-primary-600" size={24} />
              Ward Analytics
            </h2>
            <p className="text-gray-500 text-sm">AI-powered heatmaps, collection efficiency, and predictions</p>
          </div>
          <div className="flex gap-2 items-center">
            <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl">
              {PERIOD_OPTIONS.map((opt) => (
                <button key={opt.value} onClick={() => setPeriod(opt.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${period === opt.value ? 'bg-white dark:bg-gray-700 shadow text-primary-600' : 'text-gray-500'}`}>
                  {opt.label}
                </button>
              ))}
            </div>
            <button onClick={fetchAll} className="btn-secondary py-2 text-sm flex items-center gap-1">
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>
        </div>

        {/* Carbon Highlights */}
        {carbonData && (
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Total Carbon Saved', value: `${carbonData.totalCarbonSaved || 0} kg CO₂`, icon: '🌿', color: 'bg-green-50' },
              { label: 'Total Recycled', value: `${carbonData.totalRecycled || 0} kg`, icon: '♻️', color: 'bg-blue-50' },
              { label: 'Trees Equivalent', value: `${Math.floor((carbonData.totalCarbonSaved || 0) / 21)} trees`, icon: '🌳', color: 'bg-emerald-50' },
            ].map(({ label, value, icon, color }) => (
              <div key={label} className={`card ${color} dark:bg-gray-800 text-center py-5`}>
                <div className="text-3xl mb-2">{icon}</div>
                <div className="text-xl font-bold text-gray-900 dark:text-white">{value}</div>
                <div className="text-xs text-gray-500 mt-1">{label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Ward Complaints Bar Chart */}
        <div className="card">
          <h3 className="section-header mb-4">Ward-wise Complaint Analysis (Top 10)</h3>
          <div className="h-72">
            {loading ? (
              <div className="skeleton h-full rounded-xl" />
            ) : wardStats.length > 0 ? (
              <Bar data={wardBarData} options={{
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom' } },
                scales: {
                  x: { grid: { display: false } },
                  y: { grid: { color: '#f3f4f6' }, beginAtZero: true },
                },
              }} />
            ) : (
              <div className="flex items-center justify-center h-full text-gray-400">No ward data available</div>
            )}
          </div>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Collection Efficiency */}
          <div className="card">
            <h3 className="section-header mb-4">Collection Route Efficiency</h3>
            <div className="h-56">
              {efficiency.length > 0 ? (
                <Bar data={efficiencyData} options={{ responsive: true, maintainAspectRatio: false, scales: { x: { grid: { display: false } }, y: { beginAtZero: true } } }} />
              ) : <div className="flex items-center justify-center h-full text-gray-400">No route data</div>}
            </div>
          </div>

          {/* Carbon Timeline */}
          <div className="card">
            <h3 className="section-header mb-4">Monthly Waste Collection</h3>
            <div className="h-56">
              {carbonData?.monthlyCarbon?.length > 0 ? (
                <Line data={carbonLineData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { display: false } }, y: { beginAtZero: true } } }} />
              ) : <div className="flex items-center justify-center h-full text-gray-400">No data</div>}
            </div>
          </div>
        </div>

        {/* Ward Table */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-header">Ward Performance Table</h3>
            <button onClick={fetchPredictions} disabled={predLoading}
              className="btn-primary text-sm py-1.5 px-3 flex items-center gap-1">
              {predLoading ? <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Sparkles size={14} />}
              AI Predictions
            </button>
          </div>

          {loading ? (
            <div className="space-y-2">{[1, 2, 3].map((i) => <div key={i} className="skeleton h-12 rounded-xl" />)}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-700">
                    {['Ward', 'Total', 'Resolved', 'Pending', 'Critical', 'Resolution %', 'Avg Resolution'].map((h) => (
                      <th key={h} className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-gray-700/50">
                  {wardStats.map((ward) => (
                    <tr key={ward._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                      <td className="py-3 px-4 font-medium text-gray-900 dark:text-white flex items-center gap-1">
                        <MapPin size={12} className="text-gray-400" />{ward._id || 'Unknown'}
                      </td>
                      <td className="py-3 px-4 text-blue-600 font-semibold">{ward.totalComplaints}</td>
                      <td className="py-3 px-4 text-green-600 font-semibold">{ward.resolved}</td>
                      <td className="py-3 px-4 text-amber-600 font-semibold">{ward.pending}</td>
                      <td className="py-3 px-4 text-red-600 font-semibold">{ward.critical}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div className="h-full bg-green-500 rounded-full" style={{ width: `${Math.min(ward.resolutionRate || 0, 100)}%` }} />
                          </div>
                          <span className="text-xs font-medium">{(ward.resolutionRate || 0).toFixed(0)}%</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                        {ward.avgResolutionTime ? `${Math.round(ward.avgResolutionTime)} min` : 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {wardStats.length === 0 && (
                <div className="text-center py-8 text-gray-400">No ward data available for the selected period</div>
              )}
            </div>
          )}
        </div>

        {/* AI Predictions */}
        {predictions && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="card bg-gradient-to-br from-primary-50 to-eco-50 dark:from-primary-900/20 dark:to-eco-900/20 border-primary-200 dark:border-primary-800">
            <h3 className="section-header flex items-center gap-2 mb-4">
              <Sparkles className="text-primary-600" size={18} /> AI Predictions (IBM Granite)
            </h3>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
              {[
                { label: 'Overflow Risk', value: predictions.overflowRisk, color: { low: 'text-green-600', medium: 'text-amber-600', high: 'text-orange-600', critical: 'text-red-600' }[predictions.overflowRisk] || 'text-gray-600' },
                { label: 'Predicted Overflow Bins', value: predictions.predictedOverflowBins ?? '—', color: 'text-red-600' },
                { label: 'Extra Vehicles Needed', value: predictions.recommendedExtraVehicles ?? '—', color: 'text-blue-600' },
                { label: 'Predicted Next-Week Complaints', value: predictions.predictedComplaintsNextWeek ?? '—', color: 'text-amber-600' },
              ].map(({ label, value, color }) => (
                <div key={label} className="bg-white dark:bg-gray-800 rounded-xl p-4">
                  <div className={`text-2xl font-bold ${color} capitalize`}>{value}</div>
                  <div className="text-xs text-gray-500 mt-1">{label}</div>
                </div>
              ))}
            </div>
            {predictions.recommendations?.length > 0 && (
              <div>
                <p className="font-semibold text-sm text-gray-700 dark:text-gray-300 mb-2">Recommendations:</p>
                <ul className="space-y-1">
                  {predictions.recommendations.map((rec, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-400">
                      <span className="mt-0.5 text-primary-600">→</span>{rec}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </motion.div>
        )}
      </div>
    </AppShell>
  );
}
