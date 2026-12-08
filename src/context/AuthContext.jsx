import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { supabase, isLocalMode } from '../lib/supabase'

const AuthContext = createContext(null)
const LOCAL_USER = { id: 'local', email: null, isLocal: true }

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [ready, setReady] = useState(isLocalMode)

  useEffect(() => {
    if (isLocalMode) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  const value = useMemo(() => ({
    ready,
    isLocalMode,
    user: isLocalMode ? LOCAL_USER : session?.user ?? null,

    /** Email a 6-digit sign-in code. Creates the account on first use. */
    async sendCode(email) {
      const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } })
      if (error) throw new Error(error.status === 429 ? 'Too many attempts. Wait a minute and try again.' : 'Could not send the code. Check the email address.')
    },

    async verifyCode(email, token) {
      const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email' })
      if (error) throw new Error('That code is wrong or has expired. Request a new one.')
    },

    async signOut() {
      if (!isLocalMode) await supabase.auth.signOut()
    },
  }), [ready, session])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
