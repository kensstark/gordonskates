import { useEffect, useRef, useState } from 'react'
import { Send, Sparkles, Trash2 } from 'lucide-react'
import BottomNav from '../components/BottomNav'
import { ErrorBanner, Header } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { askGordon } from '../services/api'

const STARTERS = [
  'What can I cook tonight with what I have?',
  'High-protein breakfast ideas under 400 kcal',
  'How do I store fresh herbs so they last longer?',
  'A cheap halal meal prep plan for 3 days',
]

export default function AskGordon() {
  const { isLocalMode } = useAuth()
  const { profile } = useData()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const endRef = useRef(null)

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, busy])

  const send = async (text) => {
    const content = text.trim().slice(0, 2000)
    if (!content || busy) return
    const next = [...messages, { role: 'user', content }]
    setMessages(next); setInput(''); setBusy(true); setError(null)
    try {
      const reply = await askGordon(next)
      setMessages([...next, { role: 'assistant', content: reply }])
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="flex min-h-dvh flex-col pb-36">
      <Header title="Ask Gordon" back={false}
        subtitle={`Your kitchen assistant${profile?.display_name ? `, ${profile.display_name}` : ''}. General advice only, not medical advice.`}
        right={messages.length > 0 && <button onClick={() => setMessages([])} aria-label="Clear chat" className="rounded-full bg-gs-card p-2.5"><Trash2 size={18} /></button>} />
      <div className="flex-1 space-y-3 px-5" aria-live="polite">
        {isLocalMode && <ErrorBanner error="Gordon needs an account. Connect Supabase to turn on AI." />}
        {messages.length === 0 && !isLocalMode && (
          <div className="space-y-2">
            {STARTERS.map((s) => (
              <button key={s} onClick={() => send(s)} className="flex w-full items-center gap-2 rounded-2xl bg-gs-card p-3 text-left text-sm">
                <Sparkles size={16} className="shrink-0 text-gs-orange" aria-hidden /> {s}
              </button>
            ))}
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <p className={`max-w-[85%] whitespace-pre-wrap rounded-3xl px-4 py-3 text-sm ${m.role === 'user' ? 'rounded-br-md bg-gs-brown text-white' : 'rounded-bl-md bg-white shadow-sm'}`}>
              <span className="sr-only">{m.role === 'user' ? 'You: ' : 'Gordon: '}</span>{m.content}
            </p>
          </div>
        ))}
        {busy && <p className="text-sm text-gs-gray" role="status">Gordon is thinking…</p>}
        <ErrorBanner error={isLocalMode ? null : error} />
        <div ref={endRef} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(input) }}
        className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-[480px] gap-2 bg-cream px-5 py-3">
        <label htmlFor="ask" className="sr-only">Message Gordon</label>
        <input id="ask" className="flex-1 rounded-full bg-white px-4 py-3 shadow-sm focus:outline-none" placeholder="Ask about food, cooking or nutrition"
          value={input} onChange={(e) => setInput(e.target.value)} maxLength={2000} disabled={isLocalMode} />
        <button type="submit" disabled={!input.trim() || busy || isLocalMode} aria-label="Send"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-gs-orange text-white disabled:opacity-40"><Send size={18} /></button>
      </form>
      <BottomNav />
    </main>
  )
}
