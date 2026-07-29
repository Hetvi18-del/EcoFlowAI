/**
 * Main App with all Providers and Routing
 */
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { SocketProvider } from './context/SocketContext';

// Pages - Auth
import LandingPage from './pages/shared/LandingPage';
import LoginPage from './pages/auth/LoginPage';
import SignupPage from './pages/auth/SignupPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';

// Pages - Citizen
import CitizenDashboard from './pages/citizen/CitizenDashboard';
import SubmitComplaint from './pages/citizen/SubmitComplaint';
import TrackComplaint from './pages/citizen/TrackComplaintPage';
import NearbyDustbins from './pages/citizen/NearbyDustbins';
import WasteChecker from './pages/citizen/WasteChecker';
import CitizenRewards from './pages/citizen/CitizenRewards';

// Pages - Worker
import WorkerDashboard from './pages/worker/WorkerDashboard';
import WorkerComplaints from './pages/worker/WorkerComplaints';

// Pages - Driver
import DriverDashboard from './pages/driver/DriverDashboard';

// Pages - Admin
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminAnalytics from './pages/admin/AdminAnalytics';
import AdminMapView from './pages/admin/AdminMapView';
import AdminUsers from './pages/admin/AdminUsers';
import AdminVehicles from './pages/admin/AdminVehicles';
import AdminComplaints from './pages/admin/AdminComplaints';

// Pages - Shared
import AIChat from './pages/shared/AIChat';
import ProfilePage from './pages/shared/ProfilePage';
import NotFoundPage from './pages/shared/NotFoundPage';

// Components
import LoadingSpinner from './components/common/LoadingSpinner';

// ─── Protected Route ──────────────────────────────────────────────────────────
const ProtectedRoute = ({ children, roles }) => {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) return <LoadingSpinner fullPage />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user?.role)) {
    return <Navigate to={`/${user?.role}`} replace />;
  }
  return children;
};

// ─── Public-Only Route ─────────────────────────────────────────────────────────
const PublicRoute = ({ children }) => {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) return <LoadingSpinner fullPage />;
  if (isAuthenticated) {
    const dashboardMap = {
      citizen: '/citizen',
      worker: '/worker',
      driver: '/driver',
      admin: '/admin',
    };
    return <Navigate to={dashboardMap[user?.role] || '/citizen'} replace />;
  }
  return children;
};

// ─── App Routes ───────────────────────────────────────────────────────────────
const AppRoutes = () => {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
      <Route path="/signup" element={<PublicRoute><SignupPage /></PublicRoute>} />
      <Route path="/forgot-password" element={<PublicRoute><ForgotPasswordPage /></PublicRoute>} />

      {/* Citizen */}
      <Route path="/citizen" element={<ProtectedRoute roles={['citizen']}><CitizenDashboard /></ProtectedRoute>} />
      <Route path="/citizen/complaint/new" element={<ProtectedRoute roles={['citizen']}><SubmitComplaint /></ProtectedRoute>} />
      <Route path="/citizen/complaint/:id" element={<ProtectedRoute roles={['citizen']}><TrackComplaint /></ProtectedRoute>} />
      <Route path="/citizen/dustbins" element={<ProtectedRoute roles={['citizen']}><NearbyDustbins /></ProtectedRoute>} />
      <Route path="/citizen/waste-checker" element={<ProtectedRoute roles={['citizen']}><WasteChecker /></ProtectedRoute>} />
      <Route path="/citizen/rewards" element={<ProtectedRoute roles={['citizen']}><CitizenRewards /></ProtectedRoute>} />

      {/* Worker */}
      <Route path="/worker" element={<ProtectedRoute roles={['worker']}><WorkerDashboard /></ProtectedRoute>} />
      <Route path="/worker/complaints" element={<ProtectedRoute roles={['worker']}><WorkerComplaints /></ProtectedRoute>} />

      {/* Driver */}
      <Route path="/driver" element={<ProtectedRoute roles={['driver']}><DriverDashboard /></ProtectedRoute>} />

      {/* Admin */}
      <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
      <Route path="/admin/analytics" element={<ProtectedRoute roles={['admin']}><AdminAnalytics /></ProtectedRoute>} />
      <Route path="/admin/map" element={<ProtectedRoute roles={['admin']}><AdminMapView /></ProtectedRoute>} />
      <Route path="/admin/users" element={<ProtectedRoute roles={['admin']}><AdminUsers /></ProtectedRoute>} />
      <Route path="/admin/vehicles" element={<ProtectedRoute roles={['admin']}><AdminVehicles /></ProtectedRoute>} />
      <Route path="/admin/complaints" element={<ProtectedRoute roles={['admin']}><AdminComplaints /></ProtectedRoute>} />

      {/* Shared */}
      <Route path="/ai-chat" element={<ProtectedRoute><AIChat /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};

// ─── Root App ─────────────────────────────────────────────────────────────────
const App = () => {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <SocketProvider>
            <AppRoutes />
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 4000,
                style: {
                  borderRadius: '12px',
                  background: '#1f2937',
                  color: '#f9fafb',
                  fontSize: '14px',
                },
                success: { iconTheme: { primary: '#22c55e', secondary: '#fff' } },
                error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
              }}
            />
          </SocketProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
};

export default App;
