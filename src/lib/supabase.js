import { createClient } from '@supabase/supabase-js'
import { Preferences } from '@capacitor/preferences'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Capacitor Preferences maps to UserDefaults on iOS and localStorage on web.
const storage = {
  getItem: async (key) => (await Preferences.get({ key })).value,
  setItem: (key, value) => Preferences.set({ key, value }),
  removeItem: (key) => Preferences.remove({ key }),
}

/** Null when Supabase isn't configured: the app then runs in local demo mode. */
export const supabase = url && anonKey
  ? createClient(url, anonKey, {
      auth: { storage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, flowType: 'pkce' },
    })
  : null

export const isLocalMode = !supabase
