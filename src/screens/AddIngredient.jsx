import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Camera, Search, Mic, Plus, AlertTriangle, Sparkles, ImagePlus, RefreshCw } from 'lucide-react'
import { CameraSource } from '@capacitor/camera'
import { Capacitor } from '@capacitor/core'
import BottomNav from '../components/BottomNav'
import { useApp } from '../context/AppContext'
import { inventory as mockInventory } from '../services/db'
import { captureAndScan } from '../services/visionAI'

const isNative = Capacitor.isNativePlatform()

// ─── Category metadata ────────────────────────────────────────────────────────
const CAT_ICON = {
  Protein: '🍗', Vegetables: '🥬', Carbs: '🌾',
  Dairy: '🥛', Fats: '🫒', Flavour: '🧄', Other: '🍎',
}
const CATS = ['All', 'Protein', 'Vegetables', 'Dairy', 'Carbs', 'Fats', 'Flavour', 'Other']

// Fridge vs Pantry heuristic
const FRIDGE_CATS = new Set(['Protein', 'Dairy', 'Vegetables', 'Other'])

// ─── Normalise items from both data sources ───────────────────────────────────
function normalise(item) {
  return {
    id: String(item.id),
    name: item.name,
    quantity: item.qty ?? item.quantity ?? '',
    category: item.category ?? 'Other',
    icon: item.icon ?? CAT_ICON[item.category] ?? '🧺',
    daysLeft: item.daysLeft ?? null,
    lowStock: item.lowStock ?? false,
    location: FRIDGE_CATS.has(item.category) ? 'Fridge' : 'Pantry',
  }
}

function buildInventory(kitchenItems, fallbackInventory) {
  const base = kitchenItems.length > 0 ? kitchenItems : fallbackInventory
  const normalized = base.map(normalise)
  // If we used onboarding items, also blend in mock daysLeft/lowStock by name
  if (kitchenItems.length > 0) {
    const mockByName = Object.fromEntries(fallbackInventory.map(i => [i.name, i]))
    return normalized.map(item => {
      const mock = mockByName[item.name]
      return mock ? { ...item, daysLeft: mock.daysLeft, lowStock: mock.lowStock } : item
    })
  }
  return normalized
}

// ─── Common ingredients for manual add ───────────────────────────────────────
const commonIngredients = [
  { id: 1,  name: 'Chicken Breast', cat: 'Protein'    },
  { id: 2,  name: 'Eggs',           cat: 'Protein'    },
  { id: 3,  name: 'Spinach',        cat: 'Vegetables' },
  { id: 4,  name: 'Broccoli',       cat: 'Vegetables' },
  { id: 5,  name: 'Brown Rice',     cat: 'Carbs'      },
  { id: 6,  name: 'Oats',           cat: 'Carbs'      },
  { id: 7,  name: 'Greek Yoghurt',  cat: 'Dairy'      },
  { id: 8,  name: 'Milk',           cat: 'Dairy'      },
  { id: 9,  name: 'Olive Oil',      cat: 'Fats'       },
  { id: 10, name: 'Almonds',        cat: 'Fats'       },
  { id: 11, name: 'Sweet Potato',   cat: 'Carbs'      },
  { id: 12, name: 'Canned Tuna',    cat: 'Protein'    },
  { id: 13, name: 'Cheddar Cheese', cat: 'Dairy'      },
  { id: 14, name: 'Garlic',         cat: 'Flavour'    },
]

function expiryLabel(days) {
  if (days === null) return null
  if (days <= 1) return { text: 'Expiring today', color: 'text-red-500 bg-red-50' }
  if (days <= 3) return { text: `${days}d left`, color: 'text-gs-orange bg-gs-orange-pale' }
  if (days <= 7) return { text: `${days}d left`, color: 'text-gs-gray bg-cream-dark' }
  return null
}

export default function AddIngredient() {
  const navigate = useNavigate()
  const { kitchen, updateKitchen } = useApp()
  const [mainTab, setMainTab] = useState('inventory')   // 'inventory' | 'add'
  const [addTab, setAddTab] = useState('manual')         // 'camera' | 'manual' | 'voice'
  const [category, setCategory] = useState('All')
  const [selected, setSelected] = useState([])
  const [listening, setListening] = useState(false)
  const [removeId, setRemoveId] = useState(null)
  // Camera scan state
  const [scanStatus, setScanStatus] = useState('idle')  // 'idle' | 'scanning' | 'done'
  const [scanMsg, setScanMsg] = useState('')
  const [scannedItems, setScannedItems] = useState([])
  const [selectedScan, setSelectedScan] = useState([])
  const [scanUsedAI, setScanUsedAI] = useState(false)

  const items = buildInventory(kitchen, mockInventory)

  const filtered = category === 'All'
    ? items
    : items.filter(i => i.category === category)

  const fridgeItems  = filtered.filter(i => i.location === 'Fridge')
  const pantryItems  = filtered.filter(i => i.location === 'Pantry')
  const lowStockCount = items.filter(i => i.lowStock || (i.daysLeft !== null && i.daysLeft <= 2)).length

  const toggleSelect = (id) =>
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])

  const handleRemove = async (id) => {
    const updated = kitchen.filter(i => String(i.id) !== id)
    await updateKitchen(updated)
    setRemoveId(null)
  }

  const doScan = async (source) => {
    setScanStatus('scanning')
    setScanMsg('Opening camera…')
    setScannedItems([])
    setSelectedScan([])
    try {
      setScanMsg('Gordon is scanning your kitchen…')
      const { items, usedAI } = await captureAndScan(source, 'fridge')
      setScannedItems(items)
      setSelectedScan(items.map(i => i.id || i.name))
      setScanUsedAI(usedAI)
      setScanStatus('done')
    } catch {
      setScanStatus('idle')
    }
  }

  const toggleScanItem = (id) =>
    setSelectedScan(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])

  const handleAddScanned = async () => {
    const toAdd = scannedItems
      .filter(i => selectedScan.includes(i.id || i.name))
      .map(i => ({ ...i, id: i.id || i.name.toLowerCase().replace(/\s+/g, '-') }))
    const existingNames = new Set(kitchen.map(k => k.name))
    const newItems = toAdd.filter(i => !existingNames.has(i.name))
    await updateKitchen([...kitchen, ...newItems])
    setScannedItems([])
    setSelectedScan([])
    setScanStatus('idle')
    setMainTab('inventory')
  }

  const handleAddManual = async () => {
    const toAdd = commonIngredients
      .filter(i => selected.includes(i.id))
      .map(i => ({ id: String(i.id), name: i.name, qty: '1 unit', category: i.cat, icon: CAT_ICON[i.cat] ?? '🧺' }))
    const existingNames = new Set(kitchen.map(k => k.name))
    const newItems = toAdd.filter(i => !existingNames.has(i.name))
    await updateKitchen([...kitchen, ...newItems])
    setSelected([])
    setMainTab('inventory')
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-cream flex flex-col pb-24"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-14 pb-3">
        <div>
          <h1 className="font-serif text-3xl text-gs-brown">Your Kitchen</h1>
          <p className="text-xs text-gs-gray mt-0.5">{items.length} items tracked</p>
        </div>
        <button onClick={() => navigate('/home')} className="p-2 bg-gs-card rounded-full">
          <X size={18} className="text-gs-brown" />
        </button>
      </div>

      {/* Low stock alert */}
      {lowStockCount > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-5 mb-3 flex items-center gap-2 bg-gs-orange-pale rounded-2xl px-4 py-2.5"
        >
          <AlertTriangle size={14} className="text-gs-orange flex-shrink-0" />
          <p className="text-xs font-semibold text-gs-orange">
            {lowStockCount} item{lowStockCount > 1 ? 's' : ''} expiring soon or running low
          </p>
        </motion.div>
      )}

      {/* Main tabs */}
      <div className="px-5 mb-4">
        <div className="flex bg-cream-dark rounded-full p-1">
          {[['inventory', 'Inventory'], ['add', '+ Add Items']].map(([id, label]) => (
            <button
              key={id}
              onClick={() => setMainTab(id)}
              className={`flex-1 py-2.5 rounded-full text-sm font-semibold transition-all ${
                mainTab === id ? 'bg-white text-gs-brown shadow-sm' : 'text-gs-gray'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* ── INVENTORY TAB ── */}
        {mainTab === 'inventory' && (
          <motion.div
            key="inventory"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            className="flex-1 px-5 overflow-y-auto space-y-5"
          >
            {/* Category filter */}
            <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
              {CATS.map(cat => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`flex-shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                    category === cat ? 'bg-gs-brown text-white' : 'bg-gs-card text-gs-gray'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {filtered.length === 0 ? (
              <div className="flex flex-col items-center py-16 gap-3">
                <span className="text-5xl">🧺</span>
                <p className="text-gs-gray text-sm text-center">
                  Nothing in this category yet.
                </p>
                <button
                  onClick={() => setMainTab('add')}
                  className="text-gs-orange text-sm font-semibold"
                >
                  + Add items
                </button>
              </div>
            ) : (
              <>
                {/* Fridge section */}
                {fridgeItems.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-lg">🧊</span>
                      <p className="text-xs font-semibold text-gs-gray uppercase tracking-wide">Fridge</p>
                      <span className="text-xs text-gs-gray">· {fridgeItems.length} items</span>
                    </div>
                    <div className="space-y-2">
                      {fridgeItems.map(item => (
                        <InventoryRow
                          key={item.id}
                          item={item}
                          onRemove={kitchen.length > 0 ? () => setRemoveId(item.id) : null}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Pantry section */}
                {pantryItems.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-lg">🗄️</span>
                      <p className="text-xs font-semibold text-gs-gray uppercase tracking-wide">Pantry</p>
                      <span className="text-xs text-gs-gray">· {pantryItems.length} items</span>
                    </div>
                    <div className="space-y-2">
                      {pantryItems.map(item => (
                        <InventoryRow
                          key={item.id}
                          item={item}
                          onRemove={kitchen.length > 0 ? () => setRemoveId(item.id) : null}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </motion.div>
        )}

        {/* ── ADD ITEMS TAB ── */}
        {mainTab === 'add' && (
          <motion.div
            key="add"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            className="flex-1 px-5 overflow-y-auto"
          >
            {/* Add-method sub-tabs */}
            <div className="flex bg-cream-dark rounded-full p-1 mb-5">
              {[
                { id: 'camera', icon: Camera, label: 'Camera' },
                { id: 'manual', icon: Search,  label: 'Manual' },
                { id: 'voice',  icon: Mic,     label: 'Voice'  },
              ].map(({ id, icon: Icon, label }) => (
                <button
                  key={id}
                  onClick={() => setAddTab(id)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-full text-xs font-semibold transition-all ${
                    addTab === id ? 'bg-white text-gs-brown shadow-sm' : 'text-gs-gray'
                  }`}
                >
                  <Icon size={13} />
                  {label}
                </button>
              ))}
            </div>

            {/* Camera */}
            {addTab === 'camera' && (
              <div className="flex flex-col">
                {/* Viewfinder */}
                <div
                  className="relative w-full rounded-3xl overflow-hidden mb-4"
                  style={{ background: '#1C0F0A', aspectRatio: '4/3' }}
                >
                  {/* Grid overlay */}
                  <div className="absolute inset-0 grid grid-cols-3 opacity-10">
                    {Array.from({ length: 9 }).map((_, i) => <div key={i} className="border border-white" />)}
                  </div>
                  {/* Corner guides */}
                  {['tl','tr','bl','br'].map(c => (
                    <div key={c} className={`absolute w-7 h-7 border-white border-2 ${
                      c==='tl'?'top-3 left-3 rounded-tl-xl border-r-0 border-b-0':
                      c==='tr'?'top-3 right-3 rounded-tr-xl border-l-0 border-b-0':
                      c==='bl'?'bottom-3 left-3 rounded-bl-xl border-r-0 border-t-0':
                               'bottom-3 right-3 rounded-br-xl border-l-0 border-t-0'}`} />
                  ))}
                  {/* Scan line */}
                  {scanStatus === 'scanning' && (
                    <motion.div
                      initial={{ top: '10%' }}
                      animate={{ top: ['10%','90%','10%'] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute left-0 right-0 h-0.5 bg-gs-orange"
                      style={{ boxShadow: '0 0 12px 3px rgba(212,98,42,0.7)' }}
                    />
                  )}
                  {scanStatus === 'scanning' && (
                    <motion.div animate={{ opacity: [0.3,1,0.3] }} transition={{ duration: 1, repeat: Infinity }}
                      className="absolute inset-0 border-4 border-gs-orange rounded-3xl pointer-events-none" />
                  )}
                  {/* Centre state */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6">
                    {scanStatus === 'idle' && (
                      <>
                        <Camera size={32} className="text-white opacity-50" />
                        <p className="text-white text-xs opacity-50 font-medium text-center">Point at your fridge or pantry shelf</p>
                      </>
                    )}
                    {scanStatus === 'scanning' && (
                      <motion.div animate={{ opacity: [0.7,1,0.7] }} transition={{ duration: 0.8, repeat: Infinity }}
                        className="flex flex-col items-center gap-2">
                        <Sparkles size={24} className="text-gs-orange" />
                        <p className="text-white text-xs font-semibold text-center">{scanMsg}</p>
                      </motion.div>
                    )}
                    {scanStatus === 'done' && (
                      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                        className="flex flex-col items-center gap-1">
                        <div className="w-10 h-10 rounded-full bg-gs-green flex items-center justify-center">
                          <span className="text-white text-lg">✓</span>
                        </div>
                        <p className="text-white text-xs font-semibold">
                          {scannedItems.length} item{scannedItems.length !== 1 ? 's' : ''} detected
                        </p>
                        {scanUsedAI && (
                          <div className="flex items-center gap-1 bg-gs-orange/20 rounded-full px-2 py-0.5 mt-1">
                            <Sparkles size={9} className="text-gs-orange" />
                            <span className="text-[9px] text-gs-orange font-semibold">AI scan</span>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </div>
                </div>

                {/* Scan buttons */}
                {scanStatus === 'scanning' ? (
                  <div className="flex items-center justify-center gap-2 bg-gs-card rounded-full py-3.5 mb-4">
                    <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>
                      <RefreshCw size={14} className="text-gs-orange" />
                    </motion.div>
                    <span className="text-sm font-semibold text-gs-brown">Scanning with AI…</span>
                  </div>
                ) : scanStatus === 'idle' ? (
                  <div className="space-y-2 mb-4">
                    <div className="flex gap-3">
                      <motion.button whileTap={{ scale: 0.97 }} onClick={() => doScan(CameraSource.Camera)}
                        className="flex-1 bg-gs-orange text-white font-semibold rounded-full py-3.5 text-sm flex items-center justify-center gap-2">
                        <Camera size={16} /> Take Photo
                      </motion.button>
                      <motion.button whileTap={{ scale: 0.97 }} onClick={() => doScan(CameraSource.Photos)}
                        className="flex-1 border-2 border-gs-orange text-gs-orange font-semibold rounded-full py-3.5 text-sm flex items-center justify-center gap-2">
                        <ImagePlus size={16} /> Upload
                      </motion.button>
                    </div>
                    <p className="text-xs text-gs-gray text-center">Gordon AI will identify your ingredients automatically</p>
                  </div>
                ) : null}

                {/* Detected results */}
                {scanStatus === 'done' && scannedItems.length > 0 && (
                  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-sm font-semibold text-gs-brown">Tap to select items to add</p>
                      <button onClick={() => setScanStatus('idle')} className="text-xs text-gs-orange font-semibold flex items-center gap-1">
                        <Camera size={12} /> Rescan
                      </button>
                    </div>
                    {scannedItems.map(item => {
                      const id = item.id || item.name
                      const checked = selectedScan.includes(id)
                      return (
                        <button key={id} onClick={() => toggleScanItem(id)}
                          className={`w-full flex items-center gap-3 rounded-2xl px-4 py-3 transition-all ${
                            checked ? 'bg-gs-orange/10 border border-gs-orange' : 'bg-cream-dark'
                          }`}>
                          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                            checked ? 'border-gs-orange bg-gs-orange' : 'border-gs-gray-light'
                          }`}>
                            {checked && <span className="text-white text-[10px]">✓</span>}
                          </div>
                          <span className="text-xl flex-shrink-0">{item.icon}</span>
                          <div className="flex-1 text-left">
                            <p className="text-sm font-semibold text-gs-brown">{item.name}</p>
                            <p className="text-xs text-gs-gray">{item.qty} · {item.category}</p>
                          </div>
                        </button>
                      )
                    })}
                    {selectedScan.length > 0 && (
                      <motion.button whileTap={{ scale: 0.97 }} onClick={handleAddScanned}
                        className="w-full mt-2 bg-gs-orange text-white font-semibold rounded-full py-4">
                        Add {selectedScan.length} item{selectedScan.length !== 1 ? 's' : ''} to Kitchen
                      </motion.button>
                    )}
                  </motion.div>
                )}
              </div>
            )}

            {/* Manual */}
            {addTab === 'manual' && (
              <div>
                <div className="flex items-center gap-3 bg-cream-dark rounded-2xl px-4 py-3 mb-4">
                  <Search size={16} className="text-gs-gray" />
                  <input
                    placeholder="Search for an ingredient..."
                    className="flex-1 bg-transparent outline-none text-sm text-gs-brown placeholder-gs-gray"
                  />
                </div>
                <div className="flex gap-2 overflow-x-auto scrollbar-hide mb-4 pb-1">
                  {CATS.filter(c => c !== 'All').map(cat => (
                    <button
                      key={cat}
                      onClick={() => setCategory(cat)}
                      className={`flex-shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold ${
                        category === cat ? 'bg-gs-brown text-white' : 'bg-gs-card text-gs-gray'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <div className="space-y-2">
                  {commonIngredients.map(item => (
                    <button
                      key={item.id}
                      onClick={() => toggleSelect(item.id)}
                      className="w-full flex items-center gap-3 bg-cream-dark rounded-2xl px-4 py-3"
                    >
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                        selected.includes(item.id) ? 'border-gs-orange bg-gs-orange' : 'border-gs-gray-light'
                      }`}>
                        {selected.includes(item.id) && <span className="text-white text-[10px]">✓</span>}
                      </div>
                      <span className="text-sm font-semibold text-gs-brown flex-1 text-left">{item.name}</span>
                      <span className="text-[10px] text-gs-gray uppercase font-semibold">{item.cat}</span>
                    </button>
                  ))}
                </div>

                {selected.length > 0 && (
                  <motion.button
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={handleAddManual}
                    className="w-full mt-4 bg-gs-orange text-white font-semibold rounded-full py-4"
                  >
                    Add {selected.length} item{selected.length > 1 ? 's' : ''} to Kitchen
                  </motion.button>
                )}
              </div>
            )}

            {/* Voice */}
            {addTab === 'voice' && (
              <div className="flex flex-col items-center pt-8">
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setListening(!listening)}
                  className={`w-28 h-28 rounded-full flex items-center justify-center mb-6 ${
                    listening ? 'bg-gs-orange' : 'bg-gs-card'
                  }`}
                >
                  <motion.div
                    animate={listening ? { scale: [1, 1.1, 1] } : {}}
                    transition={{ duration: 1, repeat: Infinity }}
                  >
                    <Mic size={40} className={listening ? 'text-white' : 'text-gs-gray'} />
                  </motion.div>
                </motion.button>
                <p className="text-sm text-gs-gray text-center mb-4 px-4">
                  Say what you have, e.g. "I have 6 eggs, a bag of spinach and some chicken"
                </p>
                <div className="w-full bg-cream-dark rounded-2xl px-4 py-4 min-h-[80px]">
                  {listening ? (
                    <motion.p
                      animate={{ opacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 1, repeat: Infinity }}
                      className="text-sm text-gs-gray italic"
                    >
                      Listening...
                    </motion.p>
                  ) : (
                    <p className="text-sm text-gs-gray-light italic">Transcript will appear here</p>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating add button (inventory tab only) */}
      {mainTab === 'inventory' && (
        <motion.button
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          whileTap={{ scale: 0.92 }}
          onClick={() => setMainTab('add')}
          className="fixed bottom-28 right-5 w-14 h-14 bg-gs-orange rounded-full shadow-lg flex items-center justify-center z-10"
        >
          <Plus size={24} className="text-white" />
        </motion.button>
      )}

      {/* Remove confirmation */}
      <AnimatePresence>
        {removeId && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 0.4 }} exit={{ opacity: 0 }}
              onClick={() => setRemoveId(null)}
              className="fixed inset-0 bg-black z-40"
            />
            <motion.div
              initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }}
              className="fixed bottom-0 inset-x-0 bg-white rounded-t-3xl z-50 px-6 py-6"
            >
              <p className="text-sm font-semibold text-gs-brown mb-1 text-center">Remove from kitchen?</p>
              <p className="text-xs text-gs-gray text-center mb-5">This item will be removed from your inventory.</p>
              <div className="flex gap-3">
                <button onClick={() => setRemoveId(null)} className="flex-1 border-2 border-cream-dark text-gs-brown font-semibold rounded-full py-3 text-sm">
                  Cancel
                </button>
                <button onClick={() => handleRemove(removeId)} className="flex-1 bg-red-500 text-white font-semibold rounded-full py-3 text-sm">
                  Remove
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <BottomNav activeTab="add" />
    </motion.div>
  )
}

// ─── Inventory row component ──────────────────────────────────────────────────
function InventoryRow({ item, onRemove }) {
  const expiry = expiryLabel(item.daysLeft)
  return (
    <motion.div
      layout
      className="flex items-center gap-3 bg-white rounded-2xl px-4 py-3 shadow-sm"
    >
      <span className="text-2xl flex-shrink-0">{item.icon}</span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gs-brown leading-tight">{item.name}</p>
        <p className="text-xs text-gs-gray">{item.quantity}</p>
      </div>
      <div className="flex flex-col items-end gap-1 flex-shrink-0">
        {item.lowStock && (
          <span className="text-[10px] font-semibold text-gs-orange bg-gs-orange-pale rounded-full px-2 py-0.5">
            Low
          </span>
        )}
        {expiry && (
          <span className={`text-[10px] font-semibold rounded-full px-2 py-0.5 ${expiry.color}`}>
            {expiry.text}
          </span>
        )}
      </div>
      {onRemove && (
        <button onClick={onRemove} className="ml-1 p-1 text-gs-gray-light">
          <X size={14} />
        </button>
      )}
    </motion.div>
  )
}
