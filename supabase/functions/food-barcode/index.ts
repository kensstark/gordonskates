// Look up a packaged product by barcode on Open Food Facts.
import { fail, json, OFF_USER_AGENT, readJson, serveAuthed } from '../_shared/http.ts'
import { normalizeOffProduct } from '../_shared/foodNormalize.js'

serveAuthed(async (req) => {
  const body = await readJson<{ barcode?: string }>(req, 500)
  const barcode = String(body?.barcode ?? '').trim()
  if (!/^[0-9]{6,14}$/.test(barcode)) return fail(req, 400, 'bad_barcode', 'That barcode does not look right.')

  const url = `https://world.openfoodfacts.org/api/v2/product/${barcode}.json?fields=code,product_name,product_name_en,brands,nutriments,serving_size,serving_quantity`
  const res = await fetch(url, { headers: { 'User-Agent': OFF_USER_AGENT }, signal: AbortSignal.timeout(8000) })
  if (res.status === 404) return json(req, { food: null })
  if (!res.ok) return fail(req, 502, 'upstream', 'The product database is not responding. Try again soon.')
  const data = await res.json()
  const food = data.status === 1 ? normalizeOffProduct({ ...data.product, code: barcode }) : null
  return json(req, { food })
})
