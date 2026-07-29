/**
 * Citizen Rewards Page
 */
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Gift, Trophy, Leaf, TrendingUp, Star } from 'lucide-react';
import AppShell from '../../components/common/AppShell';
import { rewardAPI } from '../../services/api.service';
import { useAuth } from '../../context/AuthContext';
import { formatDistanceToNow } from 'date-fns';

const REWARD_ICONS = {
  complaint_resolved: '✅',
  waste_segregation: '♻️',
  recycling_submission: '🌿',
  eco_activity: '🌱',
  referral: '👥',
  streak_bonus: '🔥',
  redeemed: '🎁',
};

export default function CitizenRewards() {
  const { user } = useAuth();
  const [rewards, setRewards] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('my-rewards');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [rRes, lRes] = await Promise.all([rewardAPI.getAll(), rewardAPI.getLeaderboard()]);
        setRewards(rRes.data.rewards || []);
        setLeaderboard(lRes.data.leaderboard || []);
      } catch {} finally { setLoading(false); }
    };
    fetchData();
  }, []);

  const totalPoints = user?.rewardPoints || 0;
  const level = totalPoints < 100 ? 'Eco Newcomer' : totalPoints < 500 ? 'Green Warrior' : totalPoints < 1000 ? 'Eco Champion' : 'Sustainability Hero';

  return (
    <AppShell title="Eco Rewards">
      <div className="max-w-2xl mx-auto space-y-5">
        {/* Points Card */}
        <div className="bg-gradient-to-br from-primary-600 to-eco-700 text-white rounded-2xl p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="text-primary-200 text-sm">Your Eco Level</p>
              <p className="text-2xl font-bold">{level}</p>
            </div>
            <div className="text-right">
              <div className="text-4xl font-black">{totalPoints}</div>
              <div className="text-primary-200 text-sm">Green Points</div>
            </div>
          </div>
          {/* Level progress */}
          <div>
            <div className="flex justify-between text-xs text-primary-200 mb-1.5">
              <span>Progress to next level</span>
              <span>{totalPoints % 500}/500</span>
            </div>
            <div className="h-3 bg-white/20 rounded-full overflow-hidden">
              <div className="h-full bg-white rounded-full transition-all duration-1000" style={{ width: `${Math.min((totalPoints % 500) / 5, 100)}%` }} />
            </div>
          </div>
          {/* Stats */}
          <div className="grid grid-cols-3 gap-3 mt-4">
            {[
              { label: 'CO₂ Saved', value: `${user?.carbonSaved || 0} kg` },
              { label: 'Recycled', value: `${user?.totalRecycled || 0} kg` },
              { label: 'Rewards', value: rewards.length },
            ].map(({ label, value }) => (
              <div key={label} className="bg-white/10 rounded-xl p-2.5 text-center">
                <div className="font-bold">{value}</div>
                <div className="text-primary-200 text-xs">{label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl">
          {['my-rewards', 'leaderboard', 'how-to-earn'].map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all capitalize ${tab === t ? 'bg-white dark:bg-gray-700 shadow text-primary-600' : 'text-gray-500'}`}>
              {t.replace(/-/g, ' ')}
            </button>
          ))}
        </div>

        {/* My Rewards */}
        {tab === 'my-rewards' && (
          <div className="card space-y-3">
            {loading ? (
              <div className="space-y-2">{[1, 2, 3].map(i => <div key={i} className="skeleton h-14 rounded-xl" />)}</div>
            ) : rewards.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <Gift className="mx-auto mb-3 text-gray-300" size={40} />
                <p>No rewards yet. Submit complaints and participate to earn points!</p>
              </div>
            ) : (
              rewards.map((r) => (
                <div key={r._id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700/30 rounded-xl">
                  <span className="text-2xl">{REWARD_ICONS[r.type] || '⭐'}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{r.description || r.type?.replace(/_/g, ' ')}</p>
                    <p className="text-xs text-gray-500">{formatDistanceToNow(new Date(r.createdAt), { addSuffix: true })}</p>
                  </div>
                  <span className={`text-sm font-bold ${r.points > 0 ? 'text-green-600' : 'text-red-500'}`}>
                    {r.points > 0 ? '+' : ''}{r.points} pts
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {/* Leaderboard */}
        {tab === 'leaderboard' && (
          <div className="card space-y-3">
            <h3 className="font-semibold flex items-center gap-2"><Trophy className="text-amber-500" size={18} />Top Eco Warriors</h3>
            {leaderboard.map((citizen, idx) => (
              <div key={citizen._id} className={`flex items-center gap-3 p-3 rounded-xl ${citizen._id === user?._id ? 'bg-primary-50 dark:bg-primary-900/20 border border-primary-200' : 'bg-gray-50 dark:bg-gray-700/30'}`}>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-sm ${idx === 0 ? 'bg-amber-100 text-amber-700' : idx === 1 ? 'bg-gray-100 text-gray-600' : idx === 2 ? 'bg-orange-100 text-orange-700' : 'bg-gray-100 text-gray-500'}`}>
                  {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 dark:text-white truncate">{citizen.name} {citizen._id === user?._id && '(You)'}</p>
                  <p className="text-xs text-gray-500">{citizen.ward || 'N/A'}</p>
                </div>
                <div className="text-right">
                  <div className="font-bold text-primary-600">{citizen.rewardPoints}</div>
                  <div className="text-xs text-gray-400">points</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* How to Earn */}
        {tab === 'how-to-earn' && (
          <div className="card space-y-3">
            <h3 className="font-semibold">How to Earn Green Points</h3>
            {[
              { icon: '📝', action: 'Submit a Complaint', points: '+5', desc: 'Report waste issues in your ward' },
              { icon: '✅', action: 'Complaint Resolved', points: '+20', desc: 'When your complaint gets resolved' },
              { icon: '♻️', action: 'Correct Segregation', points: '+10', desc: 'Use AI waste checker correctly' },
              { icon: '📸', action: 'Submit Waste Image', points: '+5', desc: 'Upload waste photo for AI analysis' },
              { icon: '🔥', action: '7-Day Streak', points: '+50', desc: 'Submit complaints for 7 consecutive days' },
            ].map(({ icon, action, points, desc }) => (
              <div key={action} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700/30 rounded-xl">
                <span className="text-2xl">{icon}</span>
                <div className="flex-1">
                  <p className="font-medium text-gray-900 dark:text-white text-sm">{action}</p>
                  <p className="text-xs text-gray-500">{desc}</p>
                </div>
                <span className="font-bold text-green-600 text-sm">{points} pts</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
