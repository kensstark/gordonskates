// Normalises nutrition data from USDA FoodData Central and Open Food Facts
// into one shape. Plain JavaScript with no imports so the same file runs in
// Supabase Edge Functions (Deno) and in the app's unit tests (Vitest).
//
// Food shape:
// {
//   id: 'usda:171077' | 'off:9556001288844',
//   source: 'usda' | 'off',
//   sourceId: string,
//   name: string,
//   brand: string | null,
//   per100g: { kcal, protein, carbs, fat, fiber, sugar, sodiumMg },
//   servings: [{ label, grams }],
// }

const round1 = (n) => Math.round(n * 10) / 10

function num(v) {
  const n = typeof v === 'string' ? Number(v) : v
  return Number.isFinite(n) && n >= 0 ? n : null
}

// FoodData Central nutrient ids (FDC "nutrientId").
const FDC = {
  kcal: [1008, 2047, 2048], // Energy; Atwater general; Atwater specific
  kj: 1062,
  protein: [1003],
  carbs: [1005, 1050],      // by difference; by summation
  fat: [1004, 1085],
  fiber: [1079],
  sugar: [2000, 1063],
  sodium: [1093],
}

function fdcValue(nutrients, ids) {
  for (const id of ids) {
    const hit = nutrients.find((n) => n.nutrientId === id && String(n.unitName || '').toUpperCase() !== 'KJ')
    const v = hit ? num(hit.value) : null
    if (v != null) return v
  }
  return null
}

function titleCase(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/\b([a-z])/g, (m) => m.toUpperCase())
    .trim()
}

/** Normalise one item from FDC /v1/foods/search (or /v1/food/{id}, abridged). */
export function normalizeFdcFood(food) {
  if (!food || !food.fdcId) return null
  const nutrients = Array.isArray(food.foodNutrients) ? food.foodNutrients : []

  let kcal = fdcValue(nutrients, FDC.kcal)
  if (kcal == null) {
    const kjHit = nutrients.find((n) => n.nutrientId === FDC.kj)
    if (kjHit && num(kjHit.value) != null) kcal = num(kjHit.value) / 4.184
  }
  if (kcal == null) return null

  const servings = [{ label: '100 g', grams: 100 }]
  const unit = String(food.servingSizeUnit || '').toLowerCase()
  const size = num(food.servingSize)
  if (size && (unit === 'g' || unit === 'grm' || unit === 'ml' || unit === 'mlt')) {
    const label = food.householdServingFullText
      ? `${food.householdServingFullText} (${round1(size)} g)`
      : `1 serving (${round1(size)} g)`
    servings.unshift({ label, grams: round1(size) })
  }
  if (Array.isArray(food.foodMeasures)) {
    for (const m of food.foodMeasures.slice(0, 4)) {
      const g = num(m.gramWeight)
      if (g && m.disseminationText && !/quantity not specified/i.test(m.disseminationText)) {
        servings.push({ label: `${m.disseminationText} (${round1(g)} g)`, grams: round1(g) })
      }
    }
  }

  return {
    id: `usda:${food.fdcId}`,
    source: 'usda',
    sourceId: String(food.fdcId),
    name: food.dataType === 'Branded' ? titleCase(food.description) : String(food.description || '').trim(),
    brand: food.brandName || food.brandOwner || null,
    per100g: {
      kcal: round1(kcal),
      protein: round1(fdcValue(nutrients, FDC.protein) ?? 0),
      carbs: round1(fdcValue(nutrients, FDC.carbs) ?? 0),
      fat: round1(fdcValue(nutrients, FDC.fat) ?? 0),
      fiber: nullableRound(fdcValue(nutrients, FDC.fiber)),
      sugar: nullableRound(fdcValue(nutrients, FDC.sugar)),
      sodiumMg: nullableRound(fdcValue(nutrients, FDC.sodium)),
    },
    servings,
  }
}

function nullableRound(v) {
  return v == null ? null : round1(v)
}

/** Normalise one Open Food Facts product (v2 product or search result). */
export function normalizeOffProduct(p) {
  if (!p) return null
  const code = String(p.code || p._id || '').trim()
  const name = String(p.product_name || p.product_name_en || p.generic_name || '').trim()
  const n = p.nutriments || {}
  if (!code || !name) return null

  let kcal = num(n['energy-kcal_100g'])
  if (kcal == null && num(n['energy_100g']) != null) kcal = num(n['energy_100g']) / 4.184 // energy_100g is kJ
  if (kcal == null) return null

  const sodiumG = num(n['sodium_100g']) ?? (num(n['salt_100g']) != null ? num(n['salt_100g']) / 2.5 : null)

  const servings = [{ label: '100 g', grams: 100 }]
  const sq = num(p.serving_quantity)
  if (sq && sq > 0 && sq <= 2000) {
    servings.unshift({ label: p.serving_size ? `1 serving (${p.serving_size})` : `1 serving (${round1(sq)} g)`, grams: round1(sq) })
  }

  return {
    id: `off:${code}`,
    source: 'off',
    sourceId: code,
    name,
    brand: p.brands ? String(p.brands).split(',')[0].trim() : null,
    per100g: {
      kcal: round1(kcal),
      protein: round1(num(n['proteins_100g']) ?? 0),
      carbs: round1(num(n['carbohydrates_100g']) ?? 0),
      fat: round1(num(n['fat_100g']) ?? 0),
      fiber: nullableRound(num(n['fiber_100g'])),
      sugar: nullableRound(num(n['sugars_100g'])),
      sodiumMg: sodiumG == null ? null : round1(sodiumG * 1000),
    },
    servings,
  }
}

/** Nutrients for a portion of `grams` of a normalised food. */
export function nutrientsFor(food, grams) {
  const f = grams / 100
  const p = food.per100g
  const scale = (v) => (v == null ? null : round1(v * f))
  return {
    kcal: round1(p.kcal * f),
    protein: round1(p.protein * f),
    carbs: round1(p.carbs * f),
    fat: round1(p.fat * f),
    fiber: scale(p.fiber),
    sugar: scale(p.sugar),
    sodiumMg: scale(p.sodiumMg),
  }
}

/** Basic sanity: energy from macros should roughly match stated energy. */
export function looksPlausible(food) {
  const p = food.per100g
  if (p.protein + p.carbs + p.fat > 101) return false
  if (p.kcal > 950) return false
  const fromMacros = p.protein * 4 + p.carbs * 4 + p.fat * 9
  if (p.kcal < 5 && fromMacros < 5) return true
  return Math.abs(fromMacros - p.kcal) <= Math.max(60, p.kcal * 0.35)
}

/** Merge and de-duplicate results, generic USDA foods first. */
export function mergeResults(usda, off, limit = 25) {
  const seen = new Set()
  const out = []
  for (const f of [...usda, ...off]) {
    if (!f || !looksPlausible(f)) continue
    const key = `${f.name.toLowerCase()}|${(f.brand || '').toLowerCase()}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(f)
    if (out.length >= limit) break
  }
  return out
}
