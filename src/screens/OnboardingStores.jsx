import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronLeft, Store } from 'lucide-react'
import ProgressBar from '../components/ProgressBar'
import { useApp } from '../context/AppContext'

const storeTypes = [
  { label: 'Supermarket Chain', icon: '🏪' },
  { label: 'Discount / Wholesale', icon: '💛' },
  { label: 'Farmers Market', icon: '🥦' },
  { label: 'Independent Grocer', icon: '📦' },
  { label: 'Online Delivery', icon: '🚚' },
]
const nearbyStores = [
  { name: 'Village Grocer', distance: '0.3km', logo: '🟢' },
  { name: 'Jaya Grocer', distance: '0.8km', logo: '🔴' },
  { name: 'Cold Storage', distance: '1.0km', logo: '🔵' },
  { name: 'NSK', distance: '1.2km', logo: '🔵' },
  { name: 'Mydin', distance: '1.8km', logo: '🟡' },
  { name: 'Giant', distance: '2.5km', logo: '🟠' },
  { name: "Lotus's", distance: '3.0km', logo: '🟣' },
  { name: 'AEON', distance: '4.5km', logo: '🟤' },
]

export default function OnboardingStores() {
  const navigate = useNavigate()
  const { user, updateUser } = useApp()
  const [selectedTypes, setSelectedTypes] = useState(['Supermarket Chain', 'Discount / Wholesale'])
  const [enabledStores, setEnabledStores] = useState(user.preferredStores?.length > 0 ? user.preferredStores : ['Village Grocer', 'Jaya Grocer', 'NSK'])

  const toggleType  = (label) => setSelectedTypes(prev => prev.includes(label) ? prev.filter(t => t !== label) : [...prev, label])
  const toggleStore = (name)  => setEnabledStores(prev  => prev.includes(name)  ? prev.filter(s => s !== name)  : [...prev, name])

  const handleNext = async () => {
    await updateUser({ preferredStores: enabledStores })
    navigate('/onboarding/kitchen')
  }

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="min-h-screen bg-cream flex flex-col">
      <div className="px-5 pt-14 pb-4">
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => navigate('/onboarding/lifestyle')} className="p-1 -ml-1"><ChevronLeft size={24} className="text-gs-brown" /></button>
          <ProgressBar step={4} total={5} />
          <div className="w-6" />
        </div>
        <div className="flex items-center gap-2 mb-1"><Store size={24} className="text-gs-orange" /><h1 className="font-serif text-3xl text-gs-brown">Your Stores</h1></div>
        <p className="text-gs-gray text-sm">We'll find you the best deals from stores near you.</p>
      </div>

      <div className="flex-1 px-5 overflow-y-auto pb-32 space-y-6">
        <div>
          <label className="text-xs font-semibold text-gs-gray uppercase tracking-wide mb-3 block">Store Preferences</label>
          <div className="grid grid-cols-2 gap-2">
            {storeTypes.map(({ label, icon }) => (
              <button key={label} onClick={() => toggleType(label)} className={`flex items-center gap-2 px-3 py-3 rounded-2xl text-sm font-semibold transition-all text-left ${selectedTypes.includes(label) ? 'bg-gs-orange-pale text-gs-orange border-2 border-gs-orange' : 'bg-cream-dark text-gs-gray border-2 border-transparent'}`}>
                <span>{icon}</span><span className="text-xs leading-tight">{label}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-gs-gray uppercase tracking-wide mb-3 block">Nearby Stores</label>
          <div className="space-y-2">
            {nearbyStores.map(store => (
              <div key={store.name} className="flex items-center justify-between bg-cream-dark rounded-2xl px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="text-xl">{store.logo}</span>
                  <div>
                    <p className="text-sm font-semibold text-gs-brown">{store.name}</p>
                    <p className="text-xs text-gs-gray">{store.distance} away</p>
                  </div>
                </div>
                <button onClick={() => toggleStore(store.name)} className={`w-12 h-6 rounded-full transition-all relative ${enabledStores.includes(store.name) ? 'bg-gs-orange' : 'bg-gs-gray-light'}`}>
                  <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-all ${enabledStores.includes(store.name) ? 'left-6' : 'left-0.5'}`} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 inset-x-0 bg-cream border-t border-cream-dark px-5 py-4">
        <motion.button whileTap={{ scale: 0.97 }} onClick={handleNext} className="w-full bg-gs-orange text-white font-semibold rounded-full py-4">
          Next: Scan Kitchen →
        </motion.button>
      </div>
    </motion.div>
  )
}
