/**
 * Top Navbar
 */
import { Link } from 'react-router-dom';
import { Menu, MessageSquare } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

export default function Navbar({ title, onMenuToggle }) {
  const { user } = useAuth();
  const { isConnected } = useSocket();

  return (
    <header className="h-16 flex items-center justify-between px-4 lg:px-6 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 shrink-0">
      {/* Left */}
      <div className="flex items-center gap-3">
        <button onClick={onMenuToggle} className="lg:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500">
          <Menu size={20} />
        </button>
        <div>
          <h1 className="font-semibold text-gray-900 dark:text-white text-base">{title || 'EcoFlow AI'}</h1>
          <div className="flex items-center gap-1">
            <div className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`} />
            <span className="text-[10px] text-gray-400">{isConnected ? 'Live' : 'Offline'}</span>
          </div>
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-2">
        <Link to="/ai-chat" className="p-2 rounded-xl hover:bg-primary-50 dark:hover:bg-primary-900/20 text-gray-500 hover:text-primary-600 transition-colors">
          <MessageSquare size={20} />
        </Link>

        {/* Avatar */}
        <Link to="/profile" className="w-9 h-9 rounded-xl bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-primary-700 dark:text-primary-400 font-bold text-sm hover:ring-2 hover:ring-primary-500 transition-all">
          {user?.name?.[0]?.toUpperCase() || 'U'}
        </Link>
      </div>
    </header>
  );
}
