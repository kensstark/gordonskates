import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronLeft, ShoppingCart } from 'lucide-react'
import { deals } from '../services/db'

export default function DealDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const deal = deals.find(d => d.id === Number(id)) || deals[0]
  const discount = Math.round(((deal.originalPrice - deal.dealPrice) / deal.originalPrice) * 100)

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="min-h-screen bg-cream pb-24">
      <div className="relative">
        <img src={deal.image} alt={deal.product} className="w-full h-56 object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
        <button onClick={() => navigate(-1)} className="absolute top-12 left-4 w-10 h-10 bg-white rounded-full flex items-center justify-center shadow">
          <ChevronLeft size={20} className="text-gs-brown" />
        </button>
      </div>

      <div className="px-5 mt-4 space-y-4">
        <div className="flex items-center gap-2">
          <span className="text-xl">{deal.storeLogo}</span>
          <span className="text-sm font-semibold" style={{ color: deal.storeColor }}>{deal.store}</span>
          <span className="ml-auto text-[10px] font-semibold uppercase text-gs-gray bg-cream-dark rounded-full px-2 py-0.5">{deal.expiresIn}</span>
        </div>

        <h1 className="font-serif text-2xl text-gs-brown">{deal.product}</h1>

        <div className="flex items-center gap-3">
          <span className="text-3xl font-bold text-gs-orange">${deal.dealPrice.toFixed(2)}</span>
          <span className="text-base text-gs-gray line-through">${deal.originalPrice.toFixed(2)}</span>
          <span className="bg-gs-green text-white text-xs font-bold rounded-full px-2 py-1">{discount}% off</span>
        </div>

        <div className="bg-gs-card rounded-3xl p-4 space-y-3">
          <p className="text-xs font-semibold text-gs-gray uppercase tracking-wide">Why Gordon picked this</p>
          <div className="flex items-center gap-2">
            <span className="text-base">✨</span>
            <span className="text-sm text-gs-brown">{deal.relevanceTag}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-base">💪</span>
            <span className="text-sm text-gs-brown">{deal.nutritionScore} — matches your goals</span>
          </div>
        </div>

        <motion.button whileTap={{ scale: 0.97 }} className="w-full bg-gs-brown-mid text-white font-semibold rounded-full py-4 flex items-center justify-center gap-2">
          <ShoppingCart size={18} />
          Add to Shopping List
        </motion.button>
        <button className="w-full border-2 border-gs-card text-gs-brown font-semibold rounded-full py-3">
          Get Directions to {deal.store}
        </button>
      </div>
    </motion.div>
  )
}
