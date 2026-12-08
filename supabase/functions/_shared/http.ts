// Shared helpers for GordonSkates edge functions.
import { createClient, type SupabaseClient, type User } from 'npm:@supabase/supabase-js@2'

const ALLOWED_ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') ??
  'capacitor://localhost,http://localhost,http://localhost:5173')
  .split(',')
  .map((s) => s.trim())

export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? ''
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  }
}

export function json(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req), 'Content-Type': 'application/json' },
  })
}

export function fail(req: Request, status: number, code: string, message: string): Response {
  return json(req, { error: { code, message } }, status)
}

/** Service-role client. Only ever used server-side. */
export function adminClient(): SupabaseClient {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  })
}

/** Resolve the signed-in user from the request's bearer token, or null. */
export async function requireUser(req: Request): Promise<User | null> {
  const auth = req.headers.get('authorization') ?? ''
  const token = auth.replace(/^Bearer\s+/i, '')
  if (!token) return null
  const { data, error } = await adminClient().auth.getUser(token)
  if (error || !data.user) return null
  return data.user
}

/** Parse a JSON body with a size cap. */
export async function readJson<T>(req: Request, maxBytes: number): Promise<T | null> {
  const len = Number(req.headers.get('content-length') ?? '0')
  if (len > maxBytes) return null
  const text = await req.text()
  if (text.length > maxBytes) return null
  try {
    return JSON.parse(text) as T
  } catch {
    return null
  }
}

/**
 * Wrap a handler with CORS preflight, POST-only, auth and error handling.
 */
export function serveAuthed(
  handler: (req: Request, user: User) => Promise<Response>,
): void {
  Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) })
    if (req.method !== 'POST') return fail(req, 405, 'method_not_allowed', 'Use POST.')
    const user = await requireUser(req)
    if (!user) return fail(req, 401, 'unauthorized', 'Sign in to use this feature.')
    try {
      return await handler(req, user)
    } catch (e) {
      console.error(e)
      return fail(req, 500, 'internal', 'Something went wrong. Please try again.')
    }
  })
}

export const OFF_USER_AGENT = `GordonSkates/0.1 (${Deno.env.get('OFF_CONTACT') ?? 'https://github.com/kensstark/gordonskates'})`
