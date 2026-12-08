import { parseCSV } from '../services/csvParser'
import inventoryRaw from './csv/kitchen_inventory.csv?raw'

// ─── Format quantity display from CSV columns ─────────────────────────────────
function formatQty(qty, unit) {
  if (['g', 'ml', 'L', 'kg'].includes(unit)) return `${qty}${unit}`
  if (unit === 'pcs') return String(qty)
  return `${qty} ${unit}`
}

// ─── Parse CSV and export as inventory ───────────────────────────────────────
export const inventory = parseCSV(inventoryRaw).map(r => ({
  id: r.id,
  name: r.name,
  quantity: formatQty(r.quantity, r.unit),
  category: r.category,
  daysLeft: r.days_until_expiry,
  lowStock: r.low_stock,
}))
