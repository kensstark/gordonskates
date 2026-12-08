import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Home } from 'lucide-react'
import ProgressBar from '../components/ProgressBar'
import { useApp } from '../context/AppContext'

const activityLevels = [
  { label: 'Sedentary', desc: 'Little or no exercise' },
  { label: 'Lightly Active', desc: '1–3 days/week' },
  { label: 'Moderately Active', desc: '3–5 days/week' },
  { label: 'Very Active', desc: '6–7 days/week' },
  { label: 'Extremely Active', desc: 'Physical job or 2× daily training' },
]
const skills      = ['Beginner', 'Intermediate', 'Advanced', 'Expert']
const sizes       = ['1', '2', '3', '4', '5', '6+']
const budgets     = ['Under RM100', 'RM100–RM150', 'RM150–RM200', 'RM200–RM300', 'RM300–RM400', 'Over RM400']
const frequencies = ['Weekly', 'Every 2 weeks', 'Monthly']

export default function OnboardingLifestyle() {
  const navigate = useNavigate()
  const { user, updateUser } = useApp()
  const ls = user.lifestyle || {}
  const [activity, setActivity] = useState(ls.activity || 'Very Active')
  const [skill, setSkill]       = useState(ls.cookingSkill || 'Intermediate')
  const [size, setSize]         = useState(ls.householdSize || '2')
  const [budget, setBudget]     = useState(ls.weeklyBudget || 'RM150–RM200')
  const [freq, setFreq]         = useState(ls.shoppingFrequency || 'Weekly')

  const handleSave = async () => {
    await updateUser({ lifestyle: { activity, cookingSkill: skill, householdSize: size, weeklyBudget: budget, shoppingFrequency: freq } })
    navigate('/onboarding/stores')
  }

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="min-h-screen bg-cream flex flex-col">
      <div className="px-5 pt-14 pb-4">
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => navigate('/onboarding/metrics')} className="p-1 -ml-1"><ChevronLeft size={24} className="text-gs-brown" /></button>
          <ProgressBar step={3} total={5} />
          <div className="w-6" />
        </div>
        <div className="flex items-center gap-2 mb-1"><Home size={24} className="text-gs-orange" /><h1 className="font-serif text-3xl text-gs-brown">Lifestyle</h1></div>
        <p className="text-gs-gray text-sm">Tell us about your habits so we can tailor your experience.</p>
      </div>

      <div className="flex-1 px-5 overflow-y-auto pb-32 space-y-6">
        <div>
          <label className="text-xs font-semibold text-gs-gray uppercase tracking-wide mb-3 block">Activity Level</label>
          <div className="space-y-2">
            {activityLevels.map(({ label, desc }) => (
              <button key={label} onClick={() => setActivity(label)} className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl transition-all ${activity === label ? 'bg-gs-orange-pale' : 'bg-cream-dark'}`}>
                <div className="text-left">
                  <p className={`text-sm font-semibold ${activity === label ? 'text-gs-orange' : 'text-gs-brown'}`}>{label}</p>
                  <p className="text-xs text-gs-gray">{desc}</p>
                </div>
                {activity === label && <div className="w-5 h-5 rounded-full bg-gs-orange flex items-center justify-center text-white text-xs">✓</div>}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-gs-gray uppercase tracking-wide mb-2 block">Cooking Skill</label>
          <div className="flex gap-2">
            {skills.map(s => <button key={s} onClick={() => setSkill(s)} className={`flex-1 py-2 rounded-full text-xs font-semibold transition-all ${skill === s ? 'bg-gs-orange text-white' : 'bg-cream-dark text-gs-gray'}`}>{s}</button>)}
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-gs-gray uppercase tracking-wide mb-2 block">Household Size</label>
          <div className="flex gap-2">
            {sizes.map(s => <button key={s} onClick={() => setSize(s)} className={`w-10 h-10 rounded-full text-sm font-semibold transition-all ${size === s ? 'bg-gs-orange text-white' : 'bg-cream-dark text-gs-gray'}`}>{s}</button>)}
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-gs-gray uppercase tracking-wide mb-2 block">Weekly Grocery Budget</label>
          <div className="grid grid-cols-2 gap-2">
            {budgets.map(b => <button key={b} onClick={() => setBudget(b)} className={`py-2.5 rounded-2xl text-sm font-semibold transition-all ${budget === b ? 'bg-gs-orange text-white' : 'bg-cream-dark text-gs-gray'}`}>{b}</button>)}
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-gs-gray uppercase tracking-wide mb-2 block">🛒 How Often Do You Shop?</label>
          <div className="flex gap-2">
            {frequencies.map(f => <button key={f} onClick={() => setFreq(f)} className={`flex-1 py-2.5 rounded-full text-xs font-semibold transition-all ${freq === f ? 'bg-gs-orange text-white' : 'bg-cream-dark text-gs-gray'}`}>{f}</button>)}
          </div>
        </div>

        <button className="w-full flex items-center justify-between bg-cream-dark rounded-2xl px-4 py-3">
          <div className="text-left"><p className="text-sm font-semibold text-gs-brown">📋 Health Conditions</p><p className="text-xs text-gs-gray">Add any conditions we should consider</p></div>
          <ChevronRight size={16} className="text-gs-gray" />
        </button>
      </div>

      <div className="fixed bottom-0 inset-x-0 bg-cream border-t border-cream-dark px-5 py-4 flex gap-3">
        <button onClick={() => navigate('/onboarding/metrics')} className="flex-1 border-2 border-gs-card text-gs-brown font-semibold rounded-full py-3">Back</button>
        <motion.button whileTap={{ scale: 0.97 }} onClick={handleSave} className="flex-1 bg-gs-brown-mid text-white font-semibold rounded-full py-3">Save</motion.button>
      </div>
    </motion.div>
  )
}
