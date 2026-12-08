// Permanently delete the signed-in user's account and all their data.
// Every user table references auth.users with ON DELETE CASCADE.
import { adminClient, fail, json, readJson, serveAuthed } from '../_shared/http.ts'

serveAuthed(async (req, user) => {
  const body = await readJson<{ confirm?: string }>(req, 200)
  if (body?.confirm !== 'DELETE') return fail(req, 400, 'not_confirmed', 'Type DELETE to confirm.')
  const { error } = await adminClient().auth.admin.deleteUser(user.id)
  if (error) return fail(req, 500, 'delete_failed', 'Could not delete the account. Please try again.')
  return json(req, { deleted: true })
})
