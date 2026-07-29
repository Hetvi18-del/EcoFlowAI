/**
 * TrackComplaint Page - Citizen complaint tracking
 */
import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, CheckCircle, Clock, AlertCircle, MapPin, Image as ImageIcon, Star } from 'lucide-react';
import AppShell from '../../components/common/AppShell';
import { complaintAPI } from '../../services/api.service';
import { formatDistanceToNow, format } from 'date-fns';
import toast from 'react-hot-toast';

const STEP_MAP = ['pending', 'assigned', 'in_progress', 'resolved'];

export function TrackComplaint() {
  const { id } = useParams();
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(0);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  useEffect(() => { fetchComplaint(); }, [id]);

  const fetchComplaint = async () => {
    try {
      const { data } = await complaintAPI.getById(id);
      setComplaint(data.complaint);
    } catch {} finally { setLoading(false); }
  };

  const submitFeedback = async () => {
    if (rating === 0) { toast.error('Please select a rating'); return; }
    setSubmittingFeedback(true);
    try {
      await complaintAPI.submitFeedback(id, { rating, comment: feedbackComment });
      toast.success('Feedback submitted! Thank you. 🌿');
      fetchComplaint();
    } catch {} finally { setSubmittingFeedback(false); }
  };

  const currentStep = STEP_MAP.indexOf(complaint?.status);

  if (loading) return <AppShell title="Track Complaint"><div className="space-y-3">{[1, 2, 3].map(i => <div key={i} className="skeleton h-32 rounded-2xl" />)}</div></AppShell>;

  if (!complaint) return (
    <AppShell title="Complaint Not Found">
      <div className="text-center py-20 text-gray-400">
        <AlertCircle className="mx-auto mb-4" size={48} />
        <p className="text-xl font-semibold">Complaint not found</p>
        <Link to="/citizen" className="btn-primary mt-6 inline-flex items-center gap-2"><ArrowLeft size={16} />Back to Dashboard</Link>
      </div>
    </AppShell>
  );

  return (
    <AppShell title={`Track: ${complaint.ticketId}`}>
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="flex items-center gap-3">
          <Link to="/citizen" className="text-gray-400 hover:text-gray-600"><ArrowLeft size={20} /></Link>
          <div>
            <h2 className="page-title">{complaint.title}</h2>
            <p className="text-xs text-gray-500 font-mono">{complaint.ticketId}</p>
          </div>
        </div>

        {/* Status Progress */}
        <div className="card">
          <h3 className="font-semibold mb-4">Status Progress</h3>
          <div className="flex items-center gap-0">
            {STEP_MAP.map((step, idx) => (
              <div key={step} className="flex items-center flex-1 last:flex-none">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${idx <= currentStep ? 'bg-primary-600 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-400'}`}>
                  {idx < currentStep ? <CheckCircle size={14} /> : idx + 1}
                </div>
                <div className="text-xs mt-1 text-center hidden sm:block absolute translate-y-8 -translate-x-4 whitespace-nowrap capitalize">{step.replace(/_/g, ' ')}</div>
                {idx < STEP_MAP.length - 1 && (
                  <div className={`flex-1 h-1 mx-1 rounded-full transition-all ${idx < currentStep ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'}`} />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-8 text-xs text-gray-400">
            {STEP_MAP.map((s) => <span key={s} className="capitalize">{s.replace(/_/g, ' ')}</span>)}
          </div>
        </div>

        {/* Details */}
        <div className="card space-y-3">
          <h3 className="font-semibold">Complaint Details</h3>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div><span className="text-gray-500 text-xs block">Category</span><span className="font-medium capitalize">{complaint.category?.replace(/_/g, ' ')}</span></div>
            <div><span className="text-gray-500 text-xs block">Urgency</span><span className={`font-medium capitalize ${complaint.urgency === 'critical' ? 'text-red-600' : complaint.urgency === 'high' ? 'text-orange-600' : 'text-gray-800 dark:text-gray-200'}`}>{complaint.urgency}</span></div>
            <div><span className="text-gray-500 text-xs block">Ward</span><span className="font-medium">{complaint.ward}</span></div>
            <div><span className="text-gray-500 text-xs block">Submitted</span><span className="font-medium">{format(new Date(complaint.createdAt), 'dd MMM yyyy')}</span></div>
            {complaint.assignedTo && <div><span className="text-gray-500 text-xs block">Assigned To</span><span className="font-medium">{complaint.assignedTo.name}</span></div>}
            {complaint.resolutionTime && <div><span className="text-gray-500 text-xs block">Resolution Time</span><span className="font-medium">{complaint.resolutionTime} min</span></div>}
          </div>
          <div><span className="text-gray-500 text-xs block">Description</span><p className="text-sm text-gray-700 dark:text-gray-300 mt-1">{complaint.description}</p></div>
        </div>

        {/* Status History */}
        <div className="card">
          <h3 className="font-semibold mb-3">Status History</h3>
          <div className="space-y-3">
            {(complaint.statusHistory || []).map((h, idx) => (
              <div key={idx} className="flex gap-3 text-sm">
                <div className="w-2 h-2 rounded-full bg-primary-600 mt-1.5 shrink-0" />
                <div>
                  <span className="font-medium capitalize">{h.status?.replace(/_/g, ' ')}</span>
                  {h.note && <p className="text-gray-500 text-xs mt-0.5">{h.note}</p>}
                  <p className="text-gray-400 text-xs">{h.timestamp ? formatDistanceToNow(new Date(h.timestamp), { addSuffix: true }) : ''}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Feedback */}
        {complaint.status === 'resolved' && !complaint.feedback?.rating && (
          <div className="card">
            <h3 className="font-semibold mb-3">Rate the Resolution</h3>
            <div className="flex gap-2 mb-3">
              {[1, 2, 3, 4, 5].map((s) => (
                <button key={s} onClick={() => setRating(s)}
                  className={`text-2xl transition-all ${s <= rating ? 'scale-110' : 'opacity-30'}`}>⭐</button>
              ))}
            </div>
            <textarea value={feedbackComment} onChange={(e) => setFeedbackComment(e.target.value)}
              placeholder="Leave a comment (optional)" rows={2} className="input resize-none mb-3" />
            <button onClick={submitFeedback} disabled={submittingFeedback} className="btn-primary flex items-center gap-2">
              {submittingFeedback ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Star size={16} />}
              Submit Feedback
            </button>
          </div>
        )}
      </div>
    </AppShell>
  );
}
