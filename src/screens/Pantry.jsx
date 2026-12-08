import { useRef, useState } from 'react'
import { Camera, Plus } from 'lucide-react'
import BottomNav from '../components/BottomNav'
import { Button, Chip, EmptyState, ErrorBanner, Field, Header, Segmented, Sheet, inputClass } from '../components/ui'
import { useData } from '../context/DataContext'
import { useAuth } from '../context/AuthContext'
import { expiryStatus } from '../lib/pantry'
import { fileToJpegBase64 } from '../lib/image'
import { scanPhoto } from '../services/api'

const CATEGORIES = ['Protein', 'Vegetables', 'Fruit', 'Carbs', 'Dairy', 'Fats', 'Flavour', 'Other']
const CAT_ICON = { Protein: '🍗', Vegetables: '🥬', Fruit: '🍌', Carbs: '🌾', Dairy: '🥛', Fats: '🫒', Flavour: '🧄', Other: '🧺' }
const LOCATIONS = [{ value: 'fridge', label: 'Fridge' }, { value: 'freezer', label: 'Freezer' }, { value: 'pantry', label: 'Pantry' }]
const BADGE = { expired: 'bg-red-100 text-red-800', today: 'bg-red-100 text-red-800', soon: 'bg-gs-orange-pale text-gs-brown', ok: 'bg-cream-dark text-gs-gray' }

export default function Pantry() {
  const { pantry, addPantry, updatePantry, removePantry } = useData()
  const { isLocalMode } = useAuth()
  const [location, setLocation] = useState('fridge')
  const [editing, setEditing] = useState(null) // item or {} for new
  const [scan, setScan] = useState({ status: 'idle', items: [], selected: [] })
  const [error, setError] = useState(null)
  const fileRef = useRef(null)

  const items = pantry.filter((p) => p.location === location)

  const onPhoto = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError(null)
    setScan({ status: 'scanning', items: [], selected: [] })
    try {
      const { image, mimeType } = await fileToJpegBase64(file)
      const found = await scanPhoto({ image, mimeType, location })
      if (found.length === 0) { setScan({ status: 'idle', items: [], selected: [] }); setError('Gordon could not spot any food in that photo. Try a clearer, closer shot.'); return }
      setScan({ status: 'review', items: found, selected: found.map((_, i) => i) })
    } catch (err) {
      setScan({ status: 'idle', items: [], selected: [] })
      setError(err.message)
    }
  }

  const confirmScan = async () => {
    const chosen = scan.items.filter((_, i) => scan.selected.includes(i))
    try {
      await addPantry(chosen.map((i) => ({ ...i, location, source: 'scan' })))
      setScan({ status: 'idle', items: [], selected: [] })
    } catch (err) { setError(err.message) }
  }

  return (
    <main className="pb-28">
      <Header title="Your kitchen" back={false} subtitle={`${pantry.length} item${pantry.length === 1 ? '' : 's'}`} />
      <div className="space-y-4 px-5">
        <Segmented label="Storage" value={location} onChange={setLocation} options={LOCATIONS} />
        <div className="grid grid-cols-2 gap-3">
          <Button variant="dark" onClick={() => setEditing({})}><Plus size={18} aria-hidden /> Add item</Button>
          <Button variant="secondary" onClick={() => fileRef.current?.click()} disabled={isLocalMode} loading={scan.status === 'scanning'}
            title={isLocalMode ? 'Needs an account' : undefined}>
            <Camera size={18} aria-hidden /> Scan photo
          </Button>
          <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onPhoto} />
        </div>
        <ErrorBanner error={error} />

        {items.length === 0 ? (
          <EmptyState icon={location === 'freezer' ? '🧊' : location === 'pantry' ? '🥫' : '🥬'} title={`Your ${location} is empty`}
            body="Add what you have so Gordon can suggest meals and remind you before things go off." />
        ) : (
          <ul className="space-y-2">
            {items.map((p) => {
              const s = expiryStatus(p.expires_on)
              return (
                <li key={p.id}>
                  <button onClick={() => setEditing(p)} className="flex w-full items-center gap-3 rounded-2xl bg-white p-3 text-left shadow-sm">
                    <span className="text-2xl" aria-hidden>{CAT_ICON[p.category] ?? '🧺'}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{p.name}</span>
                      <span className="text-xs text-gs-gray">{[p.quantity != null ? `${Number(p.quantity)}${p.unit ? ` ${p.unit}` : ''}` : null, p.category].filter(Boolean).join(' · ')}</span>
                    </span>
                    {s && <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${BADGE[s.level]}`}>{s.label}</span>}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <ItemSheet item={editing} defaultLocation={location} onClose={() => setEditing(null)}
        onSave={async (data) => { if (editing?.id) await updatePantry(editing.id, data); else await addPantry([data]); setEditing(null) }}
        onDelete={editing?.id ? async () => { await removePantry(editing.id); setEditing(null) } : null} />

      <Sheet open={scan.status === 'review'} onClose={() => setScan({ status: 'idle', items: [], selected: [] })} title="Gordon found">
        <p className="mb-3 text-sm text-gs-gray">Untick anything that's wrong. You can edit amounts and dates afterwards.</p>
        <ul className="mb-4 space-y-2">
          {scan.items.map((i, idx) => (
            <li key={idx}>
              <label className="flex items-center gap-3 rounded-2xl bg-white p-3">
                <input type="checkbox" className="h-5 w-5 accent-gs-orange" checked={scan.selected.includes(idx)}
                  onChange={() => setScan((s) => ({ ...s, selected: s.selected.includes(idx) ? s.selected.filter((x) => x !== idx) : [...s.selected, idx] }))} />
                <span className="flex-1">{i.name}</span>
                <span className="text-xs text-gs-gray">{i.quantity ? `${i.quantity}${i.unit ? ` ${i.unit}` : ''}` : ''}</span>
              </label>
            </li>
          ))}
        </ul>
        <Button onClick={confirmScan} disabled={scan.selected.length === 0} className="w-full">Add {scan.selected.length} item{scan.selected.length === 1 ? '' : 's'}</Button>
      </Sheet>
      <BottomNav />
    </main>
  )
}

function ItemSheet({ item, defaultLocation, onClose, onSave, onDelete }) {
  const open = item !== null
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const f = form ?? {
    name: item?.name ?? '', quantity: item?.quantity ?? '', unit: item?.unit ?? '', category: item?.category ?? 'Other',
    location: item?.location ?? defaultLocation, expires_on: item?.expires_on ?? '',
  }
  const set = (k, v) => setForm({ ...f, [k]: v })
  const close = () => { setForm(null); setError(null); onClose() }

  const submit = async (e) => {
    e.preventDefault()
    if (!f.name.trim()) { setError('Give the item a name.'); return }
    setBusy(true); setError(null)
    try {
      await onSave({
        name: f.name.trim().slice(0, 80), quantity: f.quantity === '' ? null : Number(f.quantity), unit: f.unit.trim().slice(0, 16) || null,
        category: f.category, location: f.location, expires_on: f.expires_on || null,
      })
      setForm(null)
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <Sheet open={open} onClose={close} title={item?.id ? 'Edit item' : 'Add item'}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorBanner error={error} />
        <Field label="Name">{(a) => <input {...a} className={inputClass} value={f.name} maxLength={80} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Eggs" />}</Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Amount">{(a) => <input {...a} type="number" inputMode="decimal" min={0} className={inputClass} value={f.quantity ?? ''} onChange={(e) => set('quantity', e.target.value)} />}</Field>
          <Field label="Unit">{(a) => <input {...a} className={inputClass} value={f.unit ?? ''} maxLength={16} placeholder="g, pcs, L" onChange={(e) => set('unit', e.target.value)} />}</Field>
        </div>
        <Field label="Use by (optional)">{(a) => <input {...a} type="date" className={inputClass} value={f.expires_on ?? ''} onChange={(e) => set('expires_on', e.target.value)} />}</Field>
        <Field label="Where">{() => <Segmented label="Where" value={f.location} onChange={(v) => set('location', v)} options={LOCATIONS} />}</Field>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gs-gray">Category</p>
          <div className="flex flex-wrap gap-2">{CATEGORIES.map((c) => <Chip key={c} selected={f.category === c} onClick={() => set('category', c)}>{c}</Chip>)}</div>
        </div>
        <Button type="submit" loading={busy} className="w-full">{item?.id ? 'Save' : 'Add'}</Button>
        {onDelete && <Button type="button" variant="ghost" className="w-full text-red-700" onClick={onDelete}>Remove from kitchen</Button>}
      </form>
    </Sheet>
  )
}
