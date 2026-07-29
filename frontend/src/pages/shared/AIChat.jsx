/**
 * AI Chat Page
 * IBM Granite AI chatbot for waste management queries
 * Supports EN, GU, HI with voice-like interface
 */
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Sparkles, RefreshCw, Bot, User, Leaf } from 'lucide-react';
import AppShell from '../../components/common/AppShell';
import { aiAPI } from '../../services/api.service';
import { useAuth } from '../../context/AuthContext';

const SUGGESTIONS = [
  'How do I segregate plastic waste?',
  'What are the collection timings in my ward?',
  'How can I earn more reward points?',
  'What is the SWM Rules 2016?',
  'How do I report illegal dumping?',
  'Which bin for e-waste?',
];

const LANGUAGE_OPTIONS = [
  { value: 'en', label: '🇬🇧 English' },
  { value: 'gu', label: '🇮🇳 Gujarati' },
  { value: 'hi', label: '🇮🇳 Hindi' },
];

export default function AIChat() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `Namaste! I'm EcoFlow AI Assistant, powered by IBM Granite. I can help you with waste segregation, complaint guidance, collection schedules, and Gujarat's waste management policies. How can I help you today? 🌿`,
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [language, setLanguage] = useState(user?.preferredLanguage || 'en');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text = input.trim()) => {
    if (!text || loading) return;
    setInput('');

    const userMessage = { role: 'user', content: text, timestamp: new Date() };
    setMessages((prev) => [...prev, userMessage]);
    setLoading(true);

    try {
      const history = messages.slice(-8).map((m) => ({ role: m.role, content: m.content }));
      const { data } = await aiAPI.chat({ message: text, conversationHistory: history, language });
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: data.response || 'I could not process that request.', timestamp: new Date() },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'I\'m having trouble connecting to IBM Granite AI. Please try again.', timestamp: new Date(), isError: true },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const clearChat = () => {
    setMessages([{
      role: 'assistant',
      content: 'Chat cleared. How can I help you with waste management today? 🌿',
      timestamp: new Date(),
    }]);
  };

  return (
    <AppShell title="AI Assistant">
      <div className="max-w-2xl mx-auto h-[calc(100vh-8rem)] flex flex-col">
        {/* Header */}
        <div className="card mb-3 flex items-center justify-between py-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-600 flex items-center justify-center">
              <Sparkles className="text-white" size={18} />
            </div>
            <div>
              <p className="font-semibold text-gray-900 dark:text-white">EcoFlow AI Assistant</p>
              <p className="text-xs text-primary-600">Powered by IBM Granite LLM</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <select value={language} onChange={(e) => setLanguage(e.target.value)}
              className="text-xs border border-gray-200 dark:border-gray-600 rounded-lg px-2 py-1.5 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300">
              {LANGUAGE_OPTIONS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
            </select>
            <button onClick={clearChat} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400">
              <RefreshCw size={16} />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1 pb-2">
          <AnimatePresence initial={false}>
            {messages.map((msg, idx) => (
              <motion.div key={idx} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                {/* Avatar */}
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${msg.role === 'assistant' ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'}`}>
                  {msg.role === 'assistant' ? <Bot className="text-white" size={16} /> : <User className="text-gray-600 dark:text-gray-300" size={16} />}
                </div>

                {/* Bubble */}
                <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-primary-600 text-white rounded-tr-sm'
                    : msg.isError
                    ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-tl-sm'
                    : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 border border-gray-100 dark:border-gray-700 rounded-tl-sm'
                }`}>
                  {msg.content}
                  <div className={`text-[10px] mt-1.5 ${msg.role === 'user' ? 'text-primary-200' : 'text-gray-400'}`}>
                    {msg.timestamp.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Typing Indicator */}
          {loading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
              <div className="w-8 h-8 rounded-xl bg-primary-600 flex items-center justify-center">
                <Sparkles className="text-white animate-pulse" size={16} />
              </div>
              <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl rounded-tl-sm px-4 py-3">
                <div className="flex gap-1 items-center">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="w-2 h-2 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                  <span className="text-xs text-gray-400 ml-2">IBM Granite is thinking...</span>
                </div>
              </div>
            </motion.div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Suggestions */}
        {messages.length <= 2 && (
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
            {SUGGESTIONS.map((s) => (
              <button key={s} onClick={() => sendMessage(s)}
                className="shrink-0 text-xs px-3 py-1.5 rounded-full border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:border-primary-400 hover:text-primary-600 transition-colors bg-white dark:bg-gray-800">
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <div className="flex gap-2 pt-2">
          <div className="flex-1 relative">
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
              placeholder={language === 'gu' ? 'કચરા વ્યવસ્થાપન વિશે પ્રશ્ન...' : language === 'hi' ? 'कचरा प्रबंधन के बारे में पूछें...' : 'Ask about waste management, segregation, complaints...'}
              className="input pr-12"
              disabled={loading}
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2">
              <Leaf className="text-gray-300 dark:text-gray-600" size={16} />
            </div>
          </div>
          <button
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
            className="btn-primary px-4 flex items-center gap-2 disabled:opacity-50"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </AppShell>
  );
}
