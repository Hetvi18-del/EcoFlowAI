/**
 * Shared Pages - Landing, NotFound, Profile, TrackComplaint, Rewards
 */

// --- Landing Page ---
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Leaf, Shield, Truck, Recycle, MessageSquare, BarChart3,
  ArrowRight, CheckCircle, Sparkles
} from 'lucide-react';

export default function LandingPage() {
  const features = [
    { icon: Sparkles, title: 'IBM Granite AI', desc: 'Complaint analysis, waste classification, and smart routing powered by IBM watsonx.ai' },
    { icon: Truck, title: 'Live Tracking', desc: 'Real-time GPS tracking of garbage trucks and optimized route planning' },
    { icon: Recycle, title: 'Waste Segregation', desc: 'AI-powered waste classification and segregation guidance in Gujarati, Hindi, English' },
    { icon: BarChart3, title: 'Ward Analytics', desc: 'Real-time dashboards, heatmaps, and AI predictions for municipal officers' },
    { icon: MessageSquare, title: 'AI Chatbot', desc: 'Multilingual AI assistant for citizens in Gujarati, Hindi, and English' },
    { icon: Shield, title: 'Smart Routing', desc: 'Dijkstra/A* algorithm for fuel-optimized collection routes' },
  ];

  const stats = [
    { value: '50+', label: 'Wards Covered' },
    { value: '10K+', label: 'Complaints Resolved' },
    { value: '200+', label: 'Smart Bins' },
    { value: '40%', label: 'Efficiency Gain' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-950 via-gray-900 to-eco-950 text-white">
      {/* Navbar */}
      <nav className="flex items-center justify-between px-6 lg:px-16 h-16 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-primary-500 rounded-xl flex items-center justify-center">
            <Leaf size={20} />
          </div>
          <div>
            <span className="font-bold text-white">EcoFlow AI</span>
            <div className="text-[10px] text-primary-400">Gujarat MSW System</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login" className="text-gray-300 hover:text-white text-sm font-medium transition-colors">Sign In</Link>
          <Link to="/signup" className="bg-primary-600 hover:bg-primary-500 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-all">
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="px-6 lg:px-16 py-20 lg:py-32 text-center">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-primary-900/50 border border-primary-800 px-4 py-2 rounded-full text-sm text-primary-300 mb-6">
            <Sparkles size={14} /> Gujarat Hackathon 2026 — Challenge 18
          </div>
          <h1 className="text-4xl lg:text-7xl font-black text-white mb-6 leading-tight">
            EcoFlow AI
            <br />
            <span className="text-primary-400">Municipal Waste Intelligence</span>
          </h1>
          <p className="text-lg lg:text-xl text-gray-400 mb-10 max-w-2xl mx-auto leading-relaxed">
            AI-powered Municipal Solid Waste Management System for Gujarat&apos;s urban municipalities.
            Route optimization, smart segregation, citizen complaints, and ward analytics — all powered by IBM Granite AI.
          </p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <Link to="/signup" className="bg-primary-600 hover:bg-primary-500 text-white font-bold px-8 py-4 rounded-2xl transition-all flex items-center gap-2 text-lg shadow-lg hover:shadow-primary-900/50">
              Start Now <ArrowRight size={20} />
            </Link>
            <Link to="/login" className="border border-white/20 text-white hover:bg-white/10 font-semibold px-8 py-4 rounded-2xl transition-all text-lg">
              Sign In
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Stats */}
      <section className="px-6 lg:px-16 py-12 border-y border-white/10">
        <div className="max-w-4xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-8">
          {stats.map(({ value, label }, idx) => (
            <motion.div key={label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.1 }} className="text-center">
              <div className="text-4xl font-black text-primary-400">{value}</div>
              <div className="text-gray-400 text-sm mt-1">{label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="px-6 lg:px-16 py-20">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">AI-Powered for Every Role</h2>
            <p className="text-gray-400">From citizens to municipal officers — everyone benefits</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map(({ icon: Icon, title, desc }, idx) => (
              <motion.div key={title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.1 }}
                className="bg-white/5 border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-all">
                <div className="w-12 h-12 bg-primary-900/50 border border-primary-800 rounded-xl flex items-center justify-center mb-4">
                  <Icon className="text-primary-400" size={22} />
                </div>
                <h3 className="font-bold text-white text-lg mb-2">{title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Roles */}
      <section className="px-6 lg:px-16 py-16 border-t border-white/10">
        <div className="max-w-5xl mx-auto text-center">
          <h2 className="text-2xl font-bold mb-8 text-white">4 User Roles, 1 Platform</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { role: 'Citizen', icon: '👤', features: ['Submit complaints', 'Waste AI checker', 'Track collection', 'Earn rewards'] },
              { role: 'Worker', icon: '🦺', features: ['Task management', 'Navigation', 'Status updates', 'Performance'] },
              { role: 'Driver', icon: '🚛', features: ['Route navigation', 'Live GPS', 'Stop management', 'AI optimization'] },
              { role: 'Admin', icon: '🏛️', features: ['Command center', 'Ward analytics', 'Live map', 'AI predictions'] },
            ].map(({ role, icon, features }) => (
              <div key={role} className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:bg-white/10 transition-all">
                <div className="text-3xl mb-2">{icon}</div>
                <h3 className="font-bold text-white mb-3">{role}</h3>
                <ul className="space-y-1.5 text-left">
                  {features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-xs text-gray-400">
                      <CheckCircle size={10} className="text-primary-500 shrink-0" />{f}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 lg:px-16 py-16 text-center">
        <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} className="max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold text-white mb-4">Ready to Transform Waste Management?</h2>
          <p className="text-gray-400 mb-8">Join Gujarat&apos;s smart waste management revolution powered by IBM Granite AI</p>
          <Link to="/signup" className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-500 text-white font-bold px-10 py-4 rounded-2xl transition-all text-lg shadow-lg">
            Get Started Free <ArrowRight size={20} />
          </Link>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 px-6 lg:px-16 py-8 text-center text-gray-500 text-sm">
        <p>© 2026 EcoFlow AI — Gujarat Hackathon Challenge 18</p>
        <p className="mt-1">Powered by <span className="text-primary-400">IBM Granite AI</span> &amp; IBM watsonx.ai</p>
      </footer>
    </div>
  );
}
