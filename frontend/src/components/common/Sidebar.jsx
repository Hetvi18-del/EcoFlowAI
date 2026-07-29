/**
 * Sidebar Navigation Component
 * Role-aware navigation with smooth transitions
 */
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Leaf, LayoutDashboard, AlertCircle, MapPin, Recycle, Gift, User,
  MessageSquare, LogOut, ChevronLeft, ChevronRight, Truck, Settings,
  Users, BarChart3, Map, Car, FileText, CheckCircle2, Navigation,
  Bell, Shield
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useState } from 'react';

const NAV_ITEMS = {
  citizen: [
    { icon: LayoutDashboard, label: 'Dashboard', href: '/citizen' },
    { icon: AlertCircle, label: 'My Complaints', href: '/citizen/complaint/new', match: '/citizen/complaint' },
    { icon: MapPin, label: 'Nearby Dustbins', href: '/citizen/dustbins' },
    { icon: Recycle, label: 'Waste Checker', href: '/citizen/waste-checker' },
    { icon: Gift, label: 'Rewards', href: '/citizen/rewards' },
    { icon: MessageSquare, label: 'AI Assistant', href: '/ai-chat' },
  ],
  worker: [
    { icon: LayoutDashboard, label: 'Dashboard', href: '/worker' },
    { icon: CheckCircle2, label: 'My Tasks', href: '/worker/complaints' },
    { icon: MessageSquare, label: 'AI Assistant', href: '/ai-chat' },
  ],
  driver: [
    { icon: LayoutDashboard, label: 'Dashboard', href: '/driver' },
    { icon: Navigation, label: 'My Route', href: '/driver' },
    { icon: MessageSquare, label: 'AI Assistant', href: '/ai-chat' },
  ],
  admin: [
    { icon: LayoutDashboard, label: 'Dashboard', href: '/admin' },
    { icon: BarChart3, label: 'Analytics', href: '/admin/analytics' },
    { icon: Map, label: 'Live Map', href: '/admin/map' },
    { icon: AlertCircle, label: 'Complaints', href: '/admin/complaints' },
    { icon: Car, label: 'Vehicles', href: '/admin/vehicles' },
    { icon: Users, label: 'Users', href: '/admin/users' },
    { icon: MessageSquare, label: 'AI Assistant', href: '/ai-chat' },
  ],
};

const ROLE_COLORS = {
  citizen: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  worker: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  driver: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  admin: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
};

export default function Sidebar({ collapsed, setCollapsed }) {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const navItems = NAV_ITEMS[user?.role] || NAV_ITEMS.citizen;

  const isActive = (href, match) => {
    if (match) return location.pathname.startsWith(match);
    return location.pathname === href;
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 72 : 256 }}
      transition={{ duration: 0.25, ease: 'easeInOut' }}
      className="flex flex-col h-screen bg-white dark:bg-gray-900 border-r border-gray-100 dark:border-gray-800 overflow-hidden shrink-0"
    >
      {/* Logo */}
      <div className={`flex items-center gap-3 px-4 h-16 border-b border-gray-100 dark:border-gray-800 ${collapsed ? 'justify-center' : ''}`}>
        <div className="shrink-0 w-9 h-9 bg-primary-600 rounded-xl flex items-center justify-center">
          <Leaf className="text-white" size={20} />
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}>
              <div className="font-bold text-gray-900 dark:text-white text-sm leading-tight">EcoFlow AI</div>
              <div className="text-[10px] text-gray-400">Gujarat MSW System</div>
            </motion.div>
          )}
        </AnimatePresence>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={`ml-auto shrink-0 w-6 h-6 flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 ${collapsed ? 'hidden' : ''}`}
        >
          <ChevronLeft size={14} />
        </button>
      </div>

      {/* User Info */}
      {!collapsed && (
        <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-primary-700 dark:text-primary-400 font-bold text-sm shrink-0">
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{user?.name}</p>
              <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${ROLE_COLORS[user?.role]}`}>
                {user?.role?.toUpperCase()}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 px-2 py-3 overflow-y-auto space-y-0.5">
        {navItems.map(({ icon: Icon, label, href, match }) => (
          <Link
            key={href}
            to={href}
            title={collapsed ? label : undefined}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
              isActive(href, match)
                ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 border border-primary-100 dark:border-primary-800/30'
                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-200'
            } ${collapsed ? 'justify-center' : ''}`}
          >
            <Icon size={18} className="shrink-0" />
            <AnimatePresence>
              {!collapsed && (
                <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="truncate">
                  {label}
                </motion.span>
              )}
            </AnimatePresence>
          </Link>
        ))}
      </nav>

      {/* Bottom Actions */}
      <div className="px-2 pb-3 space-y-0.5 border-t border-gray-100 dark:border-gray-800 pt-2">
        {/* Profile */}
        <Link to="/profile" title={collapsed ? 'Profile' : undefined}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all ${collapsed ? 'justify-center' : ''}`}>
          <User size={18} className="shrink-0" />
          {!collapsed && <span>Profile</span>}
        </Link>

        {/* Theme Toggle */}
        <button onClick={toggleTheme} title={collapsed ? 'Toggle Theme' : undefined}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all w-full ${collapsed ? 'justify-center' : ''}`}>
          <span className="shrink-0 text-base">{isDark ? '☀️' : '🌙'}</span>
          {!collapsed && <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>}
        </button>

        {/* Logout */}
        <button onClick={handleLogout} title={collapsed ? 'Logout' : undefined}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all w-full ${collapsed ? 'justify-center' : ''}`}>
          <LogOut size={18} className="shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </motion.aside>
  );
}
