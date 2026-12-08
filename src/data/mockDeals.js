import { parseCSV } from '../services/csvParser'
import dealsRaw from './csv/deals.csv?raw'
import storesRaw from './csv/stores.csv?raw'

// ─── Store metadata lookup ────────────────────────────────────────────────────
const STORE_META = {
  'Village Grocer': { logo: '🟢', color: '#2D7A3A' },
  'Jaya Grocer':    { logo: '🔴', color: '#C0392B' },
  'NSK':            { logo: '🔵', color: '#1A4FA8' },
  'Cold Storage':   { logo: '🟡', color: '#F4C430' },
  'Giant':          { logo: '🟠', color: '#E65C00' },
  'Mydin':          { logo: '⚪', color: '#4A4A4A' },
  "Lotus's":        { logo: '🟣', color: '#6A1F8A' },
}

function formatExpiry(days) {
  if (days === 0) return 'Today only'
  if (days === 1) return 'Tomorrow'
  return `${days} days`
}

// ─── Parse CSV deals ──────────────────────────────────────────────────────────
export const deals = parseCSV(dealsRaw).map(r => ({
  id: r.id,
  store: r.store_name,
  storeLogo: STORE_META[r.store_name]?.logo ?? '🏪',
  storeColor: STORE_META[r.store_name]?.color ?? '#888888',
  product: r.product_name,
  dealPrice: r.deal_price_rm,
  originalPrice: r.original_price_rm,
  relevanceTag: r.relevance_tag,
  nutritionScore: r.nutrition_score,
  image: r.image_url,
  expiresIn: formatExpiry(r.expires_in_days),
}))

// ─── Parse CSV stores ─────────────────────────────────────────────────────────
export const stores = parseCSV(storesRaw).map(r => ({
  id: r.id,
  name: r.name,
  distance: `${r.distance_km}km`,
  rating: r.rating,
  deals: r.active_deals_count,
  address: r.address,
}))
