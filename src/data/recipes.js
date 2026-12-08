// Starter recipe library, used for pantry matching.
// Nutrition figures in recipes.csv are estimates from the original prototype
// and are shown as estimates until they are recomputed from USDA data.
import { parseCSV } from '../services/csvParser'
import recipesRaw from './csv/recipes.csv?raw'
import ingredientsRaw from './csv/recipe_ingredients.csv?raw'
import stepsRaw from './csv/recipe_steps.csv?raw'

const rawIngredients = parseCSV(ingredientsRaw)
const rawSteps = parseCSV(stepsRaw)

export const recipes = parseCSV(recipesRaw).map((r) => ({
  id: String(r.id),
  name: r.name,
  cookTimeMin: r.cook_time_min,
  difficulty: r.difficulty,
  servings: r.servings,
  mealType: r.meal_type,
  image: r.image_url,
  estimate: { kcal: r.calories, protein: r.protein_g, carbs: r.carbs_g, fat: r.fat_g },
  ingredients: rawIngredients
    .filter((i) => i.recipe_id === r.id)
    .map((i) => ({ name: i.ingredient_name, quantity: i.quantity, unit: i.unit, category: i.category })),
  steps: rawSteps
    .filter((s) => s.recipe_id === r.id)
    .sort((a, b) => a.step_number - b.step_number)
    .map((s) => s.instruction),
}))

export const getRecipe = (id) => recipes.find((r) => r.id === String(id)) ?? null
