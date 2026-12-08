import { describe, expect, it } from 'vitest'
import { mealForHour, sumLogs } from './totals'

describe('totals', () => {
  it('sums logged nutrients', () => {
    expect(sumLogs([
      { kcal: 100.25, protein_g: 10, carbs_g: 5, fat_g: 1 },
      { kcal: '200', protein_g: '2.5', carbs_g: 0, fat_g: null },
    ])).toEqual({ kcal: 300.3, protein: 12.5, carbs: 5, fat: 1 })
  })
  it('picks a meal from the hour', () => {
    expect(mealForHour(8)).toBe('breakfast')
    expect(mealForHour(13)).toBe('lunch')
    expect(mealForHour(19)).toBe('dinner')
    expect(mealForHour(23)).toBe('snack')
  })
})
