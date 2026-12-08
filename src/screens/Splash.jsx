import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Sparkles } from 'lucide-react'
import { useApp } from '../context/AppContext'

export default function Splash() {
  const navigate = useNavigate()
  const { isOnboarded, isLoaded } = useApp()

  // Auto-navigate to home if already onboarded
  useEffect(() => {
    if (isLoaded && isOnboarded) {
      navigate('/home', { replace: true })
    }
  }, [isLoaded, isOnboarded, navigate])

  if (!isLoaded) return null // wait for storage to load

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-cream flex flex-col px-5 pt-12"
    >
      <div className="mb-auto">
        <span className="font-serif text-2xl font-normal text-gs-brown">GS</span>
      </div>

      <div className="flex flex-col items-center flex-1 justify-center pb-16">
        <div className="relative mb-8">
          <div className="w-32 h-32 rounded-full bg-gs-card flex items-center justify-center text-6xl shadow-sm">
            🍲
          </div>
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
            className="absolute -top-2 -right-2"
          >
            <div className="w-10 h-10 rounded-full bg-gs-orange-pale flex items-center justify-center">
              <Sparkles size={18} className="text-gs-orange" />
            </div>
          </motion.div>
        </div>

        <h1 className="font-serif text-4xl text-gs-brown text-center mb-3">GordonSkates</h1>
        <p className="text-gs-gray text-sm text-center leading-relaxed max-w-[240px]">
          Cook smarter. Spend less.<br />Eat better.
        </p>
      </div>

      <div className="pb-10 flex flex-col gap-3">
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => navigate('/onboarding/goals')}
          className="w-full bg-gs-orange text-white font-semibold rounded-full py-4 text-base"
        >
          Get Started
        </motion.button>
        <button
          onClick={() => navigate('/home')}
          className="text-gs-gray text-sm text-center py-2"
        >
          I already have an account
        </button>
      </div>
    </motion.div>
  )
}
