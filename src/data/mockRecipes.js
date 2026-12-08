import { parseCSV } from '../services/csvParser'
import recipesRaw from './csv/recipes.csv?raw'
import ingredientsRaw from './csv/recipe_ingredients.csv?raw'
import stepsRaw from './csv/recipe_steps.csv?raw'

// ─── Parse CSVs ───────────────────────────────────────────────────────────────
const rawRecipes     = parseCSV(recipesRaw)
const rawIngredients = parseCSV(ingredientsRaw)
const rawSteps       = parseCSV(stepsRaw)

export const recipes = rawRecipes.map(r => {
  const id = r.id
  const ing = rawIngredients.filter(i => i.recipe_id === id)
  const steps = rawSteps
    .filter(s => s.recipe_id === id)
    .sort((a, b) => a.step_number - b.step_number)

  const missing = r.missing_ingredients
    ? String(r.missing_ingredients).split(',').map(s => s.trim()).filter(Boolean)
    : []

  return {
    id,
    name: r.name,
    cookTime: `${r.cook_time_min}m`,
    matchPercent: r.match_percent,
    aiGenerated: r.ai_generated,
    calories: r.calories,
    protein: r.protein_g,
    carbs: r.carbs_g,
    fat: r.fat_g,
    ingredients: ing.length > 0
      ? ing.filter(i => i.in_kitchen === true).map(i => i.ingredient_name)
      : [],
    missingIngredients: ing.length > 0
      ? ing.filter(i => i.in_kitchen === false).map(i => i.ingredient_name)
      : missing,
    image: r.image_url,
    steps: steps.map(s => s.instruction),
  }
})
