import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Settings } from 'lucide-react'
import StatusBar from '../components/StatusBar'
import BottomNav from '../components/BottomNav'
import DealCard from '../components/DealCard'
import { useApp } from '../context/AppContext'
import { deals, recipes } from '../services/db'

const quickActions = [
  { label: 'Your Profile', desc: 'Account details & more', icon: '👤', path: '/home' },
  { label: 'Shopping List', desc: "What are we buying?", icon: '🛒', path: '/recipes' },
  { label: 'Kitchen Inventory', desc: "What's in your fridge?", icon: '🥗', path: '/add' },
  { label: 'AI Cook for Me', desc: 'Generate a meal now', icon: '✨', path: '/ask' },
]

const trendingCategories = ['All', 'Breakfast', 'Lunch', 'Dinner', 'High Protein', 'Vegetarian']

export default function Home() {
  const navigate = useNavigate()
  const { user, kitchen, resetApp } = useApp()

  const now  = new Date()
  const hour = now.getHours()
  const meal = hour < 11 ? 'Breakfast' : hour < 15 ? 'Lunch' : 'Dinner'
  const dateStr = now.toLocaleDateString('en-MY', { weekday: 'long', month: 'long', day: 'numeric' })

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="min-h-screen bg-cream pb-24">
      <StatusBar />

      {/* Header */}
      <div className="flex items-center justify-between px-5 mb-5">
        <span className="font-serif text-xl text-gs-brown font-normal">GS</span>
        <button onClick={resetApp} className="p-2 rounded-full bg-gs-card">
          <Settings size={16} className="text-gs-gray" />
        </button>
      </div>

      {/* Greeting */}
      <div className="px-5 mb-6">
        <p className="text-gs-gray text-sm mb-1">{dateStr}</p>
        <h1 className="font-serif text-3xl text-gs-brown leading-tight">
          Welcome back,<br />{user.name}.
        </h1>
        <p className="font-serif text-lg text-gs-brown mt-1">
          What are we making for <em>{meal}?</em>
        </p>
        {kitchen.length > 0 && (
          <p className="text-xs text-gs-orange mt-1 font-medium">
            🧺 {kitchen.length} ingredients in your kitchen
          </p>
        )}
      </div>

      {/* Quick Actions */}
      <div className="px-5 mb-6">
        <div className="grid grid-cols-2 gap-3">
          {quickActions.map(action => (
            <motion.button key={action.label} whileTap={{ scale: 0.97 }} onClick={() => navigate(action.path)} className="bg-gs-card rounded-3xl p-4 text-left">
              <div className="text-2xl mb-2">{action.icon}</div>
              <p className="text-sm font-semibold text-gs-brown">{action.label}</p>
              <p className="text-xs text-gs-gray mt-0.5">{action.desc}</p>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Deals We Love */}
      <div className="mb-6">
        <div className="flex items-center justify-between px-5 mb-3">
          <h2 className="font-serif text-2xl text-gs-brown">Deals We Love</h2>
          <button onClick={() => navigate('/stores')} className="flex items-center gap-1 text-gs-orange text-sm font-semibold">
            See all <ArrowRight size={14} />
          </button>
        </div>
        <div className="flex gap-3 px-5 overflow-x-auto snap-x scrollbar-hide pb-2">
          {deals.map(deal => <DealCard key={deal.id} deal={deal} />)}
        </div>
      </div>

      {/* Trending Near You */}
      <div className="px-5">
        <h2 className="font-serif text-2xl text-gs-brown mb-3">Trending Near You</h2>
        <div className="flex gap-2 overflow-x-auto scrollbar-hide mb-4 pb-1">
          {trendingCategories.map((cat, i) => (
            <button key={cat} className={`flex-shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold ${i === 0 ? 'bg-gs-brown text-white' : 'bg-gs-card text-gs-gray'}`}>{cat}</button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {recipes.map(recipe => (
            <motion.button key={recipe.id} whileTap={{ scale: 0.97 }} onClick={() => navigate(`/recipe/${recipe.id}`)} className="bg-white rounded-3xl overflow-hidden shadow-sm text-left">
              <img src={recipe.image} alt={recipe.name} className="w-full h-28 object-cover" />
              <div className="p-3">
                <p className="text-xs font-semibold text-gs-brown leading-tight">{recipe.name}</p>
                <p className="text-[10px] text-gs-gray mt-1">{recipe.cookTime} · {recipe.calories} cal</p>
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      <BottomNav activeTab="discover" />
    </motion.div>
  )
}
