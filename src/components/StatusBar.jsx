import { Capacitor } from '@capacitor/core'
import { Signal, Wifi, Battery } from 'lucide-react'

export default function StatusBar() {
  // On native iOS the system draws its own status bar — hide the mock one
  if (Capacitor.isNativePlatform()) {
    return <div style={{ height: 'env(safe-area-inset-top, 0px)' }} />
  }

  return (
    <div className="flex items-center justify-between px-5 pt-3 pb-1 h-12">
      <span className="font-semibold text-sm text-gs-brown">9:41</span>
      <div className="flex items-center gap-1 text-gs-brown">
        <Signal size={14} />
        <Wifi size={14} />
        <Battery size={14} />
      </div>
    </div>
  )
}
