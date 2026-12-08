import { parseCSV } from '../services/csvParser'
import shoppingRaw from './csv/shopping_list.csv?raw'

// ─── Store colour lookup ──────────────────────────────────────────────────────
const STORE_COLOR = {
  'Village Grocer': '#2D7A3A',
  'Jaya Grocer':    '#C0392B',
  'NSK':            '#1A4FA8',
  'Cold Storage':   '#F4C430',
  'Giant':          '#E65C00',
  'Mydin':          '#4A4A4A',
  "Lotus's":        '#6A1F8A',
}

// ─── Parse CSV and group by store ─────────────────────────────────────────────
const storeMap = {}

parseCSV(shoppingRaw).forEach(r => {
  const item = {
    id: r.id,
    name: r.item_name,
    price: r.price_rm,
    checked: r.checked,
    forRecipe: r.for_recipe,
  }

  if (storeMap[r.store_name]) {
    storeMap[r.store_name].items.push(item)
  } else {
    storeMap[r.store_name] = {
      store: r.store_name,
      storeColor: STORE_COLOR[r.store_name] ?? '#888888',
      items: [item],
    }
  }
})

export const shoppingList = Object.values(storeMap)
