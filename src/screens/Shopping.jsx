import { useCallback, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { Button, EmptyState, ErrorBanner, Header, Spinner, inputClass } from '../components/ui'
import { addShopping, clearCheckedShopping, listShopping, setShoppingChecked } from '../services/api'

export default function Shopping() {
  const [items, setItems] = useState(null)
  const [name, setName] = useState('')
  const [error, setError] = useState(null)

  const load = useCallback(() => {
    listShopping().then(setItems).catch((e) => setError(e.message))
  }, [])
  useEffect(() => {
    let cancelled = false
    listShopping().then((rows) => { if (!cancelled) setItems(rows) }).catch((e) => { if (!cancelled) setError(e.message) })
    return () => { cancelled = true }
  }, [])

  const add = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    try { const rows = await addShopping([{ name: name.trim().slice(0, 80) }]); setItems((p) => [...p, ...rows]); setName('') } catch (err) { setError(err.message) }
  }
  const toggle = async (item) => {
    setItems((p) => p.map((i) => (i.id === item.id ? { ...i, checked: !i.checked } : i)))
    try { await setShoppingChecked(item.id, !item.checked) } catch (err) { setError(err.message); load() }
  }
  const clear = async () => {
    try { await clearCheckedShopping(); setItems((p) => p.filter((i) => !i.checked)) } catch (err) { setError(err.message) }
  }

  return (
    <main className="pb-10">
      <Header title="Shopping list" />
      <div className="space-y-4 px-5">
        <ErrorBanner error={error} />
        <form onSubmit={add} className="flex gap-2">
          <label htmlFor="new-item" className="sr-only">Add an item</label>
          <input id="new-item" className={inputClass} placeholder="Add an item" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
          <Button type="submit" variant="dark" className="px-4" aria-label="Add"><Plus size={18} /></Button>
        </form>
        {items === null ? <Spinner /> : items.length === 0 ? (
          <EmptyState icon="🛒" title="Nothing to buy" body="Missing ingredients from recipes land here." />
        ) : (<>
          <ul className="space-y-2">
            {items.map((i) => (
              <li key={i.id}>
                <label className="flex items-center gap-3 rounded-2xl bg-white p-3">
                  <input type="checkbox" className="h-5 w-5 accent-gs-green" checked={i.checked} onChange={() => toggle(i)} />
                  <span className={`flex-1 ${i.checked ? 'text-gs-gray line-through' : ''}`}>{i.name}</span>
                  {i.for_recipe && <span className="max-w-[40%] truncate text-xs text-gs-gray">{i.for_recipe}</span>}
                </label>
              </li>
            ))}
          </ul>
          {items.some((i) => i.checked) && <Button variant="ghost" className="w-full" onClick={clear}>Clear ticked items</Button>}
        </>)}
      </div>
    </main>
  )
}
