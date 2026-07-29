/**
 * Forgot Password Page
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { Leaf, Mail, ArrowLeft, ArrowRight } from 'lucide-react';
import { authAPI } from '../../services/api.service';
import toast from 'react-hot-toast';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState('email'); // 'email' | 'otp' | 'reset'
  const [email, setEmailState] = useState('');
  const { register, handleSubmit, formState: { errors } } = useForm();
  const { register: r2, handleSubmit: h2, formState: { errors: e2 } } = useForm();

  const sendOTP = async (data) => {
    setLoading(true);
    try {
      await authAPI.forgotPassword({ email: data.email });
      setEmailState(data.email);
      setStep('otp');
      toast.success('OTP sent to your email');
    } catch {} finally { setLoading(false); }
  };

  const resetPass = async (data) => {
    setLoading(true);
    try {
      await authAPI.resetPassword({ email, otp: data.otp, newPassword: data.newPassword });
      toast.success('Password reset successfully!');
      navigate('/login');
    } catch {} finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 via-white to-eco-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 p-4">
      <div className="w-full max-w-md">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
          <div className="inline-flex w-14 h-14 bg-primary-600 rounded-2xl items-center justify-center mb-3">
            <Leaf className="text-white" size={28} />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            {step === 'email' ? 'Forgot Password?' : 'Reset Password'}
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            {step === 'email' ? 'Enter your email to receive an OTP' : `Enter the OTP sent to ${email}`}
          </p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="card shadow-xl">
          {step === 'email' ? (
            <form onSubmit={handleSubmit(sendOTP)} className="space-y-5">
              <div>
                <label className="label">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3.5 text-gray-400" size={16} />
                  <input {...register('email', { required: 'Email is required', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Invalid email' } })}
                    type="email" placeholder="your@email.com" className={`input pl-10 ${errors.email ? 'border-red-400' : ''}`} />
                </div>
                {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
                {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <ArrowRight size={16} />}
                {loading ? 'Sending OTP...' : 'Send OTP'}
              </button>
            </form>
          ) : (
            <form onSubmit={h2(resetPass)} className="space-y-5">
              <div>
                <label className="label">Enter OTP</label>
                <input {...r2('otp', { required: 'OTP is required', minLength: { value: 6, message: '6-digit OTP' } })}
                  placeholder="6-digit OTP" className={`input text-center text-2xl tracking-widest ${e2.otp ? 'border-red-400' : ''}`} maxLength={6} />
                {e2.otp && <p className="text-red-500 text-xs mt-1">{e2.otp.message}</p>}
              </div>
              <div>
                <label className="label">New Password</label>
                <input {...r2('newPassword', { required: 'Password is required', minLength: { value: 6, message: 'Min 6 chars' } })}
                  type="password" placeholder="New password" className={`input ${e2.newPassword ? 'border-red-400' : ''}`} />
                {e2.newPassword && <p className="text-red-500 text-xs mt-1">{e2.newPassword.message}</p>}
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
                {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : null}
                {loading ? 'Resetting...' : 'Reset Password'}
              </button>
            </form>
          )}
          <Link to="/login" className="flex items-center justify-center gap-1 text-sm text-gray-500 hover:text-gray-700 mt-5">
            <ArrowLeft size={14} /> Back to Login
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
