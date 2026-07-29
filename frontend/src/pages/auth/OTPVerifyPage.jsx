/**
 * OTP Verification Page
 */
import { useState, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Leaf, RefreshCw } from 'lucide-react';
import { authAPI } from '../../services/api.service';
import toast from 'react-hot-toast';

export default function OTPVerifyPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email || '';
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const inputRefs = useRef([]);

  const handleChange = (value, index) => {
    const newOtp = [...otp];
    newOtp[index] = value.replace(/\D/g, '').slice(-1);
    setOtp(newOtp);
    if (value && index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (e, index) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const otpCode = otp.join('');
    if (otpCode.length < 6) { toast.error('Enter complete 6-digit OTP'); return; }
    setLoading(true);
    try {
      await authAPI.verifyOTP({ email, otp: otpCode });
      toast.success('Email verified successfully! 🎉');
      navigate('/login');
    } catch {} finally { setLoading(false); }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      await authAPI.resendOTP({ email, purpose: 'email_verify' });
      toast.success('OTP resent to your email');
      setOtp(['', '', '', '', '', '']);
    } catch {} finally { setResending(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 via-white to-eco-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 p-4">
      <div className="w-full max-w-sm">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
          <div className="inline-flex w-16 h-16 bg-primary-600 rounded-2xl items-center justify-center mb-4 shadow-lg">
            <Leaf className="text-white" size={32} />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Verify Your Email</h1>
          <p className="text-gray-500 text-sm mt-2">We sent a 6-digit OTP to<br /><strong className="text-gray-700 dark:text-gray-300">{email}</strong></p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="card shadow-xl">
          {/* OTP Input */}
          <div className="flex gap-3 justify-center mb-6">
            {otp.map((digit, i) => (
              <input
                key={i}
                ref={(el) => (inputRefs.current[i] = el)}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(e.target.value, i)}
                onKeyDown={(e) => handleKeyDown(e, i)}
                className={`w-12 h-14 text-center text-2xl font-bold rounded-xl border-2 bg-white dark:bg-gray-800
                  text-gray-900 dark:text-white focus:outline-none transition-all
                  ${digit ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20' : 'border-gray-200 dark:border-gray-600'}`}
              />
            ))}
          </div>

          <button onClick={handleVerify} disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2 mb-4">
            {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : null}
            {loading ? 'Verifying...' : 'Verify OTP'}
          </button>

          <button onClick={handleResend} disabled={resending} className="btn-secondary w-full flex items-center justify-center gap-2">
            <RefreshCw size={16} className={resending ? 'animate-spin' : ''} />
            {resending ? 'Resending...' : 'Resend OTP'}
          </button>
        </motion.div>
      </div>
    </div>
  );
}
