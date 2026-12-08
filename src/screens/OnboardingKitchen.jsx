import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronLeft, Camera, X, Plus, RefreshCw, Sparkles, ImagePlus } from 'lucide-react'
import { CameraSource } from '@capacitor/camera'
import ProgressBar from '../components/ProgressBar'
import { useApp } from '../context/AppContext'
import { captureAndScan } from '../services/visionAI'

export default function OnboardingKitchen() {
  const navigate = useNavigate()
  const { updateKitchen, completeOnboarding } = useApp()
  const [scanMode, setScanMode] = useState('fridge')
  const [status, setStatus] = useState('idle') // 'idle' | 'scanning' | 'done'
  const [statusMsg, setStatusMsg] = useState('')
  const [detected, setDetected] = useState([])
  const [removed, setRemoved] = useState([])
  const [scansCompleted, setScansCompleted] = useState([])
  const [usedAI, setUsedAI] = useState(false)

  const runScan = async (mode, source) => {
    setScanMode(mode)
    setStatus('scanning')
    setStatusMsg('Opening camera…')

    try {
      setStatusMsg(`Gordon is scanning your ${mode}…`)
      const { items, usedAI: ai } = await captureAndScan(source, mode)
      setUsedAI(ai)

      const newItems = items
        .filter(item => !detected.find(d => d.id === item.id || d.name === item.name))
        .map(item => ({ ...item, id: item.id || item.name.toLowerCase().replace(/\s+/g, '-') }))

      setDetected(prev => [...prev, ...newItems])
      setScansCompleted(prev => [...prev, mode])
      setStatus('done')
    } catch {
      // User cancelled camera — return to idle quietly
      setStatus(scansCompleted.length > 0 ? 'done' : 'idle')
    }
  }

  const handleScan = (mode, source) => runScan(mode, source)

  const removeItem = (id) => {
    setDetected(prev => prev.filter(i => i.id !== id))
    setRemoved(prev => [...prev, id])
  }

  const visibleItems = detected.filter(i => !removed.includes(i.id))
  const canScanFridge = !scansCompleted.includes('fridge')
  const canScanPantry = !scansCompleted.includes('pantry')

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="min-h-screen bg-cream flex flex-col"
    >
      {/* Header */}
      <div className="px-5 pt-14 pb-4">
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => navigate('/onboarding/stores')} className="p-1 -ml-1">
            <ChevronLeft size={24} className="text-gs-brown" />
          </button>
          <ProgressBar step={5} total={5} />
          <div className="w-6" />
        </div>
        <div className="flex items-center gap-2 mb-1">
          <Camera size={24} className="text-gs-orange" />
          <h1 className="font-serif text-3xl text-gs-brown">Scan Your Kitchen</h1>
        </div>
        <p className="text-gs-gray text-sm">
          Take a photo of your fridge or pantry — Gordon will detect your ingredients using AI.
        </p>
      </div>

      <div className="flex-1 px-5 overflow-y-auto pb-36 space-y-5">

        {/* Fridge / Pantry tabs */}
        <div className="flex bg-cream-dark rounded-full p-1">
          {[
            { id: 'fridge', label: '🧊 Fridge', done: scansCompleted.includes('fridge') },
            { id: 'pantry', label: '🗄️ Pantry', done: scansCompleted.includes('pantry') },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => { if (status !== 'scanning') setScanMode(tab.id) }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-full text-sm font-semibold transition-all ${
                scanMode === tab.id ? 'bg-white text-gs-brown shadow-sm' : 'text-gs-gray'
              }`}
            >
              {tab.label}
              {tab.done && <span className="text-gs-green text-xs">✓</span>}
            </button>
          ))}
        </div>

        {/* Camera viewfinder */}
        <div
          className="relative w-full aspect-[4/3] rounded-3xl overflow-hidden"
          style={{ background: '#1C0F0A' }}
        >
          {/* 3×3 grid overlay */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="grid grid-cols-3 w-full h-full opacity-10">
              {Array.from({ length: 9 }).map((_, i) => (
                <div key={i} className="border border-white" />
              ))}
            </div>
          </div>

          {/* Corner bracket guides */}
          {(['tl', 'tr', 'bl', 'br']).map(corner => (
            <div
              key={corner}
              className={`absolute w-8 h-8 border-white border-2 ${
                corner === 'tl' ? 'top-3 left-3 rounded-tl-xl border-r-0 border-b-0' :
                corner === 'tr' ? 'top-3 right-3 rounded-tr-xl border-l-0 border-b-0' :
                corner === 'bl' ? 'bottom-3 left-3 rounded-bl-xl border-r-0 border-t-0' :
                'bottom-3 right-3 rounded-br-xl border-l-0 border-t-0'
              }`}
            />
          ))}

          {/* Scan line */}
          {status === 'scanning' && (
            <motion.div
              initial={{ top: '10%' }}
              animate={{ top: ['10%', '90%', '10%'] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute left-0 right-0 h-0.5 bg-gs-orange"
              style={{ boxShadow: '0 0 12px 3px rgba(212,98,42,0.7)' }}
            />
          )}

          {/* Pulse border while scanning */}
          {status === 'scanning' && (
            <motion.div
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 1, repeat: Infinity }}
              className="absolute inset-0 border-4 border-gs-orange rounded-3xl pointer-events-none"
            />
          )}

          {/* Centre state */}
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6">
            {status === 'idle' && (
              <>
                <Camera size={36} className="text-white opacity-60" />
                <p className="text-white text-xs opacity-60 font-medium text-center">
                  {scanMode === 'fridge' ? 'Open your fridge and point here' : 'Point at your pantry shelf'}
                </p>
              </>
            )}
            {status === 'scanning' && (
              <motion.div
                animate={{ opacity: [0.7, 1, 0.7] }}
                transition={{ duration: 0.8, repeat: Infinity }}
                className="flex flex-col items-center gap-2"
              >
                <Sparkles size={28} className="text-gs-orange" />
                <p className="text-white text-xs font-semibold text-center">{statusMsg}</p>
              </motion.div>
            )}
            {status === 'done' && (
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="flex flex-col items-center gap-1"
              >
                <div className="w-12 h-12 rounded-full bg-gs-green flex items-center justify-center">
                  <span className="text-white text-xl">✓</span>
                </div>
                <p className="text-white text-xs font-semibold">
                  {scansCompleted.includes(scanMode)
                    ? `${scanMode === 'fridge' ? 'Fridge' : 'Pantry'} scanned!`
                    : 'Ready'}
                </p>
                {usedAI && (
                  <div className="flex items-center gap-1 bg-gs-orange/20 rounded-full px-3 py-1 mt-1">
                    <Sparkles size={10} className="text-gs-orange" />
                    <span className="text-[10px] text-gs-orange font-semibold">AI detected</span>
                  </div>
                )}
              </motion.div>
            )}
          </div>
        </div>

        {/* Scan + Upload buttons */}
        {status === 'scanning' ? (
          <div className="flex-1 bg-gs-card rounded-full py-3.5 flex items-center justify-center gap-2">
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>
              <RefreshCw size={16} className="text-gs-orange" />
            </motion.div>
            <span className="text-sm font-semibold text-gs-brown">Scanning with AI…</span>
          </div>
        ) : (
          <div className="space-y-2">
            {/* Camera capture row */}
            <div className="flex gap-3">
              <motion.button
                whileTap={{ scale: 0.97 }}
                disabled={!canScanFridge}
                onClick={() => handleScan('fridge', CameraSource.Camera)}
                className={`flex-1 py-3.5 rounded-full text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                  canScanFridge ? 'bg-gs-orange text-white' : 'bg-gs-card text-gs-gray'
                }`}
              >
                <Camera size={16} />
                {scansCompleted.includes('fridge') ? '🧊 Fridge done' : '🧊 Scan Fridge'}
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.97 }}
                disabled={!canScanPantry}
                onClick={() => handleScan('pantry', CameraSource.Camera)}
                className={`flex-1 py-3.5 rounded-full text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                  canScanPantry ? 'bg-gs-brown-mid text-white' : 'bg-gs-card text-gs-gray'
                }`}
              >
                <Camera size={16} />
                {scansCompleted.includes('pantry') ? '🗄️ Pantry done' : '🗄️ Scan Pantry'}
              </motion.button>
            </div>

            {/* Photo library upload row */}
            <div className="flex gap-3">
              <motion.button
                whileTap={{ scale: 0.97 }}
                disabled={!canScanFridge}
                onClick={() => handleScan('fridge', CameraSource.Photos)}
                className={`flex-1 py-3 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 border-2 transition-all ${
                  canScanFridge ? 'border-gs-orange text-gs-orange' : 'border-cream-dark text-gs-gray'
                }`}
              >
                <ImagePlus size={14} />
                Upload fridge photo
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.97 }}
                disabled={!canScanPantry}
                onClick={() => handleScan('pantry', CameraSource.Photos)}
                className={`flex-1 py-3 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 border-2 transition-all ${
                  canScanPantry ? 'border-gs-brown text-gs-brown' : 'border-cream-dark text-gs-gray'
                }`}
              >
                <ImagePlus size={14} />
                Upload pantry photo
              </motion.button>
            </div>
          </div>
        )}

        {/* Detected ingredients */}
        <AnimatePresence>
          {visibleItems.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex items-center gap-2 mb-3">
                <Sparkles size={14} className="text-gs-orange" />
                <p className="text-sm font-semibold text-gs-brown">
                  {usedAI ? 'AI detected' : 'Gordon found'} {visibleItems.length} ingredient{visibleItems.length !== 1 ? 's' : ''}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <AnimatePresence>
                  {visibleItems.map(item => (
                    <motion.div
                      key={item.id}
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.8, opacity: 0 }}
                      className="flex items-center gap-1.5 bg-white border border-cream-dark rounded-full pl-2 pr-1 py-1 shadow-sm"
                    >
                      <span className="text-sm">{item.icon}</span>
                      <span className="text-xs font-semibold text-gs-brown">{item.name}</span>
                      <span className="text-[10px] text-gs-gray">{item.qty}</span>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="w-4 h-4 rounded-full bg-gs-card flex items-center justify-center ml-0.5"
                      >
                        <X size={10} className="text-gs-gray" />
                      </button>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
              <button className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-gs-orange">
                <Plus size={13} />
                Add ingredient manually
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {status === 'idle' && visibleItems.length === 0 && (
          <p className="text-xs text-gs-gray text-center py-2">
            Scan or upload a photo of your fridge or pantry — or skip and add items later.
          </p>
        )}
      </div>

      {/* Footer */}
      <div className="fixed bottom-0 inset-x-0 bg-cream border-t border-cream-dark px-5 py-4 space-y-2">
        {visibleItems.length > 0 && (
          <p className="text-center text-xs text-gs-gray">
            {visibleItems.length} ingredient{visibleItems.length !== 1 ? 's' : ''} added to your kitchen
          </p>
        )}
        <div className="flex gap-3">
          <button
            onClick={async () => { await completeOnboarding(); navigate('/home') }}
            className="flex-1 border-2 border-gs-card text-gs-brown font-semibold rounded-full py-3 text-sm"
          >
            Skip for now
          </button>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={async () => { await updateKitchen(visibleItems); await completeOnboarding(); navigate('/home') }}
            className={`flex-1 font-semibold rounded-full py-3 text-sm ${
              visibleItems.length > 0 ? 'bg-gs-orange text-white' : 'bg-gs-brown-mid text-white'
            }`}
          >
            {visibleItems.length > 0 ? `Add ${visibleItems.length} & Finish` : 'Finish Setup'}
          </motion.button>
        </div>
      </div>
    </motion.div>
  )
}
