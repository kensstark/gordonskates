import { useState } from 'react'
import { motion } from 'framer-motion'
import { Search, SlidersHorizontal, Navigation, ShoppingBag } from 'lucide-react'
import StatusBar from '../components/StatusBar'
import BottomNav from '../components/BottomNav'
import RecipeCard from '../components/RecipeCard'
import { recipes, shoppingList } from '../services/db'

const collections = ['All', 'Uni Meal Prep', 'High Protein', '+ Collection']

export default function Recipes() {
  const [tab, setTab] = useState('recipes')

  const total = shoppingList.reduce((acc, store) =>
    acc + store.items.reduce((s, i) => s + (i.checked ? 0 : i.price), 0), 0
  )

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-cream pb-24"
    >
      <StatusBar />

      {/* Header */}
      <div className="px-5 mb-5">
        <div className="flex items-center justify-between mb-1">
          <h1 className="font-serif text-3xl text-gs-brown">Cookbook</h1>
        </div>
        <p className="text-gs-gray text-sm">Your recipes & shopping list</p>
      </div>

      {/* Segmented Control */}
      <div className="px-5 mb-5">
        <div className="flex bg-cream-dark rounded-full p-1">
          {['recipes', 'shopping'].map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2.5 rounded-full text-sm font-semibold transition-all ${
                tab === t ? 'bg-white text-gs-brown shadow-sm' : 'text-gs-gray'
              }`}
            >
              {t === 'recipes' ? 'Recipes' : 'Shopping List'}
            </button>
          ))}
        </div>
      </div>

      {tab === 'recipes' ? (
        <div className="px-5 space-y-4">
          {/* Collection chips */}
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
            {collections.map((c, i) => (
              <button key={c} className={`flex-shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold ${
                i === 0 ? 'bg-gs-brown text-white' : 'bg-gs-card text-gs-gray'
              }`}>
                {c}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="flex items-center gap-3 bg-cream-dark rounded-2xl px-4 py-3">
            <Search size={16} className="text-gs-gray flex-shrink-0" />
            <input placeholder="Search recipes..." className="flex-1 bg-transparent outline-none text-sm text-gs-brown placeholder-gs-gray" />
            <SlidersHorizontal size={16} className="text-gs-gray flex-shrink-0" />
          </div>

          {/* Recipe list */}
          <div className="space-y-3">
            {recipes.map(recipe => (
              <RecipeCard key={recipe.id} recipe={recipe} showMenu />
            ))}
          </div>
        </div>
      ) : (
        <div className="px-5">
          {shoppingList.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <ShoppingBag size={48} className="text-gs-gray-light" />
              <p className="text-gs-gray text-sm text-center">Add ingredients and we'll find the best deals</p>
              <button className="bg-gs-brown-mid text-white font-semibold rounded-full px-6 py-3 text-sm">
                Find Best Deals
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {shoppingList.map(storeGroup => {
                const groupTotal = storeGroup.items.reduce((s, i) => s + i.price, 0)
                const unchecked = storeGroup.items.filter(i => !i.checked).length
                return (
                  <div key={storeGroup.store}>
                    <div
                      className="flex items-center justify-between py-2 mb-2 border-l-4 pl-3"
                      style={{ borderColor: storeGroup.storeColor }}
                    >
                      <div>
                        <p className="text-sm font-semibold text-gs-brown">{storeGroup.store}</p>
                        <p className="text-xs text-gs-gray">{unchecked} items · RM{groupTotal.toFixed(2)}</p>
                      </div>
                      <button className="flex items-center gap-1 text-xs text-gs-orange font-semibold">
                        <Navigation size={12} />
                        Directions
                      </button>
                    </div>
                    <div className="space-y-2">
                      {storeGroup.items.map(item => (
                        <div key={item.id} className="flex items-center gap-3 bg-cream-dark rounded-2xl px-4 py-3">
                          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                            item.checked ? 'border-gs-green bg-gs-green' : 'border-gs-gray-light'
                          }`}>
                            {item.checked && <span className="text-white text-[10px]">✓</span>}
                          </div>
                          <div className="flex-1">
                            <p className={`text-sm font-semibold ${item.checked ? 'line-through text-gs-gray' : 'text-gs-brown'}`}>{item.name}</p>
                            <p className="text-xs text-gs-gray">For: {item.forRecipe}</p>
                          </div>
                          <span className="text-sm font-semibold text-gs-brown">RM{item.price.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}

              {/* Bottom summary */}
              <div className="bg-gs-card rounded-3xl p-4 flex items-center justify-between mt-4">
                <div>
                  <p className="text-xs text-gs-gray">Total across all stores</p>
                  <p className="text-xl font-bold text-gs-brown">RM{total.toFixed(2)}</p>
                </div>
                <button className="bg-gs-orange text-white text-sm font-semibold rounded-full px-4 py-2 flex items-center gap-1">
                  ✨ Optimise trip
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <BottomNav activeTab="recipes" />
    </motion.div>
  )
}
