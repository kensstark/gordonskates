import { NavLink, useNavigate } from 'react-router-dom'
import { BookOpen, Home, Plus, Refrigerator, Sparkles } from 'lucide-react'

const tabs = [
  { label: 'Today', icon: Home, to: '/today' },
  { label: 'Pantry', icon: Refrigerator, to: '/pantry' },
  null,
  { label: 'Recipes', icon: BookOpen, to: '/recipes' },
  { label: 'Ask', icon: Sparkles, to: '/ask' },
]

export default function BottomNav() {
  const navigate = useNavigate()
  return (
    <nav aria-label="Main" className="pb-safe fixed inset-x-0 bottom-0 z-50 mx-auto max-w-[480px] border-t border-cream-dark bg-white/95 backdrop-blur">
      <ul className="flex h-16 items-center justify-around">
        {tabs.map((t) => t === null ? (
          <li key="log">
            <button onClick={() => navigate('/log')} aria-label="Log food"
              className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-gs-orange text-white shadow-lg">
              <Plus size={26} />
            </button>
          </li>
        ) : (
          <li key={t.to}>
            <NavLink to={t.to} className={({ isActive }) => `flex min-w-14 flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium ${isActive ? 'text-gs-orange' : 'text-gs-gray'}`}>
              <t.icon size={22} aria-hidden />
              {t.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
