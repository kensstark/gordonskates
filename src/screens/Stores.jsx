import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MapPin, Star, Sparkles, X } from 'lucide-react'
import StatusBar from '../components/StatusBar'
import BottomNav from '../components/BottomNav'
import DealCard from '../components/DealCard'
import { deals, stores, shoppingList } from '../services/db'
import { optimiseTrip } from '../services/gordonAI'

const dealCategories = ['All', 'Protein', 'Carbs', 'Dairy', 'Snacks', 'Produce']

export default function Stores() {
  const [category, setCategory] = useState('All')
  const [tripSheet, setTripSheet] = useState(null)
  const [loadingTrip, setLoadingTrip] = useState(false)

  const handlePlanTrip = async () => {
    setLoadingTrip(true)
    const result = await optimiseTrip(shoppingList)
    setLoadingTrip(false)
    setTripSheet(result)
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-cream pb-32"
    >
      <StatusBar />

      {/* Header */}
      <div className="flex items-center gap-2 px-5 mb-5">
        <h1 className="font-serif text-3xl text-gs-brown">Stores</h1>
        <div className="flex items-center gap-1 ml-1 text-gs-gray">
          <MapPin size={14} />
          <span className="text-sm">Bangsar, KL</span>
        </div>
      </div>

      {/* Budget tracker */}
      <div className="px-5 mb-6">
        <div className="bg-cream-dark rounded-3xl p-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-semibold text-gs-brown">Weekly Budget</p>
            <p className="text-xs text-gs-gray">RM200 target</p>
          </div>
          <div className="flex items-end gap-2 mb-2">
            <span className="text-2xl font-bold text-gs-brown">RM134</span>
            <span className="text-sm text-gs-gray mb-0.5">spent of RM200</span>
          </div>
          <div className="w-full h-2 bg-gs-gray-light rounded-full overflow-hidden mb-2">
            <div className="h-full bg-gs-orange rounded-full" style={{ width: '57%' }} />
          </div>
          <p className="text-xs text-gs-gray">You're on track 💪 Next shop in 4 days</p>
        </div>
      </div>

      {/* Deals We Love */}
      <div className="mb-6">
        <h2 className="font-serif text-2xl text-gs-brown px-5 mb-3">Deals We Love</h2>
        <div className="flex gap-2 px-5 overflow-x-auto scrollbar-hide mb-4 pb-1">
          {dealCategories.map((cat, i) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`flex-shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold ${
                category === cat ? 'bg-gs-brown text-white' : 'bg-gs-card text-gs-gray'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="px-5 space-y-3">
          {deals.map(deal => (
            <div key={deal.id} className="bg-white rounded-3xl shadow-sm p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-base">{deal.storeLogo}</span>
                  <span className="text-xs font-semibold" style={{ color: deal.storeColor }}>{deal.store}</span>
                </div>
                <span className="text-[10px] font-semibold uppercase text-gs-gray bg-cream-dark rounded-full px-2 py-0.5">{deal.expiresIn}</span>
              </div>
              <div className="flex gap-3">
                <img src={deal.image} alt={deal.product} className="w-20 h-20 object-cover rounded-2xl flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-gs-brown mb-1">{deal.product}</p>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-lg font-bold text-gs-orange">RM{deal.dealPrice.toFixed(2)}</span>
                    <span className="text-xs text-gs-gray line-through">RM{deal.originalPrice.toFixed(2)}</span>
                  </div>
                  <span className="block text-[10px] font-semibold text-gs-green bg-gs-green/10 rounded-full px-2 py-0.5 mb-1 inline-block">{deal.relevanceTag}</span>
                  <div>
                    <span className="text-[10px] font-semibold text-gs-orange bg-gs-orange-pale rounded-full px-2 py-0.5">{deal.nutritionScore}</span>
                  </div>
                </div>
              </div>
              <button className="w-full mt-3 bg-gs-brown-mid text-white text-xs font-semibold rounded-full py-2.5">
                Add to list
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Compare stores */}
      <div className="px-5 mb-6">
        <h2 className="font-serif text-2xl text-gs-brown mb-3">Compare Stores Near You</h2>
        <div className="grid grid-cols-2 gap-3">
          {stores.map(store => (
            <motion.div key={store.id} whileTap={{ scale: 0.97 }} className="bg-white rounded-3xl p-4 shadow-sm">
              <div className="text-2xl mb-2">
                {store.name === 'Village Grocer' ? '🟢' : store.name === 'Jaya Grocer' ? '🔴' : '🔵'}
              </div>
              <p className="text-sm font-semibold text-gs-brown">{store.name}</p>
              <p className="text-xs text-gs-gray mb-2">{store.distance} away</p>
              <div className="flex items-center gap-1 mb-1">
                <Star size={11} fill="#D4622A" className="text-gs-orange" />
                <span className="text-xs text-gs-gray">{store.rating}</span>
              </div>
              <span className="text-[10px] font-semibold text-gs-orange bg-gs-orange-pale rounded-full px-2 py-0.5">
                {store.deals} deals
              </span>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Plan My Trip floating button */}
      <div className="fixed bottom-20 inset-x-0 px-5">
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={handlePlanTrip}
          disabled={loadingTrip}
          className="w-full bg-gs-orange text-white font-semibold rounded-full py-4 flex items-center justify-center gap-2 shadow-lg"
        >
          {loadingTrip ? (
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>
              <Sparkles size={16} />
            </motion.div>
          ) : (
            <Sparkles size={16} />
          )}
          {loadingTrip ? 'Planning your trip...' : 'AI: Plan the most efficient grocery trip'}
        </motion.button>
      </div>

      {/* Trip plan bottom sheet */}
      <AnimatePresence>
        {tripSheet && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => setTripSheet(null)}
              className="fixed inset-0 bg-black z-40"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="fixed bottom-0 inset-x-0 bg-white rounded-t-3xl z-50 p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-serif text-xl text-gs-brown">Your Optimised Trip</h3>
                <button onClick={() => setTripSheet(null)} className="p-1.5 bg-cream-dark rounded-full">
                  <X size={16} className="text-gs-brown" />
                </button>
              </div>
              <div className="space-y-3 mb-4">
                {tripSheet.route.map((stop, i) => (
                  <div key={i} className="flex items-center gap-3 bg-cream-dark rounded-2xl px-4 py-3">
                    <div className="w-6 h-6 rounded-full bg-gs-orange text-white text-xs font-bold flex items-center justify-center">{i + 1}</div>
                    <span className="text-sm font-semibold text-gs-brown">{stop}</span>
                  </div>
                ))}
              </div>
              <div className="flex gap-4 bg-gs-card rounded-2xl p-4 mb-4">
                <div className="flex-1 text-center">
                  <p className="text-xs text-gs-gray mb-1">Est. time</p>
                  <p className="text-lg font-bold text-gs-brown">{tripSheet.estimatedTime}</p>
                </div>
                <div className="flex-1 text-center">
                  <p className="text-xs text-gs-gray mb-1">Total cost</p>
                  <p className="text-lg font-bold text-gs-brown">RM{tripSheet.estimatedCost.toFixed(2)}</p>
                </div>
                <div className="flex-1 text-center">
                  <p className="text-xs text-gs-gray mb-1">You save</p>
                  <p className="text-lg font-bold text-gs-green">RM{tripSheet.savings.toFixed(2)}</p>
                </div>
              </div>
              <button className="w-full bg-gs-orange text-white font-semibold rounded-full py-3">
                Start Trip
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <BottomNav activeTab="stores" />
    </motion.div>
  )
}
