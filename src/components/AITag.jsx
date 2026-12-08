import { Sparkles } from 'lucide-react'

export default function AITag() {
  return (
    <span className="inline-flex items-center gap-1 bg-gs-orange-pale text-gs-orange rounded-full px-2 py-0.5 text-xs font-semibold">
      <Sparkles size={10} />
      AI Generated
    </span>
  )
}
