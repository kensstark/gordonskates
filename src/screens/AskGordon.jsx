import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, Camera, Sparkles, Trash2 } from 'lucide-react'
import StatusBar from '../components/StatusBar'
import BottomNav from '../components/BottomNav'
import { useApp } from '../context/AppContext'
import { sendMessage } from '../services/gordonAI'

const suggestions = [
  "What can I make tonight?",
  "Find me the cheapest shop",
  "I'm low on protein",
  "Surprise me 🎲",
  "Plan my week",
]

export default function AskGordon() {
  const { user, kitchen } = useApp()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const endRef = useRef(null)

  const greeting = {
    id: 0, role: 'assistant',
    text: `Hey, ${user.name}! 👋 I know what's in your kitchen and what's on sale nearby. Tell me what you're in the mood for and I'll build you a meal plan — or ask me anything.`,
  }

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const send = async (text) => {
    const msg = text || input.trim()
    if (!msg || loading) return
    setInput('')
    setError(null)

    const userMsg = { id: Date.now(), role: 'user', text: msg }
    setMessages(prev => [...prev, userMsg])
    setLoading(true)

    // Build conversation history for Claude (exclude greeting which is local-only)
    const history = [...messages, userMsg].map(m => ({
      role: m.role === 'ai' ? 'assistant' : m.role,
      content: m.text,
    }))

    try {
      const reply = await sendMessage(history, user, kitchen)
      setMessages(prev => [...prev, { id: Date.now() + 1, role: 'assistant', text: reply }])
    } catch (e) {
      if (e.message === 'API_KEY_MISSING') {
        setError('Add your Gemini API key to the .env file as VITE_GEMINI_API_KEY to enable Gordon AI.')
      } else {
        setError('Gordon is having trouble connecting. Check your API key and try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  const allMessages = [greeting, ...messages]

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="min-h-screen bg-cream flex flex-col pb-36">
      <StatusBar />

      <div className="flex items-center justify-between px-5 mb-4">
        <h1 className="font-serif text-3xl text-gs-brown">Ask Gordon</h1>
        <button onClick={() => setMessages([])} className="flex items-center gap-1 text-xs text-gs-gray">
          <Trash2 size={13} /> Clear chat
        </button>
      </div>

      <div className="flex-1 px-5 space-y-3 overflow-y-auto">
        {allMessages.map(msg => (
          <motion.div key={msg.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-3xl px-4 py-3 text-sm leading-relaxed ${msg.role === 'user' ? 'bg-gs-orange text-white rounded-tr-sm' : 'bg-cream-dark text-gs-brown rounded-tl-sm'}`}>
              {msg.text}
            </div>
          </motion.div>
        ))}

        {/* Suggestion chips — show when only greeting is visible */}
        {messages.length === 0 && (
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
            {suggestions.map(s => (
              <motion.button key={s} whileTap={{ scale: 0.96 }} onClick={() => send(s)} className="flex-shrink-0 bg-white border border-cream-dark rounded-full px-4 py-2 text-xs font-semibold text-gs-brown shadow-sm">
                {s}
              </motion.button>
            ))}
          </div>
        )}

        {loading && (
          <div className="flex justify-start">
            <motion.div animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 1.2, repeat: Infinity }} className="bg-gs-orange-pale rounded-3xl rounded-tl-sm px-4 py-3 flex items-center gap-2">
              <Sparkles size={14} className="text-gs-orange" />
              <span className="text-xs text-gs-orange font-semibold">Gordon is thinking...</span>
            </motion.div>
          </div>
        )}

        <AnimatePresence>
          {error && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="bg-red-50 border border-red-200 rounded-2xl px-4 py-3 text-xs text-red-600">
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={endRef} />
      </div>

      <div className="fixed bottom-20 inset-x-0 px-5 py-3 bg-cream border-t border-cream-dark">
        <div className="flex items-center gap-2 bg-cream-dark rounded-2xl px-4 py-2">
          <button className="text-gs-gray"><Camera size={20} /></button>
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && send()}
            placeholder="Message Gordon..."
            className="flex-1 bg-transparent outline-none text-sm text-gs-brown placeholder-gs-gray"
          />
          <motion.button whileTap={{ scale: 0.9 }} onClick={() => send()} className="w-8 h-8 rounded-full bg-gs-orange flex items-center justify-center flex-shrink-0">
            <Send size={14} className="text-white" />
          </motion.button>
        </div>
      </div>

      <BottomNav activeTab="ask" />
    </motion.div>
  )
}
