/**
 * Signup Page — All 4 roles: citizen, worker, driver, admin
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { Leaf, Eye, EyeOff, User, Mail, Lock, Phone, MapPin, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const GUJARAT_WARDS = [
  'Ward 1 - Maninagar', 'Ward 2 - Nikol', 'Ward 3 - Vastral', 'Ward 4 - Naroda',
  'Ward 5 - Chandkheda', 'Ward 6 - Ghatlodia', 'Ward 7 - Bopal', 'Ward 8 - Vejalpur',
  'Ward 9 - Paldi', 'Ward 10 - Shahpur', 'Ward 11 - Dariapur', 'Ward 12 - Kalupur',
];

const ROLES = [
  { value: 'citizen',  label: 'Citizen',  icon: '👤', desc: 'Report waste issues' },
  { value: 'worker',   label: 'Worker',   icon: '🦺', desc: 'Resolve complaints' },
  { value: 'driver',   label: 'Driver',   icon: '🚛', desc: 'Collect garbage' },
  { value: 'admin',    label: 'Admin',    icon: '🏛️', desc: 'Manage the system' },
];

export default function SignupPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: { role: 'citizen' },
  });

  const role = watch('role');

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const user = await registerUser(data);
      const dashMap = { citizen: '/citizen', worker: '/worker', driver: '/driver', admin: '/admin' };
      navigate(dashMap[user.role] || '/citizen', { replace: true });
    } catch {
      // handled by api interceptor
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 via-white to-eco-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 p-4">
      <div className="w-full max-w-lg">

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-primary-600 rounded-2xl mb-3 shadow-lg">
            <Leaf className="text-white" size={28} />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Join EcoFlow AI</h1>
          <p className="text-gray-500 text-sm mt-1">Create your account — choose your role below</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="card shadow-xl">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">

            {/* Role Selection — all 4 roles */}
            <div>
              <label className="label">Select Your Role</label>
              <div className="grid grid-cols-2 gap-2">
                {ROLES.map((r) => (
                  <label
                    key={r.value}
                    className={`relative flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all select-none ${
                      role === r.value
                        ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/20'
                        : 'border-gray-200 dark:border-gray-600 hover:border-gray-300'
                    }`}
                  >
                    <input {...register('role')} type="radio" value={r.value} className="sr-only" />
                    <span className="text-2xl">{r.icon}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">{r.label}</p>
                      <p className="text-[10px] text-gray-400 truncate">{r.desc}</p>
                    </div>
                    {role === r.value && (
                      <div className="ml-auto w-4 h-4 rounded-full bg-primary-600 flex items-center justify-center shrink-0">
                        <div className="w-2 h-2 rounded-full bg-white" />
                      </div>
                    )}
                  </label>
                ))}
              </div>
            </div>

            {/* Name */}
            <div>
              <label className="label">Full Name *</label>
              <div className="relative">
                <User className="absolute left-3 top-3.5 text-gray-400" size={16} />
                <input
                  {...register('name', { required: 'Name is required', minLength: { value: 2, message: 'Min 2 characters' } })}
                  placeholder="Enter your full name"
                  className={`input pl-10 ${errors.name ? 'border-red-400' : ''}`}
                />
              </div>
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
            </div>

            {/* Email */}
            <div>
              <label className="label">Email Address *</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3.5 text-gray-400" size={16} />
                <input
                  {...register('email', {
                    required: 'Email is required',
                    pattern: { value: /^\S+@\S+\.\S+$/, message: 'Invalid email address' },
                  })}
                  type="email"
                  placeholder="you@example.com"
                  className={`input pl-10 ${errors.email ? 'border-red-400' : ''}`}
                />
              </div>
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
            </div>

            {/* Phone */}
            <div>
              <label className="label">Phone Number *</label>
              <div className="relative">
                <Phone className="absolute left-3 top-3.5 text-gray-400" size={16} />
                <input
                  {...register('phone', {
                    required: 'Phone is required',
                    pattern: { value: /^[6-9]\d{9}$/, message: 'Invalid Indian phone number' },
                  })}
                  placeholder="9876543210"
                  className={`input pl-10 ${errors.phone ? 'border-red-400' : ''}`}
                />
              </div>
              {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone.message}</p>}
            </div>

            {/* Ward */}
            <div>
              <label className="label">Ward *</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-3.5 text-gray-400" size={16} />
                <select
                  {...register('ward', { required: 'Ward is required' })}
                  className={`input pl-10 ${errors.ward ? 'border-red-400' : ''}`}
                >
                  <option value="">Select your ward</option>
                  {GUJARAT_WARDS.map((w) => <option key={w} value={w}>{w}</option>)}
                </select>
              </div>
              {errors.ward && <p className="text-red-500 text-xs mt-1">{errors.ward.message}</p>}
            </div>

            {/* Password */}
            <div>
              <label className="label">Password *</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3.5 text-gray-400" size={16} />
                <input
                  {...register('password', {
                    required: 'Password is required',
                    minLength: { value: 6, message: 'Minimum 6 characters' },
                  })}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Minimum 6 characters"
                  className={`input pl-10 pr-10 ${errors.password ? 'border-red-400' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3.5 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3"
            >
              {loading
                ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : null}
              {loading ? 'Creating Account...' : 'Create Account'}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>

          <p className="text-center text-sm text-gray-600 dark:text-gray-400 mt-5">
            Already have an account?{' '}
            <Link to="/login" className="text-primary-600 font-semibold hover:text-primary-700">
              Sign In
            </Link>
          </p>
        </motion.div>

        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
          className="text-center text-xs text-gray-400 mt-4">
          Powered by <span className="text-primary-600 font-semibold">IBM Granite AI</span> &amp; IBM watsonx.ai
        </motion.p>
      </div>
    </div>
  );
}
