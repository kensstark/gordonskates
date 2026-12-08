import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Check, ChevronLeft, Circle, Clock } from 'lucide-react'
import { Button, ErrorBanner, Segmented } from '../components/ui'
import { useData } from '../context/DataContext'
import { getRecipe } from '../data/recipes'
import { matchRecipe } from '../lib/pantry'
import { MEALS, mealForHour } from '../lib/totals'
import { addShopping } from '../services/api'

export default function RecipeDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { pantry, addLog } = useData()
  const recipe = getRecipe(id)
  const match = useMemo(() => (recipe ? matchRecipe(recipe, pantry) : null), [recipe, pantry])
  const [done, setDone] = useState([])
  const [meal, setMeal] = useState(mealForHour(new Date().getHours()))
  const [status, setStatus] = useState({})
  const [error, setError] = useState(null)

  if (!recipe) {
    return <main className="pt-safe p-5"><p>Recipe not found.</p><Button className="mt-4" onClick={() => navigate('/recipes')}>Back to recipes</Button></main>
  }

  const run = async (key, fn) => {
    setError(null); setStatus((s) => ({ ...s, [key]: 'busy' }))
    try { await fn(); setStatus((s) => ({ ...s, [key]: 'done' })) } catch (e) { setError(e.message); setStatus((s) => ({ ...s, [key]: null })) }
  }

  const e = recipe.estimate
  return (
    <main className="pb-12">
      <div className="relative">
        <img src={recipe.image} alt="" className="h-60 w-full object-cover" />
        <button onClick={() => navigate(-1)} aria-label="Back" className="pt-safe absolute left-4 top-0 mt-2 flex h-10 w-10 items-center justify-center rounded-full bg-white shadow">
          <ChevronLeft size={20} />
        </button>
      </div>
      <div className="mt-4 space-y-5 px-5">
        <div>
          <h1 className="font-serif text-3xl leading-tight">{recipe.name}</h1>
          <p className="mt-1 flex items-center gap-1 text-sm text-gs-gray"><Clock size={14} aria-hidden /> {recipe.cookTimeMin} min · {recipe.difficulty} · serves {recipe.servings}</p>
        </div>
        <ErrorBanner error={error} />

        <section className="rounded-3xl bg-gs-card p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-semibold">In your kitchen</h2>
            <span className="text-lg font-bold text-gs-green">{match.percent}%</span>
          </div>
          <ul className="space-y-1.5 text-sm">
            {recipe.ingredients.map((ing) => {
              const have = match.have.includes(ing.name)
              const staple = !have && !match.missing.includes(ing.name)
              return (
                <li key={ing.name} className="flex items-center gap-2">
                  {have || staple ? <Check size={16} className="text-gs-green" aria-label="have" /> : <Circle size={16} className="text-gs-orange" aria-label="need" />}
                  <span className={have || staple ? '' : 'text-gs-gray'}>{ing.quantity} {ing.unit} {ing.name}</span>
                  {staple && <span className="text-[11px] text-gs-gray">(staple)</span>}
                </li>
              )
            })}
          </ul>
          {match.missing.length > 0 && (
            <Button variant="secondary" className="mt-3 w-full bg-white" disabled={status.shop === 'done'} loading={status.shop === 'busy'}
              onClick={() => run('shop', () => addShopping(match.missing.map((name) => ({ name, for_recipe: recipe.name }))))}>
              {status.shop === 'done' ? 'Added to shopping list' : `Add ${match.missing.length} missing to shopping list`}
            </Button>
          )}
        </section>

        <section>
          <h2 className="mb-2 font-semibold">Steps</h2>
          <ol className="space-y-2">
            {recipe.steps.map((s, i) => (
              <li key={i}>
                <label className="flex items-start gap-3 rounded-2xl bg-white p-3 text-sm">
                  <input type="checkbox" className="mt-0.5 h-5 w-5 accent-gs-green" checked={done.includes(i)}
                    onChange={() => setDone((d) => (d.includes(i) ? d.filter((x) => x !== i) : [...d, i]))} />
                  <span className={done.includes(i) ? 'text-gs-gray line-through' : ''}><span className="font-semibold">{i + 1}.</span> {s}</span>
                </label>
              </li>
            ))}
          </ol>
        </section>

        <section className="rounded-3xl bg-white p-4 shadow-sm">
          <h2 className="font-semibold">Nutrition per serving (estimate)</h2>
          <dl className="mt-2 grid grid-cols-4 gap-2 text-center">
            {[['kcal', e.kcal], ['Protein', `${e.protein} g`], ['Carbs', `${e.carbs} g`], ['Fat', `${e.fat} g`]].map(([k, v]) => (
              <div key={k}><dt className="text-[11px] text-gs-gray">{k}</dt><dd className="font-semibold">{v}</dd></div>
            ))}
          </dl>
          <div className="mt-4 space-y-3">
            <Segmented label="Meal" value={meal} onChange={setMeal} options={MEALS.map((m) => ({ value: m.id, label: m.label }))} />
            <Button className="w-full" disabled={status.log === 'done'} loading={status.log === 'busy'}
              onClick={() => run('log', () => addLog({ meal, food_name: recipe.name, source: 'recipe', source_id: recipe.id, grams: recipe.ingredients.reduce((s, i) => s + (i.unit === 'g' || i.unit === 'ml' ? Number(i.quantity) || 0 : 0), 0) / (recipe.servings || 1) || 300, kcal: e.kcal, protein_g: e.protein, carbs_g: e.carbs, fat_g: e.fat }))}>
              {status.log === 'done' ? 'Logged' : 'I ate this'}
            </Button>
          </div>
        </section>
      </div>
    </main>
  )
}
