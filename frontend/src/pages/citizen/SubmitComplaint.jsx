/**
 * Submit Complaint Page
 * Multi-step form with image upload, voice, AI analysis
 */
import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import {
  Upload, Mic, MicOff, MapPin, Camera, X, Send, Sparkles, AlertTriangle
} from 'lucide-react';
import AppShell from '../../components/common/AppShell';
import { complaintAPI, aiAPI } from '../../services/api.service';
import toast from 'react-hot-toast';

const CATEGORIES = [
  { value: 'waste_collection', label: 'Waste Collection' },
  { value: 'overflow_bin', label: 'Overflow Bin' },
  { value: 'illegal_dumping', label: 'Illegal Dumping' },
  { value: 'road_cleaning', label: 'Road Cleaning' },
  { value: 'special_collection', label: 'Special Collection' },
  { value: 'sanitation', label: 'Sanitation' },
  { value: 'other', label: 'Other' },
];

const GUJARAT_WARDS = [
  'Ward 1 - Maninagar', 'Ward 2 - Nikol', 'Ward 3 - Vastral', 'Ward 4 - Naroda',
  'Ward 5 - Chandkheda', 'Ward 6 - Ghatlodia', 'Ward 7 - Bopal', 'Ward 8 - Vejalpur',
  'Ward 9 - Paldi', 'Ward 10 - Shahpur', 'Ward 11 - Dariapur', 'Ward 12 - Kalupur',
];

export default function SubmitComplaint() {
  const navigate = useNavigate();
  const [images, setImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [isRecording, setIsRecording] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [coords, setCoords] = useState(null);
  const fileInputRef = useRef(null);

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm({
    defaultValues: { language: 'en', category: 'waste_collection' },
  });

  const watchTitle = watch('title');
  const watchDesc = watch('description');

  // Get user location
  const getLocation = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          toast.success('Location captured!');
        },
        () => toast.error('Location access denied')
      );
    }
  };

  // Handle image uploads
  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (images.length + files.length > 5) { toast.error('Max 5 images allowed'); return; }
    setImages((prev) => [...prev, ...files]);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (e) => setImagePreviews((prev) => [...prev, e.target.result]);
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (idx) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
    setImagePreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  // AI Analysis
  const analyzeWithAI = async () => {
    if (!watchTitle && !watchDesc) { toast.error('Enter title or description first'); return; }
    setAiLoading(true);
    try {
      const { data } = await aiAPI.analyzeComplaint({
        title: watchTitle,
        description: watchDesc,
        language: watch('language'),
      });
      setAiSuggestion(data.analysis);
      if (data.analysis?.category) setValue('category', data.analysis.category);
      toast.success('AI analysis complete!');
    } catch {} finally { setAiLoading(false); }
  };

  const onSubmit = async (formData) => {
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('title', formData.title);
      fd.append('description', formData.description);
      fd.append('category', formData.category);
      fd.append('ward', formData.ward);
      fd.append('language', formData.language);
      fd.append('source', 'app');
      if (coords) {
        fd.append('location', JSON.stringify({ address: formData.address || '', coordinates: coords }));
      } else {
        fd.append('location', JSON.stringify({ address: formData.address || '', coordinates: { lat: 23.0225, lng: 72.5714 } }));
      }
      images.forEach((img) => fd.append('images', img));

      const { data } = await complaintAPI.create(fd);
      toast.success(`Complaint submitted! Ticket: ${data.complaint.ticketId}`);
      navigate('/citizen');
    } catch {} finally { setSubmitting(false); }
  };

  return (
    <AppShell title="Submit Complaint">
      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
          <h2 className="page-title">Submit Complaint</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Report waste management issues in your area. IBM Granite AI will auto-categorize your complaint.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* AI Suggestion Banner */}
          {aiSuggestion && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
              className="p-4 bg-primary-50 dark:bg-primary-900/20 rounded-2xl border border-primary-200 dark:border-primary-800">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles size={16} className="text-primary-600" />
                <span className="text-sm font-semibold text-primary-700 dark:text-primary-400">AI Analysis</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-gray-500">Category:</span> <strong className="text-gray-800 dark:text-gray-200 capitalize">{aiSuggestion.category?.replace(/_/g, ' ')}</strong></div>
                <div><span className="text-gray-500">Urgency:</span> <strong className="text-gray-800 dark:text-gray-200 capitalize">{aiSuggestion.urgency}</strong></div>
                <div><span className="text-gray-500">Department:</span> <strong className="text-gray-800 dark:text-gray-200 capitalize">{aiSuggestion.department?.replace(/_/g, ' ')}</strong></div>
                <div><span className="text-gray-500">Emergency:</span> <strong>{aiSuggestion.isEmergency ? '🚨 Yes' : '✅ No'}</strong></div>
              </div>
              {aiSuggestion.summary && <p className="text-xs text-gray-600 dark:text-gray-400 mt-2 italic">"{aiSuggestion.summary}"</p>}
            </motion.div>
          )}

          {/* Basic Info */}
          <div className="card space-y-4">
            <h3 className="font-semibold text-gray-900 dark:text-white">Complaint Details</h3>

            <div>
              <label className="label">Complaint Title *</label>
              <input {...register('title', { required: 'Title is required', minLength: { value: 5, message: 'Min 5 characters' } })}
                placeholder="e.g., Garbage not collected since 3 days"
                className={`input ${errors.title ? 'border-red-400' : ''}`} />
              {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title.message}</p>}
            </div>

            <div>
              <label className="label">Description *</label>
              <textarea {...register('description', { required: 'Description is required', minLength: { value: 10, message: 'Min 10 characters' } })}
                placeholder="Describe the issue in detail..."
                rows={4}
                className={`input resize-none ${errors.description ? 'border-red-400' : ''}`} />
              {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description.message}</p>}
            </div>

            {/* AI Analyze Button */}
            <button type="button" onClick={analyzeWithAI} disabled={aiLoading}
              className="flex items-center gap-2 text-sm text-primary-600 font-medium hover:text-primary-700 disabled:opacity-50">
              <Sparkles size={16} className={aiLoading ? 'animate-spin' : ''} />
              {aiLoading ? 'Analyzing with IBM Granite...' : 'Analyze with AI'}
            </button>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Category *</label>
                <select {...register('category', { required: true })} className="input">
                  {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Language</label>
                <select {...register('language')} className="input">
                  <option value="en">English</option>
                  <option value="gu">Gujarati</option>
                  <option value="hi">Hindi</option>
                </select>
              </div>
            </div>

            <div>
              <label className="label">Ward *</label>
              <select {...register('ward', { required: 'Ward is required' })} className={`input ${errors.ward ? 'border-red-400' : ''}`}>
                <option value="">Select ward</option>
                {GUJARAT_WARDS.map((w) => <option key={w} value={w}>{w}</option>)}
              </select>
              {errors.ward && <p className="text-red-500 text-xs mt-1">{errors.ward.message}</p>}
            </div>
          </div>

          {/* Location */}
          <div className="card space-y-3">
            <h3 className="font-semibold text-gray-900 dark:text-white">Location</h3>
            <div>
              <label className="label">Address (Optional)</label>
              <input {...register('address')} placeholder="Nearest landmark or address" className="input" />
            </div>
            <button type="button" onClick={getLocation}
              className={`flex items-center gap-2 text-sm font-medium px-4 py-2.5 rounded-xl transition-all ${coords ? 'bg-green-100 text-green-700 dark:bg-green-900/20' : 'btn-secondary'}`}>
              <MapPin size={16} />
              {coords ? `📍 Location Captured (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})` : 'Capture My Location'}
            </button>
          </div>

          {/* Image Upload */}
          <div className="card space-y-3">
            <h3 className="font-semibold text-gray-900 dark:text-white">Attach Photos</h3>
            <p className="text-xs text-gray-500">Upload up to 5 images. AI will automatically classify waste type.</p>

            <div className="flex flex-wrap gap-3">
              {imagePreviews.map((src, idx) => (
                <div key={idx} className="relative w-20 h-20">
                  <img src={src} alt={`preview-${idx}`} className="w-full h-full object-cover rounded-xl border-2 border-gray-200" />
                  <button type="button" onClick={() => removeImage(idx)}
                    className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs hover:bg-red-600">
                    <X size={10} />
                  </button>
                </div>
              ))}
              {imagePreviews.length < 5 && (
                <button type="button" onClick={() => fileInputRef.current?.click()}
                  className="w-20 h-20 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl flex flex-col items-center justify-center text-gray-400 hover:border-primary-400 hover:text-primary-500 transition-colors">
                  <Camera size={20} />
                  <span className="text-xs mt-1">Add</span>
                </button>
              )}
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handleImageChange} className="hidden" />
          </div>

          {/* Submit */}
          <button type="submit" disabled={submitting} className="btn-primary w-full flex items-center justify-center gap-2 py-3">
            {submitting ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Send size={18} />}
            {submitting ? 'Submitting...' : 'Submit Complaint'}
          </button>
        </form>
      </div>
    </AppShell>
  );
}
