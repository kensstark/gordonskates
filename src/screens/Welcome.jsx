import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { Button } from '../components/ui'

export default function Welcome() {
  const navigate = useNavigate()
  const { isLocalMode } = useAuth()

  return (
    <main className="pt-safe flex min-h-dvh flex-col px-6">
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
          className="mb-8 flex h-32 w-32 items-center justify-center rounded-full bg-gs-card text-6xl shadow-sm" aria-hidden>
          🍲
        </motion.div>
        <h1 className="mb-3 font-serif text-4xl">GordonSkates</h1>
        <p className="max-w-[280px] text-gs-gray">
          Track what you eat, keep tabs on your fridge, and cook with what you already have.
        </p>
      </div>
      <div className="pb-safe flex flex-col gap-3 pb-8">
        <Button onClick={() => navigate(isLocalMode ? '/onboarding' : '/sign-in')}>Get started</Button>
        {!isLocalMode && (
          <Button variant="ghost" onClick={() => navigate('/sign-in')}>I already have an account</Button>
        )}
        {isLocalMode && (
          <p className="text-center text-xs text-gs-gray">Demo mode: data stays on this device and AI features are off.</p>
        )}
      </div>
    </main>
  )
}
