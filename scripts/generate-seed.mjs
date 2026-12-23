import { writeFile } from 'node:fs/promises'
import { coupons } from '../src/coupons.ts'
const quote = value => `'${value.replaceAll("'", "''")}'`
const rows = coupons.map(c => `  (${c.id}, ${quote(c.name)}, ${quote(c.experience)}, ${quote(c.category)}, ${c.hours}, ${c.id === 21})`)
const sql = `-- Generated from src/coupons.ts by node scripts/generate-seed.mjs\n-- Does not overwrite administrator changes on subsequent runs.\ninsert into public.coupons (id, name, experience, category, notice_hours, unlimited) values\n${rows.join(',\n')}\non conflict (id) do nothing;\n`
await writeFile(new URL('../supabase/seed.sql', import.meta.url), sql)
