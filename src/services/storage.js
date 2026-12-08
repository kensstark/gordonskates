import { Preferences } from '@capacitor/preferences'

// Keys for local demo mode. With Supabase configured, only the auth session
// is stored on the device.
export const KEYS = {
  PROFILE: 'gs_profile',
  PANTRY: 'gs_pantry',
  LOGS: 'gs_food_logs',
  SHOPPING: 'gs_shopping',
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
  await Preferences.set({ key, value: JSON.stringify(value) })
}

export async function remove(key) {
  await Preferences.remove({ key })
}

export async function clearAll() {
  await Preferences.clear()
}
