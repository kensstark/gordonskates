export const MEALS = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'snack', label: 'Snacks' },
]

export function mealForHour(h) {
  if (h < 11) return 'breakfast'
  if (h < 15) return 'lunch'
  if (h < 21) return 'dinner'
  return 'snack'
}

export function sumLogs(logs) {
  const t = logs.reduce((acc, l) => ({
    kcal: acc.kcal + Number(l.kcal || 0),
    protein: acc.protein + Number(l.protein_g || 0),
    carbs: acc.carbs + Number(l.carbs_g || 0),
    fat: acc.fat + Number(l.fat_g || 0),
  }), { kcal: 0, protein: 0, carbs: 0, fat: 0 })
  return Object.fromEntries(Object.entries(t).map(([k, v]) => [k, Math.round(v * 10) / 10]))
}
