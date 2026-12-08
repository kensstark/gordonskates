import { useNavigate } from 'react-router-dom'
import { Home, BookOpen, Plus, Sparkles, Store } from 'lucide-react'
import { motion } from 'framer-motion'

const tabs = [
  { id: 'discover', label: 'Discover', icon: Home, path: '/home' },
  { id: 'recipes', label: 'Recipes', icon: BookOpen, path: '/recipes' },
  { id: 'add', label: '', icon: Plus, path: '/add' },
  { id: 'ask', label: 'Ask', icon: Sparkles, path: '/ask' },
  { id: 'stores', label: 'Stores', icon: Store, path: '/stores' },
]

export default function BottomNav({ activeTab }) {
  const navigate = useNavigate()

  return (
    <div className="fixed bottom-0 inset-x-0 bg-white border-t border-cream-dark flex justify-around items-center h-20 pb-4 z-50">
      {tabs.map((tab) => {
        const Icon = tab.icon
        const isActive = activeTab === tab.id
        const isAdd = tab.id === 'add'

        if (isAdd) {
          return (
            <motion.button
              key={tab.id}
              whileTap={{ scale: 0.9 }}
              onClick={() => navigate(tab.path)}
              className="flex items-center justify-center w-12 h-12 rounded-full bg-gs-orange shadow-lg -mt-4"
            >
              <Icon size={24} className="text-white" />
            </motion.button>
          )
        }

        return (
          <motion.button
            key={tab.id}
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate(tab.path)}
            className="flex flex-col items-center gap-0.5 pt-2"
          >
            <Icon size={20} className={isActive ? 'text-gs-orange' : 'text-gs-gray'} />
            <span className={`text-[10px] font-medium ${isActive ? 'text-gs-orange' : 'text-gs-gray'}`}>
              {tab.label}
            </span>
          </motion.button>
        )
      })}
    </div>
  )
}
