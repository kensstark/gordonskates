import { describe, expect, it } from 'vitest'
import { bmr, cmToFtIn, computeTargets, ftInToCm, lbToKg } from './targets'

const now = new Date('2026-06-01')

describe('bmr (Mifflin-St Jeor)', () => {
  it('matches the published formula for men and women', () => {
    // 10*70 + 6.25*175 - 5*30 = 1643.75
    expect(bmr({ sex: 'male', weightKg: 70, heightCm: 175, age: 30 })).toBeCloseTo(1648.75)
    expect(bmr({ sex: 'female', weightKg: 70, heightCm: 175, age: 30 })).toBeCloseTo(1482.75)
  })
  it('returns null when data is missing', () => {
    expect(bmr({ sex: 'male', weightKg: 70, heightCm: null, age: 30 })).toBeNull()
  })
})

describe('computeTargets', () => {
  const base = { sex: 'male', birthYear: 1996, heightCm: 175, weightKg: 70, activityLevel: 'moderate', goals: [] }

  it('scales BMR by activity and splits macros', () => {
    const t = computeTargets(base, now)
    expect(t.ok).toBe(true)
    expect(t.kcal).toBe(2560) // 1648.75 * 1.55 = 2555.6 → 2560
    expect(t.protein).toBe(70)
    expect(t.fat).toBe(Math.round((2555.5625 * 0.3) / 9))
    const kcalFromMacros = t.protein * 4 + t.carbs * 4 + t.fat * 9
    expect(Math.abs(kcalFromMacros - t.kcal)).toBeLessThan(15)
  })

  it('applies a deficit for weight loss but never below the safety floor', () => {
    const t = computeTargets({ ...base, goals: ['lose_weight'] }, now)
    expect(t.kcal).toBe(2060)
    const small = computeTargets({ sex: 'female', birthYear: 1950, heightCm: 150, weightKg: 45, activityLevel: 'sedentary', goals: ['lose_weight'] }, now)
    expect(small.kcal).toBe(1200)
  })

  it('raises protein for muscle gain', () => {
    expect(computeTargets({ ...base, goals: ['gain_muscle'] }, now).protein).toBe(112)
  })

  it('refuses to compute for under-18s and when data is missing', () => {
    expect(computeTargets({ ...base, birthYear: 2012 }, now)).toEqual({ ok: false, reason: 'under18' })
    expect(computeTargets({ ...base, weightKg: null }, now)).toEqual({ ok: false, reason: 'missing' })
  })
})

describe('unit conversions', () => {
  it('converts imperial to metric and back', () => {
    expect(lbToKg(165)).toBe(74.8)
    expect(ftInToCm(5, 8)).toBe(172.7)
    expect(cmToFtIn(172.7)).toEqual({ ft: 5, inch: 8 })
  })
})
