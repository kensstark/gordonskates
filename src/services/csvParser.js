/**
 * Minimal CSV parser that handles quoted fields (including commas inside quotes).
 * Auto-coerces: "true"/"false" → boolean, numeric strings → number.
 * Returns an array of plain objects keyed by the header row.
 */
function parseRow(line) {
  const cols = []
  let cur = ''
  let inQ = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') { inQ = !inQ; continue }
    if (ch === ',' && !inQ) { cols.push(cur); cur = ''; continue }
    cur += ch
  }
  cols.push(cur)
  return cols.map(c => c.trim())
}

function coerce(v) {
  if (v === 'true') return true
  if (v === 'false') return false
  if (v !== '' && !isNaN(v)) return Number(v)
  return v
}

export function parseCSV(raw) {
  const lines = raw.trim().split('\n').filter(l => l.trim())
  const headers = parseRow(lines[0])
  return lines.slice(1).map(line => {
    const vals = parseRow(line)
    const row = {}
    headers.forEach((h, i) => { row[h] = coerce(vals[i] ?? '') })
    return row
  })
}
