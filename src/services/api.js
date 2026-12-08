// Data access for the whole app. Screens call these functions and never talk
// to Supabase or storage directly.
//
// Two backends:
//  - Supabase (production): data in Postgres behind row-level security; food
//    search, barcode lookup and AI run in edge functions that hold the keys.
//  - Local demo mode (no VITE_SUPABASE_URL): data stays on this device in
//    Capacitor Preferences; AI is off; food search goes straight to Open Food
//    Facts. Useful for UI development only.
import { supabase, isLocalMode } from '../lib/supabase'
import * as Local from './storage'
import { normalizeOffProduct } from '../../supabase/functions/_shared/foodNormalize.js'

export class ApiError extends Error {
  constructor(code, message) {
    super(message)
    this.code = code
  }
}

const uid = () => (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`)
const todayISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export { todayISO }

function check({ data, error }) {
  if (error) throw new ApiError(error.code ?? 'db', 'Could not save your changes. Check your connection and try again.')
  return data
}

async function invoke(name, body) {
  const { data, error } = await supabase.functions.invoke(name, { body })
  if (error) {
    let payload = null
    try { payload = await error.context?.json?.() } catch { /* not JSON */ }
    throw new ApiError(payload?.error?.code ?? 'function', payload?.error?.message ?? 'Something went wrong. Please try again.')
  }
  return data
}

// ─── Local helpers ────────────────────────────────────────────────────────────
async function localList(key) { return (await Local.get(key)) ?? [] }
async function localSave(key, rows) { await Local.set(key, rows) }

// ─── Profile ──────────────────────────────────────────────────────────────────
// Profile fields use the database's snake_case names everywhere.
const PROFILE_FIELDS = [
  'display_name', 'goals', 'sex', 'birth_year', 'height_cm', 'weight_kg', 'activity_level',
  'cooking_skill', 'household_size', 'dietary_prefs', 'allergies', 'calorie_target',
  'protein_target_g', 'carbs_target_g', 'fat_target_g', 'health_data_consent_at',
  'terms_accepted_at', 'onboarded_at',
]
const pickProfile = (p) => Object.fromEntries(Object.entries(p).filter(([k]) => PROFILE_FIELDS.includes(k)))

export async function getProfile(userId) {
  if (isLocalMode) return (await Local.get(Local.KEYS.PROFILE)) ?? {}
  return check(await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()) ?? {}
}

export async function saveProfile(userId, updates) {
  const clean = pickProfile(updates)
  if (isLocalMode) {
    const next = { ...((await Local.get(Local.KEYS.PROFILE)) ?? {}), ...clean }
    await Local.set(Local.KEYS.PROFILE, next)
    return next
  }
  return check(await supabase.from('profiles').update(clean).eq('id', userId).select().single())
}

// ─── Pantry ───────────────────────────────────────────────────────────────────
const PANTRY_FIELDS = ['name', 'quantity', 'unit', 'category', 'location', 'expires_on', 'barcode', 'source']
const pickPantry = (p) => Object.fromEntries(Object.entries(p).filter(([k]) => PANTRY_FIELDS.includes(k)))

export async function listPantry() {
  if (isLocalMode) return localList(Local.KEYS.PANTRY)
  return check(await supabase.from('pantry_items').select('*').order('expires_on', { ascending: true, nullsFirst: false }).order('name'))
}

export async function addPantryItems(items) {
  const rows = items.map(pickPantry)
  if (isLocalMode) {
    const now = new Date().toISOString()
    const added = rows.map((r) => ({ id: uid(), created_at: now, category: 'Other', location: 'fridge', source: 'manual', ...r }))
    await localSave(Local.KEYS.PANTRY, [...(await localList(Local.KEYS.PANTRY)), ...added])
    return added
  }
  return check(await supabase.from('pantry_items').insert(rows).select())
}

export async function updatePantryItem(id, updates) {
  const clean = pickPantry(updates)
  if (isLocalMode) {
    const rows = (await localList(Local.KEYS.PANTRY)).map((r) => (r.id === id ? { ...r, ...clean } : r))
    await localSave(Local.KEYS.PANTRY, rows)
    return rows.find((r) => r.id === id)
  }
  return check(await supabase.from('pantry_items').update(clean).eq('id', id).select().single())
}

export async function deletePantryItem(id) {
  if (isLocalMode) {
    await localSave(Local.KEYS.PANTRY, (await localList(Local.KEYS.PANTRY)).filter((r) => r.id !== id))
    return
  }
  check(await supabase.from('pantry_items').delete().eq('id', id))
}

// ─── Food log ─────────────────────────────────────────────────────────────────
export async function listLogs(day = todayISO()) {
  if (isLocalMode) return (await localList(Local.KEYS.LOGS)).filter((l) => l.eaten_on === day)
  return check(await supabase.from('food_logs').select('*').eq('eaten_on', day).order('created_at'))
}

export async function addLog(entry) {
  const row = { eaten_on: todayISO(), ...entry }
  if (isLocalMode) {
    const added = { id: uid(), created_at: new Date().toISOString(), ...row }
    await localSave(Local.KEYS.LOGS, [...(await localList(Local.KEYS.LOGS)), added])
    return added
  }
  return check(await supabase.from('food_logs').insert(row).select().single())
}

export async function deleteLog(id) {
  if (isLocalMode) {
    await localSave(Local.KEYS.LOGS, (await localList(Local.KEYS.LOGS)).filter((r) => r.id !== id))
    return
  }
  check(await supabase.from('food_logs').delete().eq('id', id))
}

// ─── Shopping list ────────────────────────────────────────────────────────────
export async function listShopping() {
  if (isLocalMode) return localList(Local.KEYS.SHOPPING)
  return check(await supabase.from('shopping_items').select('*').order('created_at'))
}

export async function addShopping(items) {
  const rows = items.map(({ name, quantity = null, for_recipe = null }) => ({ name, quantity, for_recipe }))
  if (isLocalMode) {
    const existing = await localList(Local.KEYS.SHOPPING)
    const added = rows.map((r) => ({ id: uid(), checked: false, created_at: new Date().toISOString(), ...r }))
    await localSave(Local.KEYS.SHOPPING, [...existing, ...added])
    return added
  }
  return check(await supabase.from('shopping_items').insert(rows).select())
}

export async function setShoppingChecked(id, checked) {
  if (isLocalMode) {
    await localSave(Local.KEYS.SHOPPING, (await localList(Local.KEYS.SHOPPING)).map((r) => (r.id === id ? { ...r, checked } : r)))
    return
  }
  check(await supabase.from('shopping_items').update({ checked }).eq('id', id))
}

export async function clearCheckedShopping() {
  if (isLocalMode) {
    await localSave(Local.KEYS.SHOPPING, (await localList(Local.KEYS.SHOPPING)).filter((r) => !r.checked))
    return
  }
  check(await supabase.from('shopping_items').delete().eq('checked', true))
}

// ─── Food search ──────────────────────────────────────────────────────────────
export async function searchFoods(query) {
  const q = query.trim()
  if (q.length < 2) return []
  if (isLocalMode) {
    // Demo mode only: browser call to Open Food Facts (rate-limited, no USDA).
    const url = new URL('https://world.openfoodfacts.org/cgi/search.pl')
    Object.entries({ search_terms: q, search_simple: '1', action: 'process', json: '1', page_size: '15',
      fields: 'code,product_name,brands,nutriments,serving_size,serving_quantity' })
      .forEach(([k, v]) => url.searchParams.set(k, v))
    const res = await fetch(url)
    if (!res.ok) throw new ApiError('search', 'Food search is busy. Try again in a minute.')
    const data = await res.json()
    return (data.products ?? []).map(normalizeOffProduct).filter(Boolean)
  }
  return (await invoke('food-search', { query: q })).results ?? []
}

export async function lookupBarcode(barcode) {
  if (isLocalMode) {
    const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json`)
    if (!res.ok) return null
    const data = await res.json()
    return data.status === 1 ? normalizeOffProduct({ ...data.product, code: barcode }) : null
  }
  return (await invoke('food-barcode', { barcode })).food ?? null
}

// ─── Gordon AI ────────────────────────────────────────────────────────────────
function requireServer() {
  if (isLocalMode) throw new ApiError('local_mode', 'Gordon AI needs an account. Connect Supabase to turn it on.')
}

export async function askGordon(messages) {
  requireServer()
  return (await invoke('gordon-ai', { kind: 'chat', messages })).reply
}

export async function scanPhoto({ image, mimeType, location }) {
  requireServer()
  return (await invoke('gordon-ai', { kind: 'scan', image, mimeType, location })).items ?? []
}

export async function suggestMeals() {
  requireServer()
  return (await invoke('gordon-ai', { kind: 'suggest' })).ideas ?? []
}

// ─── Account ──────────────────────────────────────────────────────────────────
export async function exportMyData(userId) {
  const [profile, pantry, shopping] = await Promise.all([getProfile(userId), listPantry(), listShopping()])
  let logs
  if (isLocalMode) logs = await localList(Local.KEYS.LOGS)
  else logs = check(await supabase.from('food_logs').select('*').order('eaten_on'))
  return { exported_at: new Date().toISOString(), profile, pantry, food_logs: logs, shopping_list: shopping }
}

export async function deleteMyAccount() {
  if (isLocalMode) {
    await Local.clearAll()
    return
  }
  await invoke('delete-account', { confirm: 'DELETE' })
  await supabase.auth.signOut()
}
