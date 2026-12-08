import { parseCSV } from '../services/csvParser'
import usersRaw from './csv/users.csv?raw'

// ─── All users from CSV ───────────────────────────────────────────────────────
export const allUsers = parseCSV(usersRaw).map(r => ({
  id: r.id,
  name: r.name,
  email: r.email,
  goals: String(r.goals).split(',').map(s => s.trim()).filter(Boolean),
  bodyMetrics: {
    dob: r.dob,
    gender: r.gender,
    heightFt: r.height_ft,
    heightIn: r.height_in,
    weightLbs: r.weight_lbs,
  },
  lifestyle: {
    activityLevel: r.activity_level,
    cookingSkill: r.cooking_skill,
    householdSize: r.household_size,
    weeklyBudget: r.weekly_budget_rm,
    shoppingFrequency: r.shopping_frequency,
  },
  preferredStores: String(r.preferred_stores).split(',').map(s => s.trim()).filter(Boolean),
  calorieTarget: r.calorie_target,
  proteinTarget: r.protein_target_g,
}))

// ─── Primary user (first record in CSV) ──────────────────────────────────────
export const user = allUsers[0] ?? null
