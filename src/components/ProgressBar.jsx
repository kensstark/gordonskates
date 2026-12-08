export default function ProgressBar({ step, total = 4 }) {
  return (
    <div className="flex gap-1.5 items-center justify-center">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={`h-1 rounded-full transition-all ${
            i < step ? 'bg-gs-orange w-8' : 'bg-gs-gray-light w-5'
          }`}
        />
      ))}
    </div>
  )
}
