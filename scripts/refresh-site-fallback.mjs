// Rewrites the website's built-in copy (website-live/data.js + tests-data.js) from the app's
// admin dashboard, so the fallback the site shows when Supabase is unreachable stays current.
// Run before each website deploy:  npm run site:refresh
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

const site = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'website-live')
const ctx = { window: {} }
vm.createContext(ctx)
const run = (f) => vm.runInContext(fs.readFileSync(path.join(site, f), 'utf8'), ctx, { filename: f })
for (const f of ['chat-config.js', 'live-map.js', 'data.js', 'tests-data.js']) run(f)
const { TL_CHAT_CONFIG: cfg, TL_MAP: M, TL_DATA: data, TL_TESTS: tests } = ctx.window

async function table(p, page = false) {
  const headers = { apikey: cfg.key, Authorization: 'Bearer ' + cfg.key }
  let rows = []
  for (let from = 0; ; from += 1000) {
    const r = await fetch(cfg.url + '/rest/v1/' + p, { headers: page ? { ...headers, Range: `${from}-${from + 999}` } : headers })
    if (!r.ok) throw new Error(`${p}: HTTP ${r.status}`)
    const part = await r.json()
    rows = rows.concat(part)
    if (!page || part.length < 1000) return rows
  }
}

const [branches, packages, prep, testRows] = await Promise.all([
  table('branches?select=governorate,name,address,phone,hours,maps_url,sort_order&order=sort_order'),
  table('packages_local?select=id,name,price,test_count,tests&order=sort_order'),
  table('prep_instructions?select=test_name,instruction'),
  table('tests_local?select=code,name,price,popular&order=name,code', true),
])
// an empty answer means something is wrong upstream: never replace a good fallback with nothing
for (const [name, rows] of Object.entries({ branches, packages, prep, tests: testRows })) {
  if (!rows.length) throw new Error(`${name}: no rows from the dashboard, fallback left unchanged`)
}

data.branches = M.mapBranches(branches)
data.packages = packages.map((r) => {
  const t = (r.tests || []).map(M.clean)
  return { id: M.clean(r.id), name: M.clean(r.name), price: Number(r.price), count: r.test_count || t.length, tests: t }
})
data.prep = Object.fromEntries(prep.filter((r) => r.test_name && r.instruction).map((r) => [M.clean(r.test_name), M.clean(r.instruction)]))
const live = M.mapTests(testRows)
tests.all = live.all
tests.popular = live.popular

fs.writeFileSync(path.join(site, 'data.js'), 'window.TL_DATA=' + JSON.stringify(data) + ';')
fs.writeFileSync(path.join(site, 'tests-data.js'), 'window.TL_TESTS=' + JSON.stringify(tests) + ';')
console.log(`fallback refreshed: ${branches.length} branches, ${packages.length} packages, ${Object.keys(data.prep).length} prep, ${live.all.length} tests`)
