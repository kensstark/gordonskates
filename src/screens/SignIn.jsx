import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Button, ErrorBanner, Field, Header, inputClass } from '../components/ui'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export default function SignIn() {
  const navigate = useNavigate()
  const { user, isLocalMode, sendCode, verifyCode } = useAuth()
  const [step, setStep] = useState('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  if (isLocalMode) return <Navigate to="/onboarding" replace />
  if (user) return <Navigate to="/" replace />

  const submitEmail = async (e) => {
    e.preventDefault()
    if (!EMAIL_RE.test(email.trim())) { setError('Enter a valid email address.'); return }
    setBusy(true); setError(null)
    try {
      await sendCode(email.trim().toLowerCase())
      setStep('code')
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  const submitCode = async (e) => {
    e.preventDefault()
    setBusy(true); setError(null)
    try {
      await verifyCode(email.trim().toLowerCase(), code.trim())
      navigate('/', { replace: true })
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <main className="min-h-dvh">
      <Header title={step === 'email' ? 'Sign in' : 'Check your email'}
        subtitle={step === 'email'
          ? 'No password needed. We\'ll email you a 6-digit code.'
          : `We sent a code to ${email}. It expires in 15 minutes.`} />
      <div className="space-y-4 px-5">
        <ErrorBanner error={error} />
        {step === 'email' ? (
          <form onSubmit={submitEmail} className="space-y-4" noValidate>
            <Field label="Email">
              {(a) => <input {...a} type="email" autoComplete="email" inputMode="email" className={inputClass}
                value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />}
            </Field>
            <Button type="submit" loading={busy} className="w-full">Email me a code</Button>
          </form>
        ) : (
          <form onSubmit={submitCode} className="space-y-4">
            <Field label="6-digit code">
              {(a) => <input {...a} autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6}
                className={`${inputClass} text-center text-2xl tracking-[0.5em]`} value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} required />}
            </Field>
            <Button type="submit" loading={busy} disabled={code.length !== 6} className="w-full">Sign in</Button>
            <Button type="button" variant="ghost" className="w-full" onClick={() => { setStep('email'); setCode('') }}>
              Use a different email
            </Button>
          </form>
        )}
        <p className="pt-2 text-center text-xs text-gs-gray">
          By continuing you agree to our <a href="#/privacy" className="underline">privacy policy</a>.
        </p>
      </div>
    </main>
  )
}
