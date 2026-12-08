import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Clock, Sparkles, MoreVertical } from 'lucide-react'

export default function RecipeCard({ recipe, showMenu = false }) {
  const navigate = useNavigate()

  const matchColor = recipe.matchPercent >= 80 ? 'text-gs-green bg-gs-green/10' : 'text-gs-orange bg-gs-orange-pale'

  return (
    <motion.div
      whileTap={{ scale: 0.98 }}
      onClick={() => navigate(`/recipe/${recipe.id}`)}
      className="bg-white rounded-3xl p-3 flex gap-3 items-center cursor-pointer shadow-sm"
    >
      <img
        src={recipe.image}
        alt={recipe.name}
        className="w-16 h-16 object-cover rounded-full flex-shrink-0"
      />

      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm text-gs-brown leading-tight mb-1 truncate">{recipe.name}</p>
        <div className="flex items-center gap-1 text-gs-gray mb-1.5">
          <Clock size={12} />
          <span className="text-xs">{recipe.cookTime}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className={`text-[10px] font-bold uppercase rounded-full px-2 py-0.5 ${matchColor}`}>
            {recipe.matchPercent}% match
          </span>
          {recipe.aiGenerated && (
            <span className="flex items-center gap-0.5 text-[10px] font-semibold text-gs-orange bg-gs-orange-pale rounded-full px-2 py-0.5">
              <Sparkles size={10} />
              AI
            </span>
          )}
        </div>
      </div>

      {showMenu && (
        <button onClick={(e) => e.stopPropagation()} className="text-gs-gray p-1">
          <MoreVertical size={16} />
        </button>
      )}
    </motion.div>
  )
}
