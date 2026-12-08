import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft } from 'lucide-react'
import { useData } from '../context/DataContext'
import { Button, Chip, ErrorBanner, Field, Segmented, inputClass } from '../components/ui'
import { ACTIVITY, GOALS, computeTargets, ftInToCm, lbToKg } from '../lib/targets'

const DIETS = ['Halal', 'Vegetarian', 'Vegan', 'Pescatarian', 'No pork', 'No beef', 'Gluten-free', 'Dairy-free', 'Low-carb']
const ALLERGENS = ['Peanuts', 'Tree nuts', 'Shellfish', 'Fish', 'Egg', 'Milk', 'Soy', 'Wheat', 'Sesame']
const STEPS = ['consent', 'goals', 'body', 'food', 'targets']

const toggle = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

export default function Onboarding() {
  const navigate = useNavigate()
  const { profile, updateProfile } = useData()
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  // Consent
  const [adult, setAdult] = useState(false)
  const [terms, setTerms] = useState(false)
  const [healthConsent, setHealthConsent] = useState(true)
  // Goals
  const [name, setName] = useState(profile?.display_name ?? '')
  const [goals, setGoals] = useState(profile?.goals ?? [])
  // Body
  const [unit, setUnit] = useState('metric')
  const [sex, setSex] = useState(profile?.sex ?? 'unspecified')
  const [birthYear, setBirthYear] = useState(profile?.birth_year ?? '')
  const [heightCm, setHeightCm] = useState(profile?.height_cm ?? '')
  const [ft, setFt] = useState('')
  const [inch, setInch] = useState('')
  const [weight, setWeight] = useState(profile?.weight_kg ?? '')
  const [activity, setActivity] = useState(profile?.activity_level ?? 'light')
  // Food
  const [diets, setDiets] = useState(profile?.dietary_prefs ?? [])
  const [allergies, setAllergies] = useState(profile?.allergies ?? [])
  const [skill, setSkill] = useState(profile?.cooking_skill ?? 'intermediate')
  const [household, setHousehold] = useState(profile?.household_size ?? 1)

  const thisYear = new Date().getFullYear()
  const body = useMemo(() => {
    const h = unit === 'metric' ? Number(heightCm) : ftInToCm(Number(ft) || 0, Number(inch) || 0)
    const w = unit === 'metric' ? Number(weight) : lbToKg(Number(weight) || 0)
    return {
      heightCm: h >= 50 && h <= 260 ? h : null,
      weightKg: w >= 20 && w <= 400 ? w : null,
      birthYear: Number(birthYear) >= 1900 && Number(birthYear) <= thisYear - 18 ? Number(birthYear) : null,
    }
  }, [unit, heightCm, ft, inch, weight, birthYear, thisYear])

  const computed = healthConsent
    ? computeTargets({ sex, birthYear: body.birthYear, heightCm: body.heightCm, weightKg: body.weightKg, activityLevel: activity, goals })
    : { ok: false }
  const [targets, setTargets] = useState(null)
  const shown = targets ?? (computed.ok ? computed : { kcal: 2000, protein: 75, carbs: 250, fat: 65 })

  const bodyError = () => {
    if (birthYear && !body.birthYear) return `Enter a birth year between 1900 and ${thisYear - 18}.`
    if ((heightCm || ft) && !body.heightCm) return 'That height looks off. Check the units.'
    if (weight && !body.weightKg) return 'That weight looks off. Check the units.'
    return null
  }

  const next = () => {
    setError(null)
    if (STEPS[step] === 'body') {
      const err = bodyError()
      if (err) { setError(err); return }
    }
    let n = step + 1
    if (STEPS[n] === 'body' && !healthConsent) n += 1
    setTargets(null)
    setStep(n)
  }
  const back = () => {
    let n = step - 1
    if (STEPS[n] === 'body' && !healthConsent) n -= 1
    setStep(Math.max(0, n))
  }

  const finish = async () => {
    setBusy(true); setError(null)
    const now = new Date().toISOString()
    try {
      await updateProfile({
        display_name: name.trim().slice(0, 60) || null,
        goals,
        terms_accepted_at: now,
        health_data_consent_at: healthConsent ? now : null,
        sex: healthConsent ? sex : null,
        birth_year: healthConsent ? body.birthYear : null,
        height_cm: healthConsent ? body.heightCm : null,
        weight_kg: healthConsent ? body.weightKg : null,
        activity_level: healthConsent ? activity : null,
        dietary_prefs: diets,
        allergies,
        cooking_skill: skill,
        household_size: Number(household) || 1,
        calorie_target: Math.round(shown.kcal),
        protein_target_g: Math.round(shown.protein),
        carbs_target_g: Math.round(shown.carbs),
        fat_target_g: Math.round(shown.fat),
        onboarded_at: now,
      })
      navigate('/today', { replace: true })
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const id = STEPS[step]
  const canContinue = id !== 'consent' || (adult && terms)

  return (
    <main className="pt-safe flex min-h-dvh flex-col">
      <div className="flex items-center gap-3 px-5 pb-2">
        <button onClick={back} disabled={step === 0} aria-label="Back" className="-ml-2 rounded-full p-2 disabled:invisible">
          <ChevronLeft size={24} />
        </button>
        <div className="flex flex-1 gap-1" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1} aria-label="Setup progress">
          {STEPS.map((s, i) => <div key={s} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-gs-orange' : 'bg-gs-card'}`} />)}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.section key={id} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}
          className="flex-1 space-y-5 overflow-y-auto px-5 pb-36 pt-2">
          <ErrorBanner error={error} />

          {id === 'consent' && (<>
            <h1 className="font-serif text-3xl">Before we start</h1>
            <p className="text-sm text-gs-gray">GordonSkates gives general nutrition information. It is not medical advice. If you have a health condition, are pregnant, or have a history of disordered eating, talk to a doctor or dietitian before changing how you eat.</p>
            <label className="flex items-start gap-3 rounded-2xl bg-gs-card p-4">
              <input type="checkbox" className="mt-1 h-5 w-5 accent-gs-orange" checked={adult} onChange={(e) => setAdult(e.target.checked)} />
              <span className="text-sm">I am 18 or older.</span>
            </label>
            <label className="flex items-start gap-3 rounded-2xl bg-gs-card p-4">
              <input type="checkbox" className="mt-1 h-5 w-5 accent-gs-orange" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
              <span className="text-sm">I have read the <a href="#/privacy" className="font-semibold underline">privacy policy</a> and agree to it.</span>
            </label>
            <label className="flex items-start gap-3 rounded-2xl bg-gs-card p-4">
              <input type="checkbox" className="mt-1 h-5 w-5 accent-gs-orange" checked={healthConsent} onChange={(e) => setHealthConsent(e.target.checked)} />
              <span className="text-sm"><strong>Optional:</strong> use my age, height and weight to work out my daily targets. You can skip this and set targets yourself, and withdraw consent any time in Account.</span>
            </label>
          </>)}

          {id === 'goals' && (<>
            <h1 className="font-serif text-3xl">What are you aiming for?</h1>
            <Field label="What should we call you? (optional)">
              {(a) => <input {...a} className={inputClass} value={name} maxLength={60} autoComplete="given-name" onChange={(e) => setName(e.target.value)} />}
            </Field>
            <div className="grid grid-cols-2 gap-3">
              {GOALS.map((g) => (
                <button key={g.id} type="button" aria-pressed={goals.includes(g.id)} onClick={() => setGoals((p) => toggle(p, g.id))}
                  className={`rounded-3xl p-4 text-left transition-colors ${goals.includes(g.id) ? 'bg-gs-brown text-white' : 'bg-gs-card'}`}>
                  <div className="mb-2 text-2xl" aria-hidden>{g.icon}</div>
                  <p className="text-sm font-semibold">{g.label}</p>
                </button>
              ))}
            </div>
          </>)}

          {id === 'body' && (<>
            <h1 className="font-serif text-3xl">About you</h1>
            <p className="text-sm text-gs-gray">Used only to estimate your energy needs. Leave any field blank to skip it.</p>
            <Segmented label="Units" value={unit} onChange={setUnit} options={[{ value: 'metric', label: 'cm / kg' }, { value: 'imperial', label: 'ft / lb' }]} />
            <Field label="Sex (for the energy formula)">
              {() => <Segmented label="Sex" value={sex} onChange={setSex} options={[{ value: 'female', label: 'Female' }, { value: 'male', label: 'Male' }, { value: 'unspecified', label: 'Prefer not to say' }]} />}
            </Field>
            <Field label="Birth year">
              {(a) => <input {...a} inputMode="numeric" className={inputClass} value={birthYear} placeholder="e.g. 1995" maxLength={4} onChange={(e) => setBirthYear(e.target.value.replace(/\D/g, ''))} />}
            </Field>
            {unit === 'metric' ? (
              <div className="grid grid-cols-2 gap-3">
                <Field label="Height (cm)">{(a) => <input {...a} inputMode="decimal" className={inputClass} value={heightCm} onChange={(e) => setHeightCm(e.target.value)} />}</Field>
                <Field label="Weight (kg)">{(a) => <input {...a} inputMode="decimal" className={inputClass} value={weight} onChange={(e) => setWeight(e.target.value)} />}</Field>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                <Field label="Feet">{(a) => <input {...a} inputMode="numeric" className={inputClass} value={ft} onChange={(e) => setFt(e.target.value)} />}</Field>
                <Field label="Inches">{(a) => <input {...a} inputMode="numeric" className={inputClass} value={inch} onChange={(e) => setInch(e.target.value)} />}</Field>
                <Field label="Weight (lb)">{(a) => <input {...a} inputMode="decimal" className={inputClass} value={weight} onChange={(e) => setWeight(e.target.value)} />}</Field>
              </div>
            )}
            <Field label="How active are you?">
              {(a) => (
                <select {...a} className={inputClass} value={activity} onChange={(e) => setActivity(e.target.value)}>
                  {Object.entries(ACTIVITY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              )}
            </Field>
          </>)}

          {id === 'food' && (<>
            <h1 className="font-serif text-3xl">How you eat</h1>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gs-gray">Diet</p>
              <div className="flex flex-wrap gap-2">{DIETS.map((d) => <Chip key={d} selected={diets.includes(d)} onClick={() => setDiets((p) => toggle(p, d))}>{d}</Chip>)}</div>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gs-gray">Allergies</p>
              <div className="flex flex-wrap gap-2">{ALLERGENS.map((d) => <Chip key={d} selected={allergies.includes(d)} onClick={() => setAllergies((p) => toggle(p, d))}>{d}</Chip>)}</div>
              <p className="mt-2 text-xs text-gs-gray">Gordon avoids these in suggestions, but always check labels yourself.</p>
            </div>
            <Field label="Cooking skill">
              {() => <Segmented label="Cooking skill" value={skill} onChange={setSkill} options={[{ value: 'beginner', label: 'Beginner' }, { value: 'intermediate', label: 'Comfortable' }, { value: 'advanced', label: 'Confident' }]} />}
            </Field>
            <Field label="People you usually cook for">
              {(a) => <input {...a} type="number" min={1} max={20} className={inputClass} value={household} onChange={(e) => setHousehold(e.target.value)} />}
            </Field>
          </>)}

          {id === 'targets' && (<>
            <h1 className="font-serif text-3xl">Your daily targets</h1>
            <p className="text-sm text-gs-gray">
              {computed.ok
                ? 'Estimated with the Mifflin-St Jeor equation and your activity level. Adjust them if a professional has given you different numbers.'
                : 'We used general adult defaults. Set your own numbers, or add your details later in Account to get an estimate.'}
            </p>
            <div className="grid grid-cols-2 gap-3">
              {[['kcal', 'Calories (kcal)'], ['protein', 'Protein (g)'], ['carbs', 'Carbs (g)'], ['fat', 'Fat (g)']].map(([k, label]) => (
                <Field key={k} label={label}>
                  {(a) => <input {...a} type="number" inputMode="numeric" className={inputClass} value={shown[k]}
                    onChange={(e) => setTargets({ ...shown, [k]: Number(e.target.value) || 0 })} />}
                </Field>
              ))}
            </div>
          </>)}
        </motion.section>
      </AnimatePresence>

      <div className="pb-safe fixed inset-x-0 bottom-0 mx-auto max-w-[480px] bg-gradient-to-t from-cream via-cream to-transparent px-5 pb-6 pt-8">
        {id === 'targets'
          ? <Button onClick={finish} loading={busy} className="w-full">Finish setup</Button>
          : <Button onClick={next} disabled={!canContinue} className="w-full">Continue</Button>}
      </div>
    </main>
  )
}
