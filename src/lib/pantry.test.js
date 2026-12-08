import { describe, expect, it } from 'vitest'
import { covers, expiryStatus, ingredientKey, matchRecipe, rankRecipes } from './pantry'

const today = new Date('2026-12-08T10:00:00')

describe('ingredientKey', () => {
  it('drops descriptors and plurals', () => {
    expect(ingredientKey('Fresh Free Range Eggs (10pk)')).toBe('egg')
    expect(ingredientKey('Chopped tomatoes')).toBe('tomato')
    expect(ingredientKey('Baby Spinach')).toBe('baby spinach')
  })
  it('maps Malay names', () => {
    expect(ingredientKey('Telur')).toBe('egg')
    expect(ingredientKey('Santan')).toBe('coconut milk')
    expect(ingredientKey('Ayam')).toBe('chicken')
    expect(ingredientKey('Bawang')).toBe('onion')
  })
})

describe('covers', () => {
  it('lets a specific pantry item cover a general ingredient, not the reverse', () => {
    expect(covers('chicken breast', 'chicken')).toBe(true)
    expect(covers('chicken', 'chicken breast')).toBe(false)
    expect(covers('rice', 'brown rice')).toBe(false)
    expect(covers('brown rice', 'rice')).toBe(true)
  })
})

describe('expiryStatus', () => {
  it('labels by days left', () => {
    expect(expiryStatus('2026-12-07', today).level).toBe('expired')
    expect(expiryStatus('2026-12-08', today).level).toBe('today')
    expect(expiryStatus('2026-12-10', today)).toMatchObject({ level: 'soon', days: 2 })
    expect(expiryStatus('2026-12-20', today).level).toBe('ok')
    expect(expiryStatus(null, today)).toBeNull()
  })
})

describe('matchRecipe', () => {
  const recipe = { ingredients: ['Chicken Breast', 'Brown Rice', 'Spinach', 'Garlic', 'Salt', 'Olive oil'] }
  it('scores what you have, ignoring staples', () => {
    const pantry = [{ name: 'chicken breast fillets' }, { name: 'Brown rice 1kg' }, { name: 'Garlic', expires_on: '2026-12-09' }]
    const m = matchRecipe(recipe, pantry, today)
    expect(m.have).toEqual(['Chicken Breast', 'Brown Rice', 'Garlic'])
    expect(m.missing).toEqual(['Spinach', 'Olive oil'])
    expect(m.percent).toBe(60)
    expect(m.usesSoon).toEqual(['Garlic'])
  })
  it('ranks by match then by expiring items used', () => {
    const r1 = { id: 1, ingredients: ['Egg', 'Spinach'] }
    const r2 = { id: 2, ingredients: ['Egg', 'Tomato'] }
    const r3 = { id: 3, ingredients: ['Beef'] }
    const ranked = rankRecipes([r3, r1, r2], [{ name: 'Eggs' }, { name: 'Tomatoes', expires_on: '2026-12-09' }, { name: 'Spinach' }], today)
    expect(ranked.map((r) => r.recipe.id)).toEqual([2, 1, 3])
  })
})
