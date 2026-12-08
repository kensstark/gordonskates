import { GoogleGenerativeAI } from '@google/generative-ai'

function getClient() {
  const key = import.meta.env.VITE_GEMINI_API_KEY
  if (!key) throw new Error('VITE_GEMINI_API_KEY is not set. Add it to .env.local')
  return new GoogleGenerativeAI(key)
}

// ─── System prompt builder ───────────────────────────────────────────────────
function buildSystemPrompt(user, kitchen = []) {
  const kitchenStr = kitchen.length > 0
    ? kitchen.map(i => `${i.name} (${i.qty ?? i.quantity})`).join(', ')
    : 'not scanned yet'

  return `You are Gordon, an AI-powered kitchen and grocery assistant for Malaysian users. Be warm, practical, and concise (under 150 words unless asked for recipe detail or a plan).

USER PROFILE
Name: ${user.name || 'there'}
Goals: ${user.goals?.join(', ') || 'healthy eating'}
Activity: ${user.lifestyle?.activityLevel || 'Moderately Active'}
Cooking skill: ${user.lifestyle?.cookingSkill || 'Intermediate'}
Household size: ${user.lifestyle?.householdSize || 2}
Weekly grocery budget: ${user.lifestyle?.weeklyBudget || 'RM150–RM200'}
Shopping frequency: ${user.lifestyle?.shoppingFrequency || 'Weekly'}
Preferred stores: ${user.preferredStores?.join(', ') || 'Village Grocer, Jaya Grocer, NSK'}
Calorie target: ${user.calorieTarget || 2000} kcal/day
Protein target: ${user.proteinTarget || 150}g/day

CURRENT KITCHEN INVENTORY
${kitchenStr}

RULES
- Always use RM (Malaysian Ringgit) for prices.
- Reference Malaysian grocery stores: Village Grocer, Jaya Grocer, NSK, Mydin, Cold Storage, Giant, Lotus's.
- Tailor recipe suggestions to what is already in the kitchen inventory.
- Keep shopping recommendations budget-conscious and specific.
- Use metric measurements for recipes.
- If suggesting a meal plan, structure it as Breakfast / Lunch / Dinner.`
}

// ─── Ask Gordon chat ─────────────────────────────────────────────────────────
export async function sendMessage(conversationMessages, user, kitchen) {
  const genAI = getClient()
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    systemInstruction: buildSystemPrompt(user, kitchen),
  })

  const history = conversationMessages.slice(0, -1).map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }))

  const lastMsg = conversationMessages[conversationMessages.length - 1]
  const chat = model.startChat({ history })
  const result = await chat.sendMessage(lastMsg.content)
  return result.response.text()
}

// ─── Generate daily meal plan ────────────────────────────────────────────────
export async function generateMealPlan(user, kitchen) {
  const genAI = getClient()
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' })

  const kitchenStr = kitchen.length > 0
    ? kitchen.map(i => `${i.name} (${i.qty ?? i.quantity})`).join(', ')
    : 'varied ingredients'

  const prompt = `Create a personalised meal plan for today for ${user.name || 'me'}.

Goals: ${user.goals?.join(', ') || 'healthy eating'}
Calorie target: ${user.calorieTarget || 2000} kcal
Protein target: ${user.proteinTarget || 150}g
Budget: ${user.lifestyle?.weeklyBudget || 'RM150–RM200'} weekly
Kitchen has: ${kitchenStr}
Cooking skill: ${user.lifestyle?.cookingSkill || 'Intermediate'}

Return ONLY valid JSON, no markdown, no explanation:
{
  "breakfast": { "name": "...", "description": "...", "calories": 0, "protein": 0, "cookTime": "...", "matchScore": 0 },
  "lunch":     { "name": "...", "description": "...", "calories": 0, "protein": 0, "cookTime": "...", "matchScore": 0 },
  "dinner":    { "name": "...", "description": "...", "calories": 0, "protein": 0, "cookTime": "...", "matchScore": 0 }
}

matchScore is 0–100 indicating how much of the recipe uses existing kitchen inventory.`

  const result = await model.generateContent(prompt)
  const text = result.response.text().trim()
  const clean = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
  return JSON.parse(clean)
}

// ─── Optimise grocery trip route ─────────────────────────────────────────────
export async function optimiseTrip(shoppingList) {
  const genAI = getClient()
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' })

  const listStr = shoppingList
    .map(g => `${g.store}: ${g.items.map(i => i.name).join(', ')}`)
    .join('\n')

  const prompt = `You are a Malaysian grocery trip optimiser. Given this shopping list grouped by store, suggest the optimal route and estimate total cost and savings.

Shopping list:
${listStr}

Return ONLY valid JSON (no markdown, no explanation):
{
  "route": ["Store Name (Xkm)"],
  "estimatedTime": "X mins",
  "estimatedCost": 0.00,
  "savings": 0.00
}

Use RM prices. Base estimates on typical Malaysian grocery store distances and traffic in Kuala Lumpur.`

  const result = await model.generateContent(prompt)
  const text = result.response.text().trim()
  const clean = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
  return JSON.parse(clean)
}
