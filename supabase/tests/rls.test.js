// @vitest-environment node
// Runs the real migration in an in-process Postgres (PGlite) with a minimal
// stand-in for Supabase's auth schema, then checks row-level security.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { PGlite } from '@electric-sql/pglite'

const A = '00000000-0000-0000-0000-00000000000a'
const B = '00000000-0000-0000-0000-00000000000b'
let db

const AUTH_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema public, auth to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated;
`

async function as(userId, sql, params) {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${userId}', false);`)
  try {
    return await db.query(sql, params)
  } finally {
    await db.exec('reset role;')
  }
}

beforeAll(async () => {
  db = new PGlite()
  await db.exec(AUTH_STUB)
  const dir = join(import.meta.dirname, '..', 'migrations')
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(join(dir, f), 'utf8'))
  // Supabase grants table privileges to these roles by default.
  await db.exec(`grant select, insert, update, delete on all tables in schema public to anon, authenticated;
                 revoke all on public.ai_usage, public.food_search_cache from anon, authenticated;`)
  await db.exec(`insert into auth.users (id) values ('${A}'), ('${B}');`)
})

describe('schema', () => {
  it('creates a profile for each new user', async () => {
    const { rows } = await db.query('select id from public.profiles order by id')
    expect(rows.map((r) => r.id)).toEqual([A, B])
  })
})

describe('row-level security', () => {
  it('lets users read and update only their own profile', async () => {
    const own = await as(A, 'select id from public.profiles')
    expect(own.rows).toEqual([{ id: A }])
    await as(A, `update public.profiles set display_name = 'hacked' where id = '${B}'`)
    const { rows } = await db.query(`select display_name from public.profiles where id = '${B}'`)
    expect(rows[0].display_name).toBeNull()
  })

  it('isolates pantry, food logs and shopping lists', async () => {
    await as(A, `insert into public.pantry_items (name) values ('A eggs')`)
    await as(B, `insert into public.pantry_items (name) values ('B tofu')`)
    await as(A, `insert into public.food_logs (meal, food_name, source, grams, kcal) values ('lunch', 'Nasi lemak', 'custom', 300, 650)`)
    await as(A, `insert into public.shopping_items (name) values ('Santan')`)

    expect((await as(B, 'select name from public.pantry_items')).rows).toEqual([{ name: 'B tofu' }])
    expect((await as(B, 'select * from public.food_logs')).rows).toEqual([])
    expect((await as(B, 'select * from public.shopping_items')).rows).toEqual([])
    await as(B, 'delete from public.pantry_items')
    expect((await db.query('select count(*)::int as n from public.pantry_items')).rows[0].n).toBe(1)
  })

  it('stops a user writing rows for someone else', async () => {
    await expect(as(A, `insert into public.pantry_items (user_id, name) values ('${B}', 'planted')`)).rejects.toThrow(/row-level security/)
  })

  it('hides server-only tables from signed-in users', async () => {
    await expect(as(A, 'select * from public.ai_usage')).rejects.toThrow(/permission denied/)
    await expect(as(A, 'select * from public.food_search_cache')).rejects.toThrow(/permission denied/)
  })

  it('gives anonymous callers nothing', async () => {
    await db.exec('set role anon;')
    try {
      expect((await db.query('select * from public.profiles')).rows).toEqual([])
      expect((await db.query('select * from public.pantry_items')).rows).toEqual([])
    } finally {
      await db.exec('reset role;')
    }
  })

  it('validates input at the database', async () => {
    await expect(as(A, `insert into public.food_logs (meal, food_name, source, grams, kcal) values ('brunch', 'x', 'custom', 1, 1)`)).rejects.toThrow(/check constraint/)
    await expect(as(A, `insert into public.pantry_items (name, barcode) values ('x', 'abc')`)).rejects.toThrow(/check constraint/)
  })

  it('deletes everything when the auth user is deleted', async () => {
    await db.query(`delete from auth.users where id = '${A}'`)
    const counts = await db.query(`select
      (select count(*) from public.profiles where id = '${A}')::int as p,
      (select count(*) from public.pantry_items where user_id = '${A}')::int as i,
      (select count(*) from public.food_logs where user_id = '${A}')::int as l`)
    expect(counts.rows[0]).toEqual({ p: 0, i: 0, l: 0 })
  })
})
