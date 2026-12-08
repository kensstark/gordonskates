import { motion } from 'framer-motion'
import { ShoppingCart } from 'lucide-react'

export default function DealCard({ deal }) {
  const discount = Math.round(((deal.originalPrice - deal.dealPrice) / deal.originalPrice) * 100)

  return (
    <motion.div
      whileTap={{ scale: 0.97 }}
      className="bg-white rounded-3xl shadow-sm p-4 flex-shrink-0 w-[200px] snap-start"
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1">
          <span className="text-base">{deal.storeLogo}</span>
          <span className="text-xs font-semibold" style={{ color: deal.storeColor }}>{deal.store}</span>
        </div>
        <span className="text-[10px] font-semibold uppercase text-gs-gray bg-cream-dark rounded-full px-2 py-0.5">
          {deal.expiresIn}
        </span>
      </div>

      <img
        src={deal.image}
        alt={deal.product}
        className="w-full h-28 object-cover rounded-2xl mb-3"
      />

      <p className="text-xs font-semibold text-gs-brown mb-2 leading-tight">{deal.product}</p>

      <div className="flex items-center gap-2 mb-2">
        <span className="text-lg font-bold text-gs-orange">RM{deal.dealPrice.toFixed(2)}</span>
        <span className="text-xs text-gs-gray line-through">RM{deal.originalPrice.toFixed(2)}</span>
        <span className="text-[10px] font-bold text-white bg-gs-green rounded-full px-1.5 py-0.5">{discount}% off</span>
      </div>

      <span className="inline-block text-[10px] font-semibold text-gs-green bg-gs-green/10 rounded-full px-2 py-0.5 mb-1">
        {deal.relevanceTag}
      </span>
      <div className="mb-3">
        <span className="inline-block text-[10px] font-semibold text-gs-orange bg-gs-orange-pale rounded-full px-2 py-0.5">
          {deal.nutritionScore}
        </span>
      </div>

      <button className="w-full bg-gs-brown-mid text-white text-xs font-semibold rounded-full py-2 flex items-center justify-center gap-1">
        <ShoppingCart size={12} />
        Add to list
      </button>
    </motion.div>
  )
}
