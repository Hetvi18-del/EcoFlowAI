/**
 * 404 Not Found Page
 */
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Leaf, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function NotFoundPage() {
  const { isAuthenticated, user } = useAuth();

  const homeUrl = isAuthenticated
    ? `/${user?.role || 'citizen'}`
    : '/';

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-950 p-6 text-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md"
      >
        <div className="w-20 h-20 bg-primary-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
          <Leaf className="text-white" size={36} />
        </div>
        <div className="text-8xl font-black text-gray-200 dark:text-gray-800 mb-4">404</div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Page Not Found</h1>
        <p className="text-gray-500 dark:text-gray-400 mb-8">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <Link to={homeUrl} className="btn-primary inline-flex items-center gap-2">
          <ArrowLeft size={16} />
          {isAuthenticated ? 'Back to Dashboard' : 'Back to Home'}
        </Link>
      </motion.div>
    </div>
  );
}
