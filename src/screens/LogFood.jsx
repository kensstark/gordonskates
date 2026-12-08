import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Barcode, PenLine, Search } from 'lucide-react'
import { Button, EmptyState, ErrorBanner, Field, Header, Segmented, Sheet, Spinner, inputClass } from '../components/ui'
import { useData } from '../context/DataContext'
import { lookupBarcode, searchFoods } from '../services/api'
import { MEALS, mealForHour } from '../lib/totals'
import { nutrientsFor } from '../../supabase/functions/_shared/foodNormalize.js'

const SOURCE_LABEL = { usda: 'USDA', off: 'Open Food Facts' }

export default function LogFood() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { addLog } = useData()
  const [meal, setMeal] = useState(params.get('meal') ?? mealForHour(new Date().getHours()))
  const [mode, setMode] = useState('search')
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [picked, setPicked] = useState(null)

  const runSearch = async (e) => {
    e?.preventDefault()
    if (query.trim().length < 2) return
    setLoading(true); setError(null)
    try { setResults(await searchFoods(query)) } catch (err) { setError(err.message) } finally { setLoading(false) }
  }

  const runBarcode = async (e) => {
    e.preventDefault()
    const code = query.replace(/\D/g, '')
    if (!/^[0-9]{6,14}$/.test(code)) { setError('Enter the 8 to 13 digits under the barcode.'); return }
    setLoading(true); setError(null)
    try {
      const food = await lookupBarcode(code)
      if (food) setPicked(food)
      else setError('We could not find that product. Try searching by name, or add it yourself.')
    } catch (err) { setError(err.message) } finally { setLoading(false) }
  }

  const save = async (entry) => {
    await addLog({ ...entry, meal })
    navigate('/today')
  }

  return (
    <main className="pb-10">
      <Header title="Log food" />
      <div className="space-y-4 px-5">
        <Field label="Meal">
          {() => <Segmented label="Meal" value={meal} onChange={setMeal} options={MEALS.map((m) => ({ value: m.id, label: m.label }))} />}
        </Field>
        <div className="flex gap-2">
          {[['search', Search, 'Search'], ['barcode', Barcode, 'Barcode'], ['custom', PenLine, 'Add your own']].map(([id, Icon, label]) => (
            <button key={id} onClick={() => { setMode(id); setError(null); setQuery('') }} aria-pressed={mode === id}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-2xl py-2.5 text-sm font-semibold ${mode === id ? 'bg-gs-brown text-white' : 'bg-gs-card'}`}>
              <Icon size={16} aria-hidden /> {label}
            </button>
          ))}
        </div>

        <ErrorBanner error={error} />

        {mode === 'search' && (
          <form onSubmit={runSearch} role="search" className="flex gap-2">
            <label htmlFor="food-q" className="sr-only">Search foods</label>
            <input id="food-q" type="search" enterKeyHint="search" className={inputClass} placeholder="e.g. nasi lemak, banana, Milo"
              value={query} onChange={(e) => setQuery(e.target.value)} maxLength={60} />
            <Button type="submit" variant="dark" className="px-4" aria-label="Search"><Search size={18} /></Button>
          </form>
        )}
        {mode === 'barcode' && (
          <form onSubmit={runBarcode} className="flex gap-2">
            <label htmlFor="bc" className="sr-only">Barcode number</label>
            <input id="bc" inputMode="numeric" className={inputClass} placeholder="Barcode digits, e.g. 9556001..." value={query}
              onChange={(e) => setQuery(e.target.value.replace(/\D/g, ''))} maxLength={14} />
            <Button type="submit" variant="dark" className="px-4">Find</Button>
          </form>
        )}
        {mode === 'custom' && <CustomFood onSave={save} />}

        {loading && <Spinner label="Searching" />}
        {mode === 'search' && !loading && results?.length === 0 && (
          <EmptyState icon="🔎" title="No matches" body="Try a simpler name, like 'chicken rice' instead of a brand, or add it yourself." />
        )}
        {mode === 'search' && !loading && results?.length > 0 && (
          <ul className="divide-y divide-cream-dark rounded-3xl bg-white">
            {results.map((f) => (
              <li key={f.id}>
                <button onClick={() => setPicked(f)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{f.name}</p>
                    <p className="truncate text-xs text-gs-gray">{[f.brand, SOURCE_LABEL[f.source]].filter(Boolean).join(' · ')}</p>
                  </div>
                  <span className="text-right text-xs text-gs-gray"><span className="block text-sm font-semibold text-gs-brown">{Math.round(f.per100g.kcal)}</span>kcal/100 g</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <PortionSheet food={picked} onClose={() => setPicked(null)} onSave={save} />
    </main>
  )
}

function PortionSheet({ food, onClose, onSave }) {
  const [grams, setGrams] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const g = Number(grams) || food?.servings?.[0]?.grams || 100
  const n = food ? nutrientsFor(food, g) : null

  const add = async () => {
    if (!(g > 0 && g <= 5000)) { setError('Enter an amount between 1 and 5000 g.'); return }
    setBusy(true); setError(null)
    try {
      await onSave({
        food_name: food.name.slice(0, 160), brand: food.brand?.slice(0, 120) ?? null, source: food.source, source_id: food.sourceId,
        grams: g, kcal: n.kcal, protein_g: n.protein, carbs_g: n.carbs, fat_g: n.fat,
        fiber_g: n.fiber, sugar_g: n.sugar, sodium_mg: n.sodiumMg,
      })
      setGrams('')
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  return (
    <Sheet open={!!food} onClose={() => { setGrams(''); setError(null); onClose() }} title="How much?">
      {food && (
        <div className="space-y-4">
          <div>
            <p className="font-semibold">{food.name}</p>
            {food.brand && <p className="text-sm text-gs-gray">{food.brand}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            {food.servings.map((s) => (
              <button key={s.label} type="button" onClick={() => setGrams(String(s.grams))}
                aria-pressed={g === s.grams}
                className={`rounded-full px-3 py-1.5 text-sm font-medium ${g === s.grams ? 'bg-gs-brown text-white' : 'bg-gs-card'}`}>
                {s.label}
              </button>
            ))}
          </div>
          <Field label="Amount (grams)" error={error}>
            {(a) => <input {...a} type="number" inputMode="decimal" min={1} max={5000} className={inputClass} value={grams} placeholder={String(g)} onChange={(e) => setGrams(e.target.value)} />}
          </Field>
          <dl className="grid grid-cols-4 gap-2 rounded-2xl bg-white p-3 text-center">
            {[['kcal', n.kcal], ['Protein', `${n.protein} g`], ['Carbs', `${n.carbs} g`], ['Fat', `${n.fat} g`]].map(([k, v]) => (
              <div key={k}><dt className="text-[11px] text-gs-gray">{k}</dt><dd className="font-semibold">{v}</dd></div>
            ))}
          </dl>
          <Button onClick={add} loading={busy} className="w-full">Add to log</Button>
        </div>
      )}
    </Sheet>
  )
}

function CustomFood({ onSave }) {
  const [f, setF] = useState({ name: '', grams: '', kcal: '', protein: '', carbs: '', fat: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    if (!f.name.trim() || !(Number(f.kcal) >= 0) || f.kcal === '') { setError('Add a name and the calories.'); return }
    setBusy(true); setError(null)
    try {
      await onSave({
        food_name: f.name.trim().slice(0, 160), source: 'custom', grams: Number(f.grams) || 100,
        kcal: Number(f.kcal), protein_g: Number(f.protein) || 0, carbs_g: Number(f.carbs) || 0, fat_g: Number(f.fat) || 0,
      })
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <ErrorBanner error={error} />
      <Field label="Food">{(a) => <input {...a} className={inputClass} value={f.name} onChange={set('name')} maxLength={160} />}</Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Amount (g)">{(a) => <input {...a} type="number" inputMode="decimal" className={inputClass} value={f.grams} onChange={set('grams')} />}</Field>
        <Field label="Calories (kcal)">{(a) => <input {...a} type="number" inputMode="decimal" className={inputClass} value={f.kcal} onChange={set('kcal')} />}</Field>
        <Field label="Protein (g)">{(a) => <input {...a} type="number" inputMode="decimal" className={inputClass} value={f.protein} onChange={set('protein')} />}</Field>
        <Field label="Carbs (g)">{(a) => <input {...a} type="number" inputMode="decimal" className={inputClass} value={f.carbs} onChange={set('carbs')} />}</Field>
        <Field label="Fat (g)">{(a) => <input {...a} type="number" inputMode="decimal" className={inputClass} value={f.fat} onChange={set('fat')} />}</Field>
      </div>
      <Button type="submit" loading={busy} className="w-full">Add to log</Button>
    </form>
  )
}
