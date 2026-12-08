import { Preferences } from '@capacitor/preferences'

export const KEYS = {
  USER_PROFILE:  'gs_user_profile',
  KITCHEN:       'gs_kitchen',
  MEAL_PLAN:     'gs_meal_plan',
  CHAT_HISTORY:  'gs_chat_history',
  ONBOARDED:     'gs_onboarded',
}

export async function get(key) {
  try {
    const { value } = await Preferences.get({ key })
    return value ? JSON.parse(value) : null
  } catch {
    return null
  }
}

export async function set(key, value) {
  try {
    await Preferences.set({ key, value: JSON.stringify(value) })
  } catch (e) {
    console.warn('Storage set failed:', e)
  }
}

export async function remove(key) {
  try {
    await Preferences.remove({ key })
  } catch {}
}

export async function clearAll() {
  try {
    await Preferences.clear()
  } catch {}
}
