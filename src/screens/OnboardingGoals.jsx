import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronLeft, Target } from 'lucide-react'
import ProgressBar from '../components/ProgressBar'
import GoalChip from '../components/GoalChip'
import { useApp } from '../context/AppContext'

const GOALS = [
  { label: 'Maintain Weight', icon: '⚖️' },
  { label: 'Lose Weight', icon: '⬇️' },
  { label: 'Gain Weight', icon: '⬆️' },
  { label: 'Gain Muscle', icon: '💪' },
  { label: 'Increase Energy', icon: '⚡' },
  { label: 'Improve Gut Health', icon: '🌿' },
  { label: 'Improve Overall Health', icon: '❤️' },
  { label: 'Save on Groceries', icon: '💰' },
  { label: 'Reduce Food Waste', icon: '♻️' },
]

export default function OnboardingGoals() {
  const navigate = useNavigate()
  const { user, updateUser } = useApp()
  const [selected, setSelected] = useState(user.goals?.length > 0 ? user.goals : ['Gain Muscle', 'Increase Energy'])

  const toggle = (label) =>
    setSelected(prev =>
      prev.includes(label) ? prev.filter(g => g !== label) : [...prev, label]
    )

  const handleSave = async () => {
    await updateUser({ goals: selected })
    navigate('/onboarding/metrics')
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="min-h-screen bg-cream flex flex-col"
    >
      <div className="px-5 pt-14 pb-4">
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => navigate('/')} className="p-1 -ml-1">
            <ChevronLeft size={24} className="text-gs-brown" />
          </button>
          <ProgressBar step={1} total={5} />
          <div className="w-6" />
        </div>
        <div className="flex items-center gap-2 mb-1">
          <Target size={24} className="text-gs-orange" />
          <h1 className="font-serif text-3xl text-gs-brown">Health Goals</h1>
        </div>
        <p className="text-gs-gray text-sm">Select all that apply to help us personalise your experience.</p>
      </div>

      <div className="flex-1 px-5 overflow-y-auto pb-32">
        <div className="grid grid-cols-2 gap-3">
          {GOALS.map(goal => (
            <GoalChip
              key={goal.label}
              label={goal.label}
              icon={goal.icon}
              selected={selected.includes(goal.label)}
              onToggle={() => toggle(goal.label)}
            />
          ))}
        </div>
      </div>

      <div className="fixed bottom-0 inset-x-0 bg-cream border-t border-cream-dark px-5 py-4 flex gap-3">
        <button
          onClick={() => navigate('/')}
          className="flex-1 border-2 border-gs-card text-gs-brown font-semibold rounded-full py-3"
        >
          Cancel
        </button>
        <motion.button
          whileTap={{ scale: 0.97 }}
          disabled={selected.length === 0}
          onClick={handleSave}
          className="flex-1 bg-gs-brown-mid text-white font-semibold rounded-full py-3 disabled:opacity-50"
        >
          Save
        </motion.button>
      </div>
    </motion.div>
  )
}
