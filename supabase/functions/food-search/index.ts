// Search foods across USDA FoodData Central and Open Food Facts.
// Keys stay on the server; results are cached because Open Food Facts allows
// only ~10 searches per minute per IP.
import { adminClient, fail, json, OFF_USER_AGENT, readJson, serveAuthed } from '../_shared/http.ts'
import { mergeResults, normalizeFdcFood, normalizeOffProduct } from '../_shared/foodNormalize.js'

const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000

async function searchUsda(query: string) {
  const key = Deno.env.get('FDC_API_KEY')
  if (!key) return []
  const res = await fetch(`https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${encodeURIComponent(key)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query,
      dataType: ['Foundation', 'SR Legacy', 'Survey (FNDDS)', 'Branded'],
      pageSize: 20,
    }),
    signal: AbortSignal.timeout(8000),
  })
  if (!res.ok) {
    console.warn('FDC search failed', res.status)
    return []
  }
  const data = await res.json()
  return (data.foods ?? []).map(normalizeFdcFood).filter(Boolean)
}

async function searchOff(query: string) {
  const url = new URL('https://world.openfoodfacts.org/cgi/search.pl')
  url.searchParams.set('search_terms', query)
  url.searchParams.set('search_simple', '1')
  url.searchParams.set('action', 'process')
  url.searchParams.set('json', '1')
  url.searchParams.set('page_size', '15')
  url.searchParams.set('fields', 'code,product_name,product_name_en,brands,nutriments,serving_size,serving_quantity')
  const res = await fetch(url, { headers: { 'User-Agent': OFF_USER_AGENT }, signal: AbortSignal.timeout(8000) })
  if (!res.ok) {
    console.warn('OFF search failed', res.status)
    return []
  }
  const data = await res.json()
  return (data.products ?? []).map(normalizeOffProduct).filter(Boolean)
}

serveAuthed(async (req) => {
  const body = await readJson<{ query?: string }>(req, 2_000)
  const query = String(body?.query ?? '').trim().replace(/\s+/g, ' ')
  if (query.length < 2 || query.length > 60) {
    return fail(req, 400, 'bad_query', 'Search for 2 to 60 characters.')
  }
  const key = query.toLowerCase()
  const db = adminClient()

  const { data: cached } = await db.from('food_search_cache').select('results, created_at').eq('query_key', key).maybeSingle()
  if (cached && Date.now() - new Date(cached.created_at).getTime() < CACHE_TTL_MS) {
    return json(req, { results: cached.results, cached: true })
  }

  const [usda, off] = await Promise.allSettled([searchUsda(query), searchOff(query)])
  const results = mergeResults(
    usda.status === 'fulfilled' ? usda.value : [],
    off.status === 'fulfilled' ? off.value : [],
  )
  if (results.length > 0) {
    await db.from('food_search_cache').upsert({ query_key: key, results, created_at: new Date().toISOString() })
  }
  return json(req, { results, cached: false })
})
