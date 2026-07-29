/**
 * Profile Page - Shared for all roles
 */
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { User, Mail, Phone, MapPin, Save, Leaf, Shield, Award } from 'lucide-react';
import AppShell from '../../components/common/AppShell';
import { userAPI } from '../../services/api.service';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const GUJARAT_WARDS = [
  'Ward 1 - Maninagar', 'Ward 2 - Nikol', 'Ward 3 - Vastral', 'Ward 4 - Naroda',
  'Ward 5 - Chandkheda', 'Ward 6 - Ghatlodia', 'Ward 7 - Bopal', 'Ward 8 - Vejalpur',
  'Ward 9 - Paldi', 'Ward 10 - Shahpur', 'Ward 11 - Dariapur', 'Ward 12 - Kalupur',
];

const ROLE_INFO = {
  citizen: { icon: '👤', label: 'Citizen', color: 'bg-green-100 text-green-700' },
  worker: { icon: '🦺', label: 'Sanitation Worker', color: 'bg-blue-100 text-blue-700' },
  driver: { icon: '🚛', label: 'Collection Driver', color: 'bg-orange-100 text-orange-700' },
  admin: { icon: '🏛️', label: 'Municipal Admin', color: 'bg-purple-100 text-purple-700' },
};

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState('profile');

  const { register, handleSubmit, formState: { errors, isDirty } } = useForm({
    defaultValues: {
      name: user?.name || '',
      phone: user?.phone || '',
      ward: user?.ward || '',
      preferredLanguage: user?.preferredLanguage || 'en',
    },
  });

  const onSave = async (data) => {
    setSaving(true);
    try {
      const { data: res } = await userAPI.updateProfile(data);
      updateUser(res.user);
      toast.success('Profile updated!');
    } catch {} finally { setSaving(false); }
  };

  const roleInfo = ROLE_INFO[user?.role] || ROLE_INFO.citizen;

  return (
    <AppShell title="My Profile">
      <div className="max-w-2xl mx-auto space-y-5">
        {/* Profile Card */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="card text-center py-8">
          <div className="w-20 h-20 rounded-2xl bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center mx-auto text-4xl mb-4">
            {roleInfo.icon}
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{user?.name}</h2>
          <p className="text-gray-500 text-sm mt-1">{user?.email}</p>
          <div className="flex items-center justify-center gap-2 mt-3">
            <span className={`px-3 py-1 rounded-full text-sm font-semibold ${roleInfo.color}`}>{roleInfo.label}</span>
            {user?.isEmailVerified && (
              <span className="flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full">
                <Shield size={10} /> Verified
              </span>
            )}
          </div>
          {user?.role === 'citizen' && (
            <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-gray-100 dark:border-gray-700">
              {[
                { label: 'Green Points', value: user?.rewardPoints || 0, icon: '⭐' },
                { label: 'CO₂ Saved', value: `${user?.carbonSaved || 0} kg`, icon: '🌿' },
                { label: 'Recycled', value: `${user?.totalRecycled || 0} kg`, icon: '♻️' },
              ].map(({ label, value, icon }) => (
                <div key={label} className="text-center">
                  <div className="text-xl mb-0.5">{icon}</div>
                  <div className="font-bold text-gray-900 dark:text-white">{value}</div>
                  <div className="text-xs text-gray-500">{label}</div>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Tabs */}
        <div className="flex gap-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl">
          {['profile', 'notifications', 'language'].map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all capitalize ${tab === t ? 'bg-white dark:bg-gray-700 shadow text-primary-600' : 'text-gray-500'}`}>
              {t}
            </button>
          ))}
        </div>

        {/* Profile Edit */}
        {tab === 'profile' && (
          <form onSubmit={handleSubmit(onSave)} className="card space-y-4">
            <h3 className="font-semibold text-gray-900 dark:text-white">Edit Profile</h3>

            {/* Read-only email */}
            <div>
              <label className="label">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3.5 text-gray-400" size={14} />
                <input value={user?.email} disabled className="input pl-9 opacity-60 cursor-not-allowed" />
              </div>
            </div>

            <div>
              <label className="label">Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-3.5 text-gray-400" size={14} />
                <input {...register('name', { required: 'Name is required' })} className="input pl-9" />
              </div>
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
            </div>

            <div>
              <label className="label">Phone Number</label>
              <div className="relative">
                <Phone className="absolute left-3 top-3.5 text-gray-400" size={14} />
                <input {...register('phone', { pattern: { value: /^[6-9]\d{9}$/, message: 'Invalid phone' } })} className="input pl-9" />
              </div>
              {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone.message}</p>}
            </div>

            <div>
              <label className="label">Ward</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-3.5 text-gray-400" size={14} />
                <select {...register('ward')} className="input pl-9">
                  <option value="">Select ward</option>
                  {GUJARAT_WARDS.map((w) => <option key={w} value={w}>{w}</option>)}
                </select>
              </div>
            </div>

            <button type="submit" disabled={saving || !isDirty} className="btn-primary flex items-center gap-2">
              {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save size={16} />}
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        )}

        {/* Language */}
        {tab === 'language' && (
          <form onSubmit={handleSubmit(onSave)} className="card space-y-4">
            <h3 className="font-semibold">Language Settings</h3>
            <div>
              <label className="label">Preferred Language</label>
              <select {...register('preferredLanguage')} className="input">
                <option value="en">🇬🇧 English</option>
                <option value="gu">🇮🇳 Gujarati (ગુજરાતી)</option>
                <option value="hi">🇮🇳 Hindi (हिंदी)</option>
              </select>
              <p className="text-xs text-gray-500 mt-1">This affects the AI Chatbot language</p>
            </div>
            <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
              {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save size={16} />}
              Save Language
            </button>
          </form>
        )}
      </div>
    </AppShell>
  );
}
