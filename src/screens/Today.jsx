import { useNavigate } from 'react-router-dom'
import { ChevronRight, Plus, Trash2, User } from 'lucide-react'
import BottomNav from '../components/BottomNav'
import { Ring } from '../components/ui'
import { useData } from '../context/DataContext'
import { MEALS, sumLogs } from '../lib/totals'
import { expiryStatus } from '../lib/pantry'

export default function Today() {
  const navigate = useNavigate()
  const { profile, logs, pantry, removeLog } = useData()
  const totals = sumLogs(logs)
  const remaining = Math.round((profile.calorie_target ?? 0) - totals.kcal)
  const now = new Date()
  const dateStr = now.toLocaleDateString('en-MY', { weekday: 'long', day: 'numeric', month: 'long' })
  const useSoon = pantry
    .map((p) => ({ ...p, status: expiryStatus(p.expires_on) }))
    .filter((p) => p.status && p.status.level !== 'ok')
    .sort((a, b) => a.status.days - b.status.days)

  return (
    <main className="pb-28">
      <header className="pt-safe flex items-start justify-between px-5 pb-4">
        <div>
          <p className="text-sm text-gs-gray">{dateStr}</p>
          <h1 className="font-serif text-3xl">{profile.display_name ? `Hi, ${profile.display_name}` : 'Today'}</h1>
        </div>
        <button onClick={() => navigate('/account')} aria-label="Account" className="rounded-full bg-gs-card p-2.5"><User size={18} /></button>
      </header>

      <section aria-labelledby="summary" className="mx-5 rounded-3xl bg-white p-5 shadow-sm">
        <h2 id="summary" className="sr-only">Today's nutrition</h2>
        <div className="mb-4 flex items-baseline justify-between">
          <div>
            <p className="text-3xl font-semibold">{Math.max(remaining, 0)}</p>
            <p className="text-xs text-gs-gray">{remaining >= 0 ? 'kcal left today' : `${-remaining} kcal over target`}</p>
          </div>
          <p className="text-sm text-gs-gray">{Math.round(totals.kcal)} / {profile.calorie_target} kcal</p>
        </div>
        <div className="flex justify-between">
          <Ring label="Calories" value={totals.kcal} target={profile.calorie_target} color="#D4622A" />
          <Ring label="Protein" value={totals.protein} target={profile.protein_target_g} unit="g" color="#2D5016" />
          <Ring label="Carbs" value={totals.carbs} target={profile.carbs_target_g} unit="g" color="#B9822F" />
          <Ring label="Fat" value={totals.fat} target={profile.fat_target_g} unit="g" color="#3D1F12" />
        </div>
      </section>

      {useSoon.length > 0 && (
        <section className="mx-5 mt-4 rounded-3xl bg-gs-orange-pale p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Use soon</h2>
            <button onClick={() => navigate('/recipes')} className="flex items-center text-sm font-semibold text-gs-orange">Recipe ideas <ChevronRight size={16} /></button>
          </div>
          <p className="mt-1 text-sm">{useSoon.slice(0, 5).map((p) => `${p.name} (${p.status.label.toLowerCase()})`).join(', ')}</p>
        </section>
      )}

      <section className="mt-6 space-y-3 px-5" aria-label="Meals">
        {MEALS.map((m) => {
          const items = logs.filter((l) => l.meal === m.id)
          const kcal = Math.round(items.reduce((s, l) => s + Number(l.kcal), 0))
          return (
            <div key={m.id} className="rounded-3xl bg-gs-card p-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">{m.label}{kcal > 0 && <span className="ml-2 text-sm font-normal text-gs-gray">{kcal} kcal</span>}</h2>
                <button onClick={() => navigate(`/log?meal=${m.id}`)} aria-label={`Add food to ${m.label}`} className="rounded-full bg-white p-2"><Plus size={16} /></button>
              </div>
              {items.length > 0 && (
                <ul className="mt-2 divide-y divide-cream-dark">
                  {items.map((l) => (
                    <li key={l.id} className="flex items-center gap-2 py-2 text-sm">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{l.food_name}</p>
                        <p className="text-xs text-gs-gray">{Math.round(l.grams)} g · {Math.round(l.protein_g)} g protein</p>
                      </div>
                      <span className="font-medium">{Math.round(l.kcal)}</span>
                      <button onClick={() => removeLog(l.id)} aria-label={`Remove ${l.food_name}`} className="p-1.5 text-gs-gray"><Trash2 size={15} /></button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        })}
      </section>
      <p className="mt-6 px-5 text-center text-[11px] text-gs-gray">
        Nutrition data: USDA FoodData Central and Open Food Facts (ODbL). Values are estimates.
      </p>
      <BottomNav />
    </main>
  )
}
