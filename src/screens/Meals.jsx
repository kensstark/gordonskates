import { useState } from 'react'
import { motion } from 'framer-motion'
import { Plus, ChevronDown, Sparkles } from 'lucide-react'
import StatusBar from '../components/StatusBar'
import BottomNav from '../components/BottomNav'
import { recipes } from '../services/db'
import { useApp } from '../context/AppContext'
import { generateMealPlan } from '../services/gordonAI'

const periods = ['Today', '7 Days', 'This Month']
const mealSlots = ['Breakfast', 'Lunch', 'Dinner']

const mockPlan = {
  Breakfast: null,
  Lunch: recipes[1],
  Dinner: recipes[0],
}

export default function Meals() {
  const { user, kitchen, mealPlan, updateMealPlan } = useApp()
  const [period, setPeriod] = useState('Today')
  const [plan, setPlan] = useState(mockPlan)
  const [shoppingOpen, setShoppingOpen] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [genError, setGenError] = useState(null)

  const handleGenerate = async () => {
    setGenerating(true)
    setGenError(null)
    try {
      const result = await generateMealPlan(user, kitchen)
      if (result) {
        await updateMealPlan(result)
        // Map generated plan into slot format
        setPlan({
          Breakfast: result.breakfast ? { name: result.breakfast.name, calories: result.breakfast.calories, protein: result.breakfast.protein, image: recipes[2]?.image } : null,
          Lunch:     result.lunch     ? { name: result.lunch.name,     calories: result.lunch.calories,     protein: result.lunch.protein,     image: recipes[1]?.image } : null,
          Dinner:    result.dinner    ? { name: result.dinner.name,    calories: result.dinner.calories,    protein: result.dinner.protein,    image: recipes[0]?.image } : null,
        })
      }
    } catch (e) {
      setGenError(e.message === 'API_KEY_MISSING' ? 'Add VITE_GEMINI_API_KEY to enable AI generation.' : 'Generation failed — try again.')
    } finally {
      setGenerating(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-cream pb-24"
    >
      <StatusBar />

      {/* Header */}
      <div className="flex items-center justify-between px-5 mb-5">
        <h1 className="font-serif text-3xl text-gs-brown">Meals</h1>
        <button onClick={handleGenerate} disabled={generating} className="flex items-center gap-1.5 bg-gs-orange text-white text-xs font-semibold rounded-full px-4 py-2 disabled:opacity-60">
          {generating ? <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}><Sparkles size={12} /></motion.div> : <Sparkles size={12} />}
          {generating ? 'Generating...' : 'Generate'}
        </button>
      </div>

      {/* Period toggle */}
      <div className="px-5 mb-4">
        <div className="flex bg-cream-dark rounded-full p-1">
          {periods.map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`flex-1 py-2.5 rounded-full text-xs font-semibold transition-all ${
                period === p ? 'bg-white text-gs-brown shadow-sm' : 'text-gs-gray'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Generation error */}
      {genError && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-5 mb-3 bg-red-50 border border-red-200 rounded-2xl px-4 py-3 text-xs text-red-600"
        >
          {genError}
        </motion.div>
      )}

      {/* Budget & nutrition summary */}
      <div className="px-5 mb-5">
        <div className="bg-gs-card rounded-3xl p-4 space-y-3">
          <div>
            <div className="flex justify-between text-xs text-gs-gray mb-1">
              <span>Budget</span>
              <span>RM95 / RM200</span>
            </div>
            <div className="w-full h-1.5 bg-gs-gray-light rounded-full overflow-hidden">
              <div className="h-full bg-gs-orange rounded-full" style={{ width: '41%' }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs text-gs-gray mb-1">
              <span>Calories</span>
              <span>1,840 / 2,800</span>
            </div>
            <div className="w-full h-1.5 bg-gs-gray-light rounded-full overflow-hidden">
              <div className="h-full bg-gs-green rounded-full" style={{ width: '66%' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Meal slots */}
      <div className="px-5 space-y-4 mb-6">
        {mealSlots.map(slot => (
          <div key={slot}>
            <p className="text-xs font-semibold text-gs-gray uppercase tracking-wide mb-2">{slot}</p>
            {plan[slot] ? (
              <motion.div
                whileTap={{ scale: 0.98 }}
                className="bg-white rounded-3xl p-3 flex gap-3 items-center shadow-sm"
              >
                <img
                  src={plan[slot].image}
                  alt={plan[slot].name}
                  className="w-14 h-14 object-cover rounded-full flex-shrink-0"
                />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-gs-brown">{plan[slot].name}</p>
                  <p className="text-xs text-gs-gray">{plan[slot].calories} cal · {plan[slot].protein}g protein</p>
                </div>
                <button
                  onClick={() => setPlan(prev => ({ ...prev, [slot]: null }))}
                  className="p-2 text-gs-gray"
                >
                  ×
                </button>
              </motion.div>
            ) : (
              <motion.button
                whileTap={{ scale: 0.98 }}
                className="w-full border-2 border-dashed border-gs-gray-light rounded-3xl py-6 flex flex-col items-center gap-1.5"
              >
                <div className="w-8 h-8 rounded-full border-2 border-gs-gray-light flex items-center justify-center">
                  <Plus size={16} className="text-gs-gray-light" />
                </div>
                <p className="text-xs text-gs-gray font-medium">Choose a Recipe</p>
              </motion.button>
            )}
          </div>
        ))}
      </div>

      {/* Shopping needed */}
      <div className="px-5">
        <motion.button
          onClick={() => setShoppingOpen(!shoppingOpen)}
          className="w-full bg-cream-dark rounded-3xl p-4 flex items-center justify-between"
        >
          <div className="text-left">
            <p className="text-sm font-semibold text-gs-brown">Shopping Needed</p>
            <p className="text-xs text-gs-gray">3 items needed for this week's plan</p>
          </div>
          <motion.div animate={{ rotate: shoppingOpen ? 180 : 0 }}>
            <ChevronDown size={20} className="text-gs-gray" />
          </motion.div>
        </motion.button>

        {shoppingOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-2 space-y-2"
          >
            {['Berries (for Protein Bowl)', 'Honey (for Protein Bowl)', 'Lemons (for seasoning)'].map(item => (
              <div key={item} className="flex items-center gap-3 bg-cream-dark rounded-2xl px-4 py-3">
                <div className="w-4 h-4 rounded-full border-2 border-gs-gray-light" />
                <span className="text-sm text-gs-brown">{item}</span>
              </div>
            ))}
            <button className="w-full bg-gs-brown-mid text-white text-sm font-semibold rounded-full py-3 mt-2">
              Add all to shopping list
            </button>
          </motion.div>
        )}
      </div>

      <BottomNav activeTab="recipes" />
    </motion.div>
  )
}
