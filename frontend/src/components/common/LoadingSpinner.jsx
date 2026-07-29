/**
 * Loading Spinner Component
 */
import { Leaf } from 'lucide-react';

export default function LoadingSpinner({ fullPage = false, size = 'md', message = 'Loading...' }) {
  const sizes = {
    sm: 'w-5 h-5 border-2',
    md: 'w-8 h-8 border-2',
    lg: 'w-12 h-12 border-3',
  };

  const spinner = (
    <div className={`flex flex-col items-center gap-3`}>
      <div className={`${sizes[size]} border-primary-200 border-t-primary-600 rounded-full animate-spin`} />
      {message && <p className="text-sm text-gray-500 dark:text-gray-400">{message}</p>}
    </div>
  );

  if (fullPage) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white dark:bg-gray-950 gap-4">
        <div className="flex items-center justify-center w-16 h-16 bg-primary-600 rounded-2xl shadow-lg">
          <Leaf className="text-white" size={32} />
        </div>
        {spinner}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center p-8">
      {spinner}
    </div>
  );
}
