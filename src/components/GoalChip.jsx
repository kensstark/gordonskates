import { motion } from 'framer-motion'

export default function GoalChip({ label, icon, selected, onToggle }) {
  return (
    <motion.button
      whileTap={{ scale: 0.96 }}
      onClick={onToggle}
      className={`rounded-2xl border-2 p-4 text-center cursor-pointer w-full transition-all ${
        selected
          ? 'border-gs-orange bg-gs-orange-pale'
          : 'border-gs-card bg-white'
      }`}
    >
      <div className={`text-2xl mb-1`}>{icon}</div>
      <p className={`text-xs font-semibold leading-tight ${selected ? 'text-gs-orange' : 'text-gs-gray'}`}>
        {label}
      </p>
    </motion.button>
  )
}
