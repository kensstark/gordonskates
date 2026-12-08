// Pantry helpers: expiry status and recipe matching against what you have.

const DAY = 24 * 60 * 60 * 1000

export function daysUntil(dateStr, today = new Date()) {
  if (!dateStr) return null
  const d = new Date(`${dateStr}T00:00:00`)
  const t = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  return Math.round((d - t) / DAY)
}

export function expiryStatus(dateStr, today = new Date()) {
  const d = daysUntil(dateStr, today)
  if (d == null) return null
  if (d < 0) return { level: 'expired', label: 'Expired', days: d }
  if (d === 0) return { level: 'today', label: 'Use today', days: d }
  if (d <= 3) return { level: 'soon', label: `${d}d left`, days: d }
  return { level: 'ok', label: `${d}d left`, days: d }
}

// Words that describe a form, not the ingredient itself.
const STOP = new Set([
  'fresh', 'frozen', 'dried', 'chopped', 'sliced', 'diced', 'minced', 'large', 'small', 'medium',
  'organic', 'free', 'range', 'boneless', 'skinless', 'raw', 'cooked', 'whole', 'canned', 'tin',
  'of', 'and', 'the', 'a', 'pack', 'packet', 'bag', 'bottle', 'pcs', 'pc',
])

// Common synonyms, including Malay names, mapped to one key.
const SYNONYMS = {
  egg: 'egg', telur: 'egg',
  chicken: 'chicken', ayam: 'chicken',
  beef: 'beef', daging: 'beef',
  fish: 'fish', ikan: 'fish',
  prawn: 'prawn', shrimp: 'prawn', udang: 'prawn',
  rice: 'rice', nasi: 'rice', beras: 'rice',
  noodle: 'noodle', mee: 'noodle', mi: 'noodle',
  onion: 'onion', bawang: 'onion', shallot: 'shallot',
  garlic: 'garlic',
  chilli: 'chilli', chili: 'chilli', cili: 'chilli', chile: 'chilli',
  'coconut milk': 'coconut milk', santan: 'coconut milk',
  yoghurt: 'yogurt', yogurt: 'yogurt',
  scallion: 'spring onion', 'green onion': 'spring onion', 'spring onion': 'spring onion',
  coriander: 'coriander', cilantro: 'coriander', ketumbar: 'coriander',
  tofu: 'tofu', taukua: 'tofu', tauhu: 'tofu',
  tempeh: 'tempeh', tempe: 'tempeh',
}

function singular(w) {
  if (w.length > 4 && w.endsWith('oes')) return w.slice(0, -2)
  if (w.length > 4 && w.endsWith('ies')) return `${w.slice(0, -3)}y`
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1)
  return w
}

export function ingredientKey(name) {
  const clean = String(name || '')
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ')
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !STOP.has(w))
    .map(singular)
    .join(' ')
    .trim()
  if (SYNONYMS[clean]) return SYNONYMS[clean]
  // Map by any known word so "chicken breast" and "chicken thigh" stay distinct
  // but "telur ayam" (chicken egg) still resolves to egg.
  const words = clean.split(' ')
  if (words.includes('egg') || words.includes('telur')) return 'egg'
  return words.map((w) => SYNONYMS[w] ?? w).join(' ')
}

/** Does a pantry item cover a recipe ingredient? */
export function covers(pantryKey, ingredientKeyStr) {
  if (!pantryKey || !ingredientKeyStr) return false
  if (pantryKey === ingredientKeyStr) return true
  const p = pantryKey.split(' ')
  const i = ingredientKeyStr.split(' ')
  // "chicken" in pantry covers recipe "chicken"; "chicken breast" in pantry covers "chicken".
  // Recipe "chicken breast" is covered only by a pantry item containing both words.
  return i.every((w) => p.includes(w))
}

// Pantry staples most kitchens have; not counted as "missing".
export const STAPLES = new Set(['salt', 'pepper', 'black pepper', 'water', 'oil', 'cooking oil', 'sugar'])

/**
 * Match a recipe against the pantry.
 * @returns {{ have: string[], missing: string[], percent: number, usesSoon: string[] }}
 */
export function matchRecipe(recipe, pantry, today = new Date()) {
  const pantryKeys = pantry.map((p) => ({ key: ingredientKey(p.name), item: p }))
  const have = []
  const missing = []
  const usesSoon = []
  for (const ing of recipe.ingredients) {
    const name = typeof ing === 'string' ? ing : ing.name
    const key = ingredientKey(name)
    if (STAPLES.has(key)) continue
    const hit = pantryKeys.find((p) => covers(p.key, key))
    if (hit) {
      have.push(name)
      const s = expiryStatus(hit.item.expires_on ?? hit.item.expiresOn, today)
      if (s && (s.level === 'soon' || s.level === 'today')) usesSoon.push(hit.item.name)
    } else {
      missing.push(name)
    }
  }
  const total = have.length + missing.length
  return { have, missing, usesSoon, percent: total === 0 ? 0 : Math.round((have.length / total) * 100) }
}

/** Rank recipes: highest match first, then ones that use expiring food. */
export function rankRecipes(recipes, pantry, today = new Date()) {
  return recipes
    .map((r) => ({ recipe: r, match: matchRecipe(r, pantry, today) }))
    .sort((a, b) => b.match.percent - a.match.percent || b.match.usesSoon.length - a.match.usesSoon.length)
}
