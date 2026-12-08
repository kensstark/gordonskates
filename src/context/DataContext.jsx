import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as api from '../services/api'
import { useAuth } from './AuthContext'

const DataContext = createContext(null)

/**
 * Holds the signed-in user's profile, pantry and today's food log, and
 * exposes actions that write through the API and then update local state.
 */
export function DataProvider({ children }) {
  const { user } = useAuth()
  const [profile, setProfile] = useState(null)
  const [pantry, setPantry] = useState([])
  const [logs, setLogs] = useState([])
  const [loadedFor, setLoadedFor] = useState(null) // user id the data belongs to
  const [error, setError] = useState(null)
  const [version, setVersion] = useState(0)
  const userId = user?.id ?? null
  const loading = userId !== null && loadedFor !== `${userId}:${version}`

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    Promise.all([api.getProfile(userId), api.listPantry(), api.listLogs()])
      .then(([p, items, today]) => {
        if (cancelled) return
        setProfile(p); setPantry(items); setLogs(today); setError(null)
      })
      .catch((e) => { if (!cancelled) setError(e) })
      .finally(() => { if (!cancelled) setLoadedFor(`${userId}:${version}`) })
    return () => { cancelled = true }
  }, [userId, version])

  const load = useCallback(() => setVersion((v) => v + 1), [])

  const value = useMemo(() => ({
    profile: userId ? profile : null,
    pantry: userId ? pantry : [],
    logs: userId ? logs : [],
    loading, error, reload: load,

    async updateProfile(updates) {
      const next = await api.saveProfile(user.id, updates)
      setProfile(next)
      return next
    },

    async addPantry(items) {
      const added = await api.addPantryItems(items)
      setPantry((prev) => [...prev, ...added])
      return added
    },
    async updatePantry(id, updates) {
      const row = await api.updatePantryItem(id, updates)
      setPantry((prev) => prev.map((p) => (p.id === id ? row : p)))
    },
    async removePantry(id) {
      await api.deletePantryItem(id)
      setPantry((prev) => prev.filter((p) => p.id !== id))
    },

    async addLog(entry) {
      const row = await api.addLog(entry)
      if (row.eaten_on === api.todayISO()) setLogs((prev) => [...prev, row])
      return row
    },
    async removeLog(id) {
      await api.deleteLog(id)
      setLogs((prev) => prev.filter((l) => l.id !== id))
    },
  }), [profile, pantry, logs, loading, error, load, user, userId])

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used inside DataProvider')
  return ctx
}
