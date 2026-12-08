import { GoogleGenerativeAI } from '@google/generative-ai'

function getClient() {
  const key = import.meta.env.VITE_GEMINI_API_KEY
  if (!key) throw new Error('VITE_GEMINI_API_KEY is not set. Add it to .env.local')
  return new GoogleGenerativeAI(key)
}

// ─── Capture a photo via Capacitor and return base64 ─────────────────────────
export async function capturePhoto(source) {
  const { Camera, CameraResultType } = await import('@capacitor/camera')
  const photo = await Camera.getPhoto({
    resultType: CameraResultType.Base64,
    source,
    quality: 85,
    allowEditing: false,
  })
  return { base64: photo.base64String, mimeType: `image/${photo.format || 'jpeg'}` }
}

// ─── Send image to Gemini Vision and return detected ingredients ──────────────
export async function scanKitchenImage(base64, mimeType, location = 'fridge') {
  const genAI = getClient()
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' })

  const prompt = `You are scanning a kitchen ${location} for food ingredients. Identify every visible food item, ingredient, or grocery product in the image.

Return ONLY a valid JSON array with no markdown fences or explanation:
[
  { "id": "slug", "name": "Display Name", "qty": "amount", "category": "Category", "icon": "🍗" }
]

Rules:
- id: lowercase hyphen-slug of the name (e.g. "chicken-breast")
- name: clean readable name (e.g. "Chicken Breast", "Brown Eggs")
- qty: best-guess quantity visible (e.g. "6", "1L", "half bag", "3 cans")
- category: exactly one of Protein | Vegetables | Carbs | Dairy | Fats | Flavour | Other
- icon: single most relevant food emoji
- Only include clearly visible food items — skip packaging clutter, containers, or non-food items
- If the image is unclear or not a ${location}, return an empty array []`

  const result = await model.generateContent([
    prompt,
    { inlineData: { mimeType, data: base64 } },
  ])

  const text = result.response.text().trim()
  const clean = text.replace(/^```json\n?/g, '').replace(/^```\n?/g, '').replace(/```$/g, '').trim()
  const items = JSON.parse(clean)
  if (!Array.isArray(items)) throw new Error('Gemini returned unexpected format')
  return items
}

// ─── Combined: capture + scan ─────────────────────────────────────────────────
export async function captureAndScan(source, location = 'fridge') {
  const { base64, mimeType } = await capturePhoto(source)
  if (!base64) throw new Error('No image captured')
  const items = await scanKitchenImage(base64, mimeType, location)
  return { items, usedAI: true }
}
