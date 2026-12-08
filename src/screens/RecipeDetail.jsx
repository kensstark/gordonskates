import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronLeft, Bookmark, Clock, Flame, Dumbbell, Wheat, Check, Circle, Plus } from 'lucide-react'
import AITag from '../components/AITag'
import { recipes } from '../services/db'

export default function RecipeDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const recipe = recipes.find(r => r.id === Number(id)) || recipes[0]
  const [completedSteps, setCompletedSteps] = useState([])
  const [saved, setSaved] = useState(false)

  const toggleStep = (i) =>
    setCompletedSteps(prev => prev.includes(i) ? prev.filter(s => s !== i) : [...prev, i])

  const stats = [
    { icon: Clock, label: recipe.cookTime, color: 'text-gs-brown' },
    { icon: Flame, label: `${recipe.calories} cal`, color: 'text-gs-orange' },
    { icon: Dumbbell, label: `${recipe.protein}g protein`, color: 'text-gs-green' },
    { icon: Wheat, label: `${recipe.carbs}g carbs`, color: 'text-gs-brown' },
  ]

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-cream pb-24"
    >
      {/* Hero image */}
      <div className="relative">
        <img src={recipe.image} alt={recipe.name} className="w-full h-60 object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent rounded-b-3xl" />

        <button
          onClick={() => navigate(-1)}
          className="absolute top-12 left-4 w-10 h-10 bg-white rounded-full flex items-center justify-center shadow"
        >
          <ChevronLeft size={20} className="text-gs-brown" />
        </button>

        {recipe.aiGenerated && (
          <div className="absolute top-12 right-4">
            <AITag />
          </div>
        )}
      </div>

      <div className="px-5 mt-4 space-y-5">
        {/* Title row */}
        <div className="flex items-start justify-between gap-2">
          <h1 className="font-serif text-2xl text-gs-brown leading-tight flex-1">{recipe.name}</h1>
          <motion.button whileTap={{ scale: 0.9 }} onClick={() => setSaved(!saved)}>
            <Bookmark size={22} className={saved ? 'text-gs-orange fill-gs-orange' : 'text-gs-gray'} />
          </motion.button>
        </div>

        {/* Stats row */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide">
          {stats.map(({ icon: Icon, label, color }) => (
            <div key={label} className="flex items-center gap-1.5 bg-gs-card rounded-full px-3 py-2 flex-shrink-0">
              <Icon size={14} className={color} />
              <span className="text-xs font-semibold text-gs-brown">{label}</span>
            </div>
          ))}
        </div>

        {/* Kitchen match */}
        <div className="bg-gs-card rounded-3xl p-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-semibold text-gs-brown">Kitchen Match</p>
            <span className="text-lg font-bold text-gs-green">{recipe.matchPercent}%</span>
          </div>
          <div className="w-full h-2 bg-gs-gray-light rounded-full overflow-hidden mb-3">
            <div className="h-full bg-gs-green rounded-full" style={{ width: `${recipe.matchPercent}%` }} />
          </div>
          <div className="space-y-1.5">
            {recipe.ingredients.map(ing => (
              <div key={ing} className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-gs-green flex items-center justify-center">
                  <Check size={10} className="text-white" />
                </div>
                <span className="text-xs text-gs-brown">{ing}</span>
              </div>
            ))}
            {recipe.missingIngredients.map(ing => (
              <div key={ing} className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full border-2 border-gs-orange flex items-center justify-center">
                  <Circle size={8} className="text-gs-orange" />
                </div>
                <span className="text-xs text-gs-gray">{ing}</span>
                <span className="text-[10px] text-gs-orange font-semibold">need to buy</span>
              </div>
            ))}
          </div>
          {recipe.missingIngredients.length > 0 && (
            <button className="mt-3 w-full border border-gs-orange text-gs-orange text-sm font-semibold rounded-full py-2">
              Add missing to list
            </button>
          )}
        </div>

        {/* Nutrition rings */}
        <div>
          <p className="text-sm font-semibold text-gs-brown mb-3">Nutrition</p>
          <div className="flex justify-around">
            {[
              { label: 'Calories', val: recipe.calories, max: 2800, color: '#D4622A' },
              { label: 'Protein', val: recipe.protein, max: 180, color: '#2D5016' },
              { label: 'Carbs', val: recipe.carbs, max: 250, color: '#E8875A' },
              { label: 'Fat', val: recipe.fat, max: 80, color: '#3D1F12' },
            ].map(({ label, val, max, color }) => {
              const size = 60
              const sw = 5
              const r = (size - sw) / 2
              const circ = 2 * Math.PI * r
              const off = circ - (Math.min(val / max, 1)) * circ
              return (
                <div key={label} className="flex flex-col items-center gap-1">
                  <div className="relative">
                    <svg width={size} height={size} className="-rotate-90">
                      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#F0EBE3" strokeWidth={sw} />
                      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={sw}
                        strokeDasharray={circ} strokeDashoffset={off} strokeLinecap="round" />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-[11px] font-bold text-gs-brown">{val}</span>
                    </div>
                  </div>
                  <span className="text-[10px] text-gs-gray">{label}</span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Steps */}
        <div>
          <p className="text-sm font-semibold text-gs-brown mb-3">Steps</p>
          <div className="space-y-2">
            {recipe.steps.map((step, i) => (
              <motion.button
                key={i}
                whileTap={{ scale: 0.98 }}
                onClick={() => toggleStep(i)}
                className={`w-full flex items-start gap-3 rounded-2xl p-3 text-left transition-all ${
                  completedSteps.includes(i) ? 'bg-gs-green/10' : 'bg-cream-dark'
                }`}
              >
                <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 font-bold text-xs ${
                  completedSteps.includes(i) ? 'bg-gs-green text-white' : 'bg-gs-gray-light text-gs-gray'
                }`}>
                  {completedSteps.includes(i) ? '✓' : i + 1}
                </div>
                <p className={`text-sm leading-relaxed ${completedSteps.includes(i) ? 'text-gs-gray line-through' : 'text-gs-brown'}`}>
                  {step}
                </p>
              </motion.button>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom CTA */}
      <div className="fixed bottom-0 inset-x-0 px-5 py-4 bg-cream border-t border-cream-dark">
        <motion.button
          whileTap={{ scale: 0.97 }}
          className="w-full bg-gs-orange text-white font-semibold rounded-full py-4 text-base"
        >
          Start Cooking
        </motion.button>
      </div>
    </motion.div>
  )
}
