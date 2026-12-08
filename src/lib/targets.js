// Daily energy and macro targets.
// BMR: Mifflin-St Jeor (1990). TDEE = BMR x activity factor.
// Protein: 1.6 g/kg when building muscle, 1.2 g/kg when losing weight,
// 1.0 g/kg otherwise (above the 0.8 g/kg RDA). Fat: 30% of energy.
// Carbs: the remainder. Results are rounded for display.

export const ACTIVITY = {
  sedentary: { label: 'Mostly sitting', factor: 1.2 },
  light: { label: 'Light exercise 1-3 days a week', factor: 1.375 },
  moderate: { label: 'Moderate exercise 3-5 days a week', factor: 1.55 },
  very: { label: 'Hard exercise 6-7 days a week', factor: 1.725 },
  extra: { label: 'Physical job or training twice a day', factor: 1.9 },
}

export const GOALS = [
  { id: 'lose_weight', label: 'Lose weight', icon: '⚖️' },
  { id: 'gain_muscle', label: 'Build muscle', icon: '💪' },
  { id: 'maintain', label: 'Maintain weight', icon: '🎯' },
  { id: 'eat_healthier', label: 'Eat healthier', icon: '🥗' },
  { id: 'save_money', label: 'Spend less on food', icon: '💰' },
  { id: 'reduce_waste', label: 'Waste less food', icon: '♻️' },
]

export function ageFromBirthYear(birthYear, now = new Date()) {
  if (!birthYear) return null
  return now.getFullYear() - birthYear
}

export function bmr({ sex, weightKg, heightCm, age }) {
  if (!weightKg || !heightCm || !age) return null
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age
  if (sex === 'male') return base + 5
  if (sex === 'female') return base - 161
  return base - 78 // midpoint when sex is not given
}

export function computeTargets(profile, now = new Date()) {
  const age = ageFromBirthYear(profile.birthYear, now)
  if (age != null && age < 18) return { ok: false, reason: 'under18' }
  const b = bmr({ sex: profile.sex, weightKg: profile.weightKg, heightCm: profile.heightCm, age })
  if (b == null) return { ok: false, reason: 'missing' }

  const factor = ACTIVITY[profile.activityLevel]?.factor ?? 1.375
  let kcal = b * factor
  const goals = profile.goals ?? []
  if (goals.includes('lose_weight')) kcal -= 500
  else if (goals.includes('gain_muscle')) kcal += 250

  // Never recommend below a safe floor without professional supervision.
  const floor = profile.sex === 'male' ? 1500 : 1200
  kcal = Math.max(kcal, floor)

  const proteinPerKg = goals.includes('gain_muscle') ? 1.6 : goals.includes('lose_weight') ? 1.2 : 1.0
  const protein = profile.weightKg * proteinPerKg
  const fat = (kcal * 0.3) / 9
  const carbs = Math.max(0, (kcal - protein * 4 - fat * 9) / 4)

  return {
    ok: true,
    kcal: Math.round(kcal / 10) * 10,
    protein: Math.round(protein),
    carbs: Math.round(carbs),
    fat: Math.round(fat),
  }
}

export const lbToKg = (lb) => Math.round(lb * 0.45359237 * 10) / 10
export const kgToLb = (kg) => Math.round((kg / 0.45359237) * 10) / 10
export const ftInToCm = (ft, inch) => Math.round((ft * 30.48 + inch * 2.54) * 10) / 10
export function cmToFtIn(cm) {
  const totalIn = cm / 2.54
  const ft = Math.floor(totalIn / 12)
  return { ft, inch: Math.round(totalIn - ft * 12) }
}
