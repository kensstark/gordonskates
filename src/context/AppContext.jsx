import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import * as Storage from '../services/storage'

const AppContext = createContext(null)

const DEFAULT_USER = {
  name: '',
  goals: [],
  dob: null,
  gender: 'Male',
  heightFt: 5,
  heightIn: 8,
  weight: 165,
  unit: 'imperial',
  lifestyle: {
    activity: 'Very Active',
    cookingSkill: 'Intermediate',
    householdSize: '2',
    weeklyBudget: 'RM150–RM200',
    shoppingFrequency: 'Weekly',
  },
  preferredStores: ['Village Grocer', 'Jaya Grocer', 'NSK'],
  calorieTarget: 2800,
  proteinTarget: 180,
}

export function AppProvider({ children }) {
  const [user, setUser]           = useState(DEFAULT_USER)
  const [kitchen, setKitchen]     = useState([])
  const [mealPlan, setMealPlan]   = useState(null)
  const [isOnboarded, setIsOnboarded] = useState(false)
  const [isLoaded, setIsLoaded]   = useState(false)

  // Load persisted state on mount
  useEffect(() => {
    async function load() {
      const [savedUser, savedKitchen, savedMealPlan, savedOnboarded] = await Promise.all([
        Storage.get(Storage.KEYS.USER_PROFILE),
        Storage.get(Storage.KEYS.KITCHEN),
        Storage.get(Storage.KEYS.MEAL_PLAN),
        Storage.get(Storage.KEYS.ONBOARDED),
      ])
      if (savedUser)     setUser({ ...DEFAULT_USER, ...savedUser })
      if (savedKitchen)  setKitchen(savedKitchen)
      if (savedMealPlan) setMealPlan(savedMealPlan)
      if (savedOnboarded) setIsOnboarded(true)
      setIsLoaded(true)
    }
    load()
  }, [])

  const updateUser = useCallback(async (updates) => {
    setUser(prev => {
      const updated = { ...prev, ...updates }
      Storage.set(Storage.KEYS.USER_PROFILE, updated)
      return updated
    })
  }, [])

  const updateKitchen = useCallback(async (items) => {
    setKitchen(items)
    await Storage.set(Storage.KEYS.KITCHEN, items)
  }, [])

  const updateMealPlan = useCallback(async (plan) => {
    setMealPlan(plan)
    await Storage.set(Storage.KEYS.MEAL_PLAN, plan)
  }, [])

  const completeOnboarding = useCallback(async () => {
    setIsOnboarded(true)
    await Storage.set(Storage.KEYS.ONBOARDED, true)
  }, [])

  const resetApp = useCallback(async () => {
    await Storage.clearAll()
    setUser(DEFAULT_USER)
    setKitchen([])
    setMealPlan(null)
    setIsOnboarded(false)
  }, [])

  return (
    <AppContext.Provider value={{
      user, updateUser,
      kitchen, updateKitchen,
      mealPlan, updateMealPlan,
      isOnboarded, completeOnboarding,
      resetApp,
      isLoaded,
    }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
