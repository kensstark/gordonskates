import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Download, LogOut, Shield, ShoppingBag } from 'lucide-react'
import { Button, ErrorBanner, Field, Header, Sheet, inputClass } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { computeTargets } from '../lib/targets'
import { deleteMyAccount, exportMyData } from '../services/api'

export default function Account() {
  const navigate = useNavigate()
  const { user, isLocalMode, signOut } = useAuth()
  const { profile, updateProfile, reload } = useData()
  const [t, setT] = useState({ kcal: profile.calorie_target, protein: profile.protein_target_g, carbs: profile.carbs_target_g, fat: profile.fat_target_g })
  const [msg, setMsg] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [typed, setTyped] = useState('')

  const act = async (key, fn) => {
    setBusy(key); setError(null); setMsg(null)
    try { await fn() } catch (e) { setError(e.message) } finally { setBusy(null) }
  }

  const recalc = () => {
    const r = computeTargets({ sex: profile.sex, birthYear: profile.birth_year, heightCm: Number(profile.height_cm), weightKg: Number(profile.weight_kg), activityLevel: profile.activity_level, goals: profile.goals })
    if (r.ok) setT({ kcal: r.kcal, protein: r.protein, carbs: r.carbs, fat: r.fat })
    else setError('Add your height, weight and birth year (with consent) to get an estimate.')
  }

  const download = async () => {
    const data = await exportMyData(user.id)
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `gordonskates-data-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <main className="pb-12">
      <Header title="Account" subtitle={isLocalMode ? 'Demo mode: data is only on this device.' : user.email} />
      <div className="space-y-5 px-5">
        <ErrorBanner error={error} />
        {msg && <p role="status" className="rounded-2xl bg-gs-green/10 p-3 text-sm text-gs-green">{msg}</p>}

        <section className="space-y-3 rounded-3xl bg-white p-4 shadow-sm">
          <h2 className="font-semibold">Daily targets</h2>
          <div className="grid grid-cols-2 gap-3">
            {[['kcal', 'Calories (kcal)'], ['protein', 'Protein (g)'], ['carbs', 'Carbs (g)'], ['fat', 'Fat (g)']].map(([k, label]) => (
              <Field key={k} label={label}>{(a) => <input {...a} type="number" inputMode="numeric" className={inputClass} value={t[k] ?? ''} onChange={(e) => setT({ ...t, [k]: Number(e.target.value) || 0 })} />}</Field>
            ))}
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={recalc} disabled={!profile.health_data_consent_at}>Recalculate</Button>
            <Button className="flex-1" loading={busy === 'targets'} onClick={() => act('targets', async () => {
              if (!(t.kcal >= 800 && t.kcal <= 6000)) throw new Error('Calories must be between 800 and 6000.')
              await updateProfile({ calorie_target: t.kcal, protein_target_g: t.protein, carbs_target_g: t.carbs, fat_target_g: t.fat })
              setMsg('Targets saved.')
            })}>Save</Button>
          </div>
        </section>

        <section className="divide-y divide-cream-dark rounded-3xl bg-white shadow-sm">
          <button onClick={() => navigate('/shopping')} className="flex w-full items-center gap-3 p-4 text-left"><ShoppingBag size={18} aria-hidden /> Shopping list</button>
          <button onClick={() => navigate('/privacy')} className="flex w-full items-center gap-3 p-4 text-left"><Shield size={18} aria-hidden /> Privacy policy</button>
          <button onClick={() => act('export', download)} className="flex w-full items-center gap-3 p-4 text-left"><Download size={18} aria-hidden /> Download my data</button>
          {profile.health_data_consent_at && (
            <button className="flex w-full items-center gap-3 p-4 text-left" onClick={() => act('withdraw', async () => {
              await updateProfile({ health_data_consent_at: null, sex: null, birth_year: null, height_cm: null, weight_kg: null, activity_level: null })
              setMsg('Health details deleted. Your targets stay as they are until you change them.')
            })}>
              <Shield size={18} aria-hidden /> Withdraw health-data consent and delete those details
            </button>
          )}
          {!isLocalMode && (
            <button onClick={() => act('signout', async () => { await signOut(); navigate('/', { replace: true }) })} className="flex w-full items-center gap-3 p-4 text-left"><LogOut size={18} aria-hidden /> Sign out</button>
          )}
        </section>

        <Button variant="ghost" className="w-full text-red-700" onClick={() => setConfirmDelete(true)}>Delete my account</Button>
      </div>

      <Sheet open={confirmDelete} onClose={() => { setConfirmDelete(false); setTyped('') }} title="Delete account?">
        <p className="mb-4 text-sm">This permanently deletes your profile, food log, kitchen and shopping list. It cannot be undone. Consider downloading your data first.</p>
        <Field label='Type DELETE to confirm'>{(a) => <input {...a} className={inputClass} value={typed} onChange={(e) => setTyped(e.target.value)} autoCapitalize="characters" />}</Field>
        <Button variant="danger" className="mt-4 w-full" disabled={typed !== 'DELETE'} loading={busy === 'delete'}
          onClick={() => act('delete', async () => { await deleteMyAccount(); await reload(); navigate('/', { replace: true }) })}>
          Delete everything
        </Button>
      </Sheet>
    </main>
  )
}
