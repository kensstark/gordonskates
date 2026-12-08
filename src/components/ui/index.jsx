// Small set of accessible building blocks used across the app.
import { useEffect, useId, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, ChevronLeft, Loader2, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export function Button({ variant = 'primary', loading = false, className = '', children, disabled, ...props }) {
  const styles = {
    primary: 'bg-gs-orange text-white hover:bg-gs-orange-light',
    dark: 'bg-gs-brown text-white',
    secondary: 'bg-gs-card text-gs-brown',
    ghost: 'bg-transparent text-gs-gray',
    danger: 'bg-red-600 text-white',
  }
  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-3.5 text-[15px] font-semibold transition-colors disabled:opacity-50 ${styles[variant]} ${className}`}
    >
      {loading && <Loader2 size={16} className="animate-spin" aria-hidden />}
      {children}
    </button>
  )
}

export function Field({ label, hint, error, children, className = '' }) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const errId = error ? `${id}-err` : undefined
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gs-gray">{label}</label>
      {children({ id, 'aria-describedby': [hintId, errId].filter(Boolean).join(' ') || undefined, 'aria-invalid': error ? true : undefined })}
      {hint && !error && <p id={hintId} className="mt-1 text-xs text-gs-gray">{hint}</p>}
      {error && <p id={errId} className="mt-1 text-xs font-medium text-red-700">{error}</p>}
    </div>
  )
}

export const inputClass = 'w-full rounded-2xl border border-transparent bg-cream-dark px-4 py-3 text-gs-brown placeholder:text-gs-gray/70 focus:border-gs-orange focus:outline-none'

export function Chip({ selected, children, ...props }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      {...props}
      className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${selected ? 'bg-gs-brown text-white' : 'bg-gs-card text-gs-brown'}`}
    >
      {children}
    </button>
  )
}

export function Segmented({ options, value, onChange, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1 rounded-full bg-gs-card p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`flex-1 rounded-full px-3 py-2 text-sm font-semibold transition-colors ${value === o.value ? 'bg-white text-gs-brown shadow-sm' : 'text-gs-gray'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Header({ title, back = true, right = null, subtitle }) {
  const navigate = useNavigate()
  return (
    <header className="pt-safe px-5 pb-3">
      <div className="flex min-h-10 items-center justify-between">
        {back ? (
          <button onClick={() => navigate(-1)} aria-label="Back" className="-ml-2 rounded-full p-2">
            <ChevronLeft size={24} />
          </button>
        ) : <span />}
        {right}
      </div>
      <h1 className="mt-1 font-serif text-3xl leading-tight">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-gs-gray">{subtitle}</p>}
    </header>
  )
}

export function ErrorBanner({ error, onRetry }) {
  if (!error) return null
  return (
    <div role="alert" className="flex items-start gap-2 rounded-2xl bg-red-50 p-3 text-sm text-red-800">
      <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden />
      <p className="flex-1">{typeof error === 'string' ? error : error.message}</p>
      {onRetry && <button onClick={onRetry} className="font-semibold underline">Retry</button>}
    </div>
  )
}

export function EmptyState({ icon = '🍽️', title, body, action }) {
  return (
    <div className="flex flex-col items-center rounded-3xl bg-gs-card px-6 py-8 text-center">
      <div className="mb-2 text-4xl" aria-hidden>{icon}</div>
      <p className="font-semibold">{title}</p>
      {body && <p className="mt-1 text-sm text-gs-gray">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Spinner({ label = 'Loading' }) {
  return (
    <div role="status" className="flex items-center justify-center py-10 text-gs-gray">
      <Loader2 className="animate-spin" aria-hidden />
      <span className="sr-only">{label}</span>
    </div>
  )
}

/** Bottom sheet dialog with focus management and Escape to close. */
export function Sheet({ open, onClose, title, children }) {
  const ref = useRef(null)
  const titleId = useId()
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement
    const t = setTimeout(() => ref.current?.querySelector('input,button,select,textarea')?.focus(), 50)
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => { clearTimeout(t); document.removeEventListener('keydown', onKey); prev?.focus?.() }
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center">
          <motion.div className="absolute inset-0 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 320 }}
            className="pb-safe relative max-h-[90dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[2rem] bg-cream px-5 pt-4"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 id={titleId} className="font-serif text-2xl">{title}</h2>
              <button onClick={onClose} aria-label="Close" className="rounded-full bg-gs-card p-2"><X size={18} /></button>
            </div>
            {children}
            <div className="h-4" />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

export function Ring({ value, target, label, unit = '', color = '#D4622A', size = 72 }) {
  const stroke = 6
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const pct = target ? Math.min(value / target, 1) : 0
  return (
    <div className="flex flex-col items-center gap-1" role="img" aria-label={`${label}: ${Math.round(value)}${unit} of ${target ?? '?'}${unit}`}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#F0E9DE" strokeWidth={stroke} />
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
            strokeDasharray={c} strokeDashoffset={c - pct * c} strokeLinecap="round" style={{ transition: 'stroke-dashoffset .6s ease' }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
          <span className="text-sm font-semibold">{Math.round(value)}</span>
          {target ? <span className="mt-0.5 text-[10px] text-gs-gray">/{target}{unit}</span> : null}
        </div>
      </div>
      <span className="text-xs font-medium text-gs-gray">{label}</span>
    </div>
  )
}
