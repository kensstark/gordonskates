// End-to-end flow in local demo mode (no Supabase configured).
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import App from './App'

beforeEach(() => {
  localStorage.clear()
  window.location.hash = '#/'
})

describe('GordonSkates app (local mode)', () => {
  it('onboards, then logs a custom food and a pantry item', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(await screen.findByRole('button', { name: 'Get started' }))

    // Consent: continue is disabled until the required boxes are ticked.
    const cont = await screen.findByRole('button', { name: 'Continue' })
    expect(cont).toBeDisabled()
    await user.click(screen.getByLabelText(/18 or older/))
    await user.click(screen.getByLabelText(/privacy policy/))
    expect(cont).toBeEnabled()
    await user.click(cont)

    // Goals
    await user.type(await screen.findByLabelText(/call you/), 'Aina')
    await user.click(screen.getByRole('button', { name: /Build muscle/ }))
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    // Body metrics
    await user.type(await screen.findByLabelText('Birth year'), '1995')
    await user.type(screen.getByLabelText('Height (cm)'), '165')
    await user.type(screen.getByLabelText('Weight (kg)'), '60')
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    // Food preferences
    await user.click(await screen.findByRole('button', { name: 'Halal' }))
    await user.click(screen.getByRole('button', { name: 'Peanuts' }))
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    // Targets were computed (not the 2000 kcal default)
    const kcal = await screen.findByLabelText('Calories (kcal)')
    expect(Number(kcal.value)).toBeGreaterThan(1500)
    expect(Number(kcal.value)).not.toBe(2000)
    await user.click(screen.getByRole('button', { name: 'Finish setup' }))

    // Today
    expect(await screen.findByRole('heading', { name: 'Hi, Aina' })).toBeInTheDocument()
    const saved = JSON.parse(localStorage.getItem('CapacitorStorage.gs_profile'))
    expect(saved).toMatchObject({ display_name: 'Aina', goals: ['gain_muscle'], dietary_prefs: ['Halal'], allergies: ['Peanuts'], height_cm: 165, weight_kg: 60 })
    expect(saved.onboarded_at).toBeTruthy()

    // Log a custom food to lunch
    await user.click(screen.getByRole('button', { name: 'Add food to Lunch' }))
    await user.click(await screen.findByRole('button', { name: /Add your own/ }))
    await user.type(screen.getByLabelText('Food'), 'Nasi lemak')
    await user.type(screen.getByLabelText('Calories (kcal)'), '650')
    await user.type(screen.getByLabelText('Protein (g)'), '18')
    await user.click(screen.getByRole('button', { name: 'Add to log' }))

    expect(await screen.findByText('Nasi lemak')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Calories: 650/ })).toBeInTheDocument()

    // Add a pantry item that expires tomorrow
    await user.click(screen.getByRole('link', { name: /Pantry/ }))
    await user.click(await screen.findByRole('button', { name: /Add item/ }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Name'), 'Eggs')
    const d = new Date(); d.setDate(d.getDate() + 1)
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    await user.type(within(dialog).getByLabelText(/Use by/), iso)
    await user.click(within(dialog).getByRole('button', { name: 'Add' }))
    expect(await screen.findByText('1d left')).toBeInTheDocument()

    // Recipes rank with the pantry
    await user.click(screen.getByRole('link', { name: /Recipes/ }))
    expect((await screen.findAllByText(/% in your kitchen/)).length).toBeGreaterThan(0)
  })
})
