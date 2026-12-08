import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronLeft, User } from 'lucide-react'
import ProgressBar from '../components/ProgressBar'
import { useApp } from '../context/AppContext'

const genders = ['Male', 'Female', 'Non-Binary']

export default function OnboardingMetrics() {
  const navigate = useNavigate()
  const { user, updateUser } = useApp()

  const [gender, setGender]     = useState(user.gender || 'Male')
  const [unit, setUnit]         = useState(user.unit || 'imperial')
  const [heightFt, setHeightFt] = useState(user.heightFt || 5)
  const [heightIn, setHeightIn] = useState(user.heightIn || 8)
  const [weight, setWeight]     = useState(user.weight || 165)
  const [dob, setDob]           = useState(user.dob || '')

  const handleSave = async () => {
    await updateUser({ gender, unit, heightFt, heightIn, weight, dob })
    navigate('/onboarding/lifestyle')
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="min-h-screen bg-cream flex flex-col"
    >
      <div className="px-5 pt-14 pb-4">
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => navigate('/onboarding/goals')} className="p-1 -ml-1">
            <ChevronLeft size={24} className="text-gs-brown" />
          </button>
          <ProgressBar step={2} total={5} />
          <div className="w-6" />
        </div>
        <div className="flex items-center gap-2 mb-1">
          <User size={24} className="text-gs-orange" />
          <h1 className="font-serif text-3xl text-gs-brown">Body Metrics</h1>
        </div>
        <p className="text-gs-gray text-sm">Helps us calculate personalised nutrition. All fields optional.</p>
      </div>

      <div className="flex-1 px-5 overflow-y-auto pb-32 space-y-5">
        {/* DOB */}
        <div>
          <label className="text-xs font-semibold text-gs-gray uppercase tracking-wide mb-2 block">Date of Birth</label>
          <input
            type="date"
            value={dob}
            onChange={e => setDob(e.target.value)}
            className="w-full rounded-2xl bg-cream-dark border-0 outline-none px-4 py-3 text-sm text-gs-brown"
          />
        </div>

        {/* Gender */}
        <div>
          <label className="text-xs font-semibold text-gs-gray uppercase tracking-wide mb-2 block">Gender</label>
          <div className="flex gap-2">
            {genders.map(g => (
              <button
                key={g}
                onClick={() => setGender(g)}
                className={`flex-1 py-2.5 rounded-2xl text-sm font-semibold transition-all ${
                  gender === g ? 'bg-gs-orange text-white' : 'bg-cream-dark text-gs-gray'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        {/* Height */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-semibold text-gs-gray uppercase tracking-wide">Height</label>
            <div className="flex gap-1 bg-cream-dark rounded-full p-0.5">
              {['imperial', 'metric'].map(u => (
                <button
                  key={u}
                  onClick={() => setUnit(u)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                    unit === u ? 'bg-white text-gs-brown shadow-sm' : 'text-gs-gray'
                  }`}
                >
                  {u === 'imperial' ? 'ft/in' : 'cm'}
                </button>
              ))}
            </div>
          </div>
          {unit === 'imperial' ? (
            <div className="flex gap-3">
              <div className="flex-1 flex items-center gap-2 bg-cream-dark rounded-2xl px-4 py-3">
                <button onClick={() => setHeightFt(f => Math.max(3, f - 1))} className="text-gs-gray font-bold">−</button>
                <span className="flex-1 text-center text-sm font-semibold text-gs-brown">{heightFt} ft</span>
                <button onClick={() => setHeightFt(f => Math.min(8, f + 1))} className="text-gs-gray font-bold">+</button>
              </div>
              <div className="flex-1 flex items-center gap-2 bg-cream-dark rounded-2xl px-4 py-3">
                <button onClick={() => setHeightIn(i => Math.max(0, i - 1))} className="text-gs-gray font-bold">−</button>
                <span className="flex-1 text-center text-sm font-semibold text-gs-brown">{heightIn} in</span>
                <button onClick={() => setHeightIn(i => Math.min(11, i + 1))} className="text-gs-gray font-bold">+</button>
              </div>
            </div>
          ) : (
            <input
              type="number"
              defaultValue={173}
              className="w-full rounded-2xl bg-cream-dark border-0 outline-none px-4 py-3 text-sm text-gs-brown"
            />
          )}
        </div>

        {/* Weight */}
        <div>
          <label className="text-xs font-semibold text-gs-gray uppercase tracking-wide mb-2 block">
            Weight ({unit === 'imperial' ? 'lbs' : 'kg'})
          </label>
          <div className="flex items-center gap-2 bg-cream-dark rounded-2xl px-4 py-3">
            <button onClick={() => setWeight(w => Math.max(80, w - 1))} className="text-gs-gray font-bold text-lg">−</button>
            <span className="flex-1 text-center font-semibold text-gs-brown">{weight}</span>
            <button onClick={() => setWeight(w => w + 1)} className="text-gs-gray font-bold text-lg">+</button>
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 inset-x-0 bg-cream border-t border-cream-dark px-5 py-4 flex gap-3">
        <button onClick={() => navigate('/onboarding/goals')} className="flex-1 border-2 border-gs-card text-gs-brown font-semibold rounded-full py-3">
          Back
        </button>
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={handleSave}
          className="flex-1 bg-gs-brown-mid text-white font-semibold rounded-full py-3"
        >
          Save
        </motion.button>
      </div>
    </motion.div>
  )
}
