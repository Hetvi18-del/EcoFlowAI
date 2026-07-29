/**
 * Waste Checker / Segregation Checker Page
 * Citizens can upload waste images for AI classification
 */
import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, Upload, X, Sparkles, Recycle, Leaf, AlertTriangle } from 'lucide-react';
import AppShell from '../../components/common/AppShell';
import { aiAPI } from '../../services/api.service';
import toast from 'react-hot-toast';

const WASTE_TYPE_INFO = {
  wet_waste: { color: 'bg-green-100 border-green-400 text-green-800', bin: '🟢 Green Bin', emoji: '🌿' },
  dry_waste: { color: 'bg-yellow-100 border-yellow-400 text-yellow-800', bin: '🟡 Yellow Bin', emoji: '📦' },
  plastic: { color: 'bg-blue-100 border-blue-400 text-blue-800', bin: '🔵 Blue Bin', emoji: '♻️' },
  glass: { color: 'bg-cyan-100 border-cyan-400 text-cyan-800', bin: '🔵 Blue Bin', emoji: '🫙' },
  metal: { color: 'bg-gray-100 border-gray-400 text-gray-800', bin: '⚫ Black Bin', emoji: '🔧' },
  paper: { color: 'bg-orange-100 border-orange-400 text-orange-800', bin: '🟡 Yellow Bin', emoji: '📄' },
  e_waste: { color: 'bg-red-100 border-red-400 text-red-800', bin: '🔴 Red Bin (Special)', emoji: '💻' },
  biomedical: { color: 'bg-red-100 border-red-500 text-red-900', bin: '🔴 Red Bin (Hazardous)', emoji: '🏥' },
  hazardous: { color: 'bg-red-100 border-red-500 text-red-900', bin: '🔴 Hazardous Bin', emoji: '☢️' },
  mixed: { color: 'bg-purple-100 border-purple-400 text-purple-800', bin: '⚫ General Bin', emoji: '🗑️' },
  unknown: { color: 'bg-gray-100 border-gray-300 text-gray-600', bin: 'General Bin', emoji: '❓' },
};

export default function WasteChecker() {
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState('upload'); // 'upload' | 'text'
  const [wasteType, setWasteType] = useState('');
  const [textAdvice, setTextAdvice] = useState(null);
  const fileRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImage(file);
    setResult(null);
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target.result);
    reader.readAsDataURL(file);
  };

  const handleClassify = async () => {
    if (!image) { toast.error('Please select an image'); return; }
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('wasteImage', image);
      const { data } = await aiAPI.classifyWaste(fd);
      setResult(data.classification);
      toast.success('Image analyzed successfully!');
    } catch {} finally { setLoading(false); }
  };

  const handleTextAdvice = async () => {
    if (!wasteType) { toast.error('Enter waste type'); return; }
    setLoading(true);
    try {
      const { data } = await aiAPI.segregationAdvice({ wasteType, language: 'en' });
      setTextAdvice(data.advice);
    } catch {} finally { setLoading(false); }
  };

  const typeInfo = result ? WASTE_TYPE_INFO[result.wasteType] || WASTE_TYPE_INFO.unknown : null;

  return (
    <AppShell title="AI Waste Checker">
      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
          <h2 className="page-title flex items-center gap-2">
            <Sparkles className="text-primary-600" size={24} />
            AI Waste Segregation Checker
          </h2>
          <p className="text-gray-500 text-sm mt-1">Upload an image of waste or enter the waste type to get AI-powered segregation guidance powered by IBM Granite Vision.</p>
        </div>

        {/* Mode Toggle */}
        <div className="flex gap-2 mb-6 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl">
          {[
            { key: 'upload', label: '📸 Upload Image' },
            { key: 'text', label: '📝 Describe Waste' },
          ].map((m) => (
            <button
              key={m.key}
              onClick={() => setMode(m.key)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${mode === m.key ? 'bg-white dark:bg-gray-700 shadow text-primary-600' : 'text-gray-500'}`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {mode === 'upload' ? (
          <div className="card space-y-5">
            {/* Upload Area */}
            {!preview ? (
              <div
                onClick={() => fileRef.current?.click()}
                className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-2xl p-12 flex flex-col items-center justify-center cursor-pointer hover:border-primary-400 hover:bg-primary-50/50 transition-all"
              >
                <Camera className="text-gray-300 dark:text-gray-600 mb-4" size={48} />
                <p className="text-gray-500 font-medium">Click to upload waste image</p>
                <p className="text-gray-400 text-sm mt-1">JPG, PNG, WebP up to 10MB</p>
                <input ref={fileRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              </div>
            ) : (
              <div className="relative">
                <img src={preview} alt="waste" className="w-full h-64 object-cover rounded-2xl" />
                <button onClick={() => { setImage(null); setPreview(null); setResult(null); }}
                  className="absolute top-3 right-3 w-8 h-8 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600">
                  <X size={16} />
                </button>
              </div>
            )}

            <button onClick={handleClassify} disabled={!image || loading} className="btn-primary w-full flex items-center justify-center gap-2">
              {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Sparkles size={18} />}
              {loading ? 'Analyzing with IBM Granite AI...' : 'Classify Waste'}
            </button>

            {/* Result */}
            <AnimatePresence>
              {result && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className={`p-5 rounded-2xl border-2 ${typeInfo?.color}`}>
                  <div className="flex items-center gap-3 mb-4">
                    <span className="text-4xl">{typeInfo?.emoji}</span>
                    <div>
                      <h3 className="font-bold text-lg capitalize">{result.wasteType?.replace(/_/g, ' ')}</h3>
                      <p className="text-sm opacity-75">Confidence: {Math.round((result.confidence || 0) * 100)}%</p>
                    </div>
                    {result.isIllegalDumping && (
                      <div className="ml-auto flex items-center gap-1 text-red-700 bg-red-100 px-3 py-1 rounded-full text-xs font-bold">
                        <AlertTriangle size={12} /> ILLEGAL DUMPING
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm">
                      <span>🗑️</span>
                      <span><strong>Use:</strong> {typeInfo?.bin}</span>
                    </div>
                    {result.recyclable !== undefined && (
                      <div className="flex items-center gap-2 text-sm">
                        <span>♻️</span>
                        <span><strong>Recyclable:</strong> {result.recyclable ? 'Yes ✅' : 'No ❌'}</span>
                      </div>
                    )}
                    {result.carbonOffset > 0 && (
                      <div className="flex items-center gap-2 text-sm">
                        <Leaf size={14} />
                        <span><strong>CO₂ Saved if Recycled:</strong> {result.carbonOffset} kg CO₂</span>
                      </div>
                    )}
                    {result.description && <p className="text-sm">{result.description}</p>}

                    {result.segregationTips?.length > 0 && (
                      <div>
                        <p className="text-sm font-semibold mb-1">💡 Tips:</p>
                        <ul className="text-sm space-y-1">
                          {result.segregationTips.map((tip, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <span className="mt-0.5">→</span> {tip}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <div className="card space-y-4">
            <div>
              <label className="label">Waste Type / Material</label>
              <input
                value={wasteType}
                onChange={(e) => setWasteType(e.target.value)}
                placeholder="e.g., plastic bottle, food scraps, old newspaper..."
                className="input"
              />
            </div>
            <button onClick={handleTextAdvice} disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
              {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Sparkles size={18} />}
              {loading ? 'Getting AI Advice...' : 'Get Segregation Advice'}
            </button>

            <AnimatePresence>
              {textAdvice && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-5 bg-primary-50 dark:bg-primary-900/20 rounded-2xl border border-primary-200">
                  <h4 className="font-bold text-primary-700 dark:text-primary-400 mb-3">AI Segregation Guide</h4>
                  <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                    {textAdvice.bin && <p>🗑️ <strong>Bin:</strong> {textAdvice.bin}</p>}
                    {textAdvice.recyclable !== undefined && <p>♻️ <strong>Recyclable:</strong> {textAdvice.recyclable ? 'Yes' : 'No'}</p>}
                    {textAdvice.carbonSaved && <p>🌱 <strong>Carbon Saved:</strong> {textAdvice.carbonSaved}</p>}
                    {textAdvice.steps?.length > 0 && (
                      <div>
                        <p className="font-semibold mt-2">Steps:</p>
                        {textAdvice.steps.map((s, i) => <p key={i}>{i + 1}. {s}</p>)}
                      </div>
                    )}
                    {textAdvice.tips?.length > 0 && (
                      <div>
                        <p className="font-semibold mt-2">💡 Eco Tips:</p>
                        {textAdvice.tips.map((t, i) => <p key={i}>• {t}</p>)}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </AppShell>
  );
}
