import { describe, expect, it } from 'vitest'
import { looksPlausible, mergeResults, normalizeFdcFood, normalizeOffProduct, nutrientsFor } from './foodNormalize.js'

// Shapes follow FDC /v1/foods/search (abridged) and OFF v2 product responses.
const fdcChicken = {
  fdcId: 171077,
  description: 'Chicken, broilers or fryers, breast, meat only, raw',
  dataType: 'SR Legacy',
  foodNutrients: [
    { nutrientId: 1003, nutrientName: 'Protein', unitName: 'G', value: 22.5 },
    { nutrientId: 1004, nutrientName: 'Total lipid (fat)', unitName: 'G', value: 2.62 },
    { nutrientId: 1005, nutrientName: 'Carbohydrate, by difference', unitName: 'G', value: 0 },
    { nutrientId: 1008, nutrientName: 'Energy', unitName: 'KCAL', value: 120 },
    { nutrientId: 1062, nutrientName: 'Energy', unitName: 'kJ', value: 502 },
    { nutrientId: 1093, nutrientName: 'Sodium, Na', unitName: 'MG', value: 45 },
  ],
}

const fdcFoundation = {
  fdcId: 2346393,
  description: 'Rice, white, long grain, cooked',
  dataType: 'Foundation',
  foodNutrients: [
    { nutrientId: 2047, unitName: 'KCAL', value: 136 },
    { nutrientId: 1003, unitName: 'G', value: 2.8 },
    { nutrientId: 1004, unitName: 'G', value: 0.3 },
    { nutrientId: 1050, unitName: 'G', value: 29.5 },
  ],
  foodMeasures: [{ disseminationText: '1 cup', gramWeight: 158 }, { disseminationText: 'Quantity not specified', gramWeight: 200 }],
}

const fdcBranded = {
  fdcId: 999,
  description: 'MILO ACTIV-GO CHOCOLATE MALT DRINK',
  dataType: 'Branded',
  brandOwner: 'Nestle',
  servingSize: 30,
  servingSizeUnit: 'g',
  householdServingFullText: '3 tbsp',
  foodNutrients: [
    { nutrientId: 1008, unitName: 'KCAL', value: 400 },
    { nutrientId: 1003, unitName: 'G', value: 10 },
    { nutrientId: 1005, unitName: 'G', value: 70 },
    { nutrientId: 1004, unitName: 'G', value: 8 },
  ],
}

const offProduct = {
  code: '9556001288844',
  product_name: 'Kaya spread',
  brands: 'Yeo\'s, Other',
  serving_size: '15 g',
  serving_quantity: 15,
  nutriments: { 'energy-kcal_100g': 300, proteins_100g: 3, carbohydrates_100g: 55, fat_100g: 7.5, salt_100g: 0.25 },
}

describe('normalizeFdcFood', () => {
  it('reads SR Legacy nutrients by id and ignores kJ', () => {
    const f = normalizeFdcFood(fdcChicken)
    expect(f).toMatchObject({ id: 'usda:171077', source: 'usda', brand: null })
    expect(f.per100g).toEqual({ kcal: 120, protein: 22.5, carbs: 0, fat: 2.6, fiber: null, sugar: null, sodiumMg: 45 })
    expect(f.servings).toEqual([{ label: '100 g', grams: 100 }])
  })
  it('falls back to Atwater energy and carbs by summation for Foundation foods', () => {
    const f = normalizeFdcFood(fdcFoundation)
    expect(f.per100g.kcal).toBe(136)
    expect(f.per100g.carbs).toBe(29.5)
    expect(f.servings).toContainEqual({ label: '1 cup (158 g)', grams: 158 })
    expect(f.servings.find((s) => /not specified/i.test(s.label))).toBeUndefined()
  })
  it('title-cases branded names and adds the label serving first', () => {
    const f = normalizeFdcFood(fdcBranded)
    expect(f.name).toBe('Milo Activ-Go Chocolate Malt Drink')
    expect(f.brand).toBe('Nestle')
    expect(f.servings[0]).toEqual({ label: '3 tbsp (30 g)', grams: 30 })
  })
  it('converts kJ when no kcal value exists', () => {
    const f = normalizeFdcFood({ fdcId: 1, description: 'x', foodNutrients: [{ nutrientId: 1062, unitName: 'kJ', value: 418.4 }] })
    expect(f.per100g.kcal).toBe(100)
  })
  it('returns null without energy', () => {
    expect(normalizeFdcFood({ fdcId: 1, description: 'x', foodNutrients: [] })).toBeNull()
  })
})

describe('normalizeOffProduct', () => {
  it('maps nutriments, salt to sodium and first brand', () => {
    const f = normalizeOffProduct(offProduct)
    expect(f).toMatchObject({ id: 'off:9556001288844', name: 'Kaya spread', brand: 'Yeo\'s' })
    expect(f.per100g).toMatchObject({ kcal: 300, protein: 3, carbs: 55, fat: 7.5, sodiumMg: 100 })
    expect(f.servings[0]).toEqual({ label: '1 serving (15 g)', grams: 15 })
  })
  it('converts energy_100g from kJ', () => {
    const f = normalizeOffProduct({ code: '1', product_name: 'x', nutriments: { energy_100g: 836.8 } })
    expect(f.per100g.kcal).toBe(200)
  })
  it('skips products without a name or energy', () => {
    expect(normalizeOffProduct({ code: '1', nutriments: { 'energy-kcal_100g': 1 } })).toBeNull()
    expect(normalizeOffProduct({ code: '1', product_name: 'x', nutriments: {} })).toBeNull()
  })
})

describe('portion maths and merging', () => {
  it('scales per-100 g values to a portion', () => {
    const f = normalizeFdcFood(fdcChicken)
    expect(nutrientsFor(f, 150)).toMatchObject({ kcal: 180, protein: 33.8, fat: 3.9, sodiumMg: 67.5 })
  })
  it('flags implausible rows and de-duplicates', () => {
    const good = normalizeFdcFood(fdcChicken)
    const bad = { ...good, id: 'x', name: 'bad', per100g: { ...good.per100g, kcal: 900, protein: 80, fat: 80 } }
    expect(looksPlausible(good)).toBe(true)
    expect(looksPlausible(bad)).toBe(false)
    expect(mergeResults([good, good, bad], [normalizeOffProduct(offProduct)]).map((f) => f.id)).toEqual(['usda:171077', 'off:9556001288844'])
  })
})
