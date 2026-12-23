import test from 'node:test'
import assert from 'node:assert/strict'
import { pickNumbers, loadSiteNumbers } from './siteNumbers.js'

const brand = { hotline: '16183', whatsapp: '201277610492' }

test('pickNumbers uses the dashboard values when filled', () => {
  assert.deepEqual(pickNumbers({ hotline: '19999', whatsapp: '201000000000' }, brand), { hotline: '19999', whatsapp: '201000000000' })
})

test('pickNumbers falls back to the brand for empty or missing values', () => {
  assert.deepEqual(pickNumbers({ hotline: '  ', whatsapp: null }, brand), brand)
  assert.deepEqual(pickNumbers(null, brand), brand)
})

// fake supabase client: from(table).select().eq().maybeSingle()
const fakeClient = (result) => ({
  from: (table) => ({ select: () => ({ eq: () => ({ maybeSingle: () => (table === 'site_settings' ? result : Promise.reject(new Error('table'))) }) }) }),
})

test('loadSiteNumbers reads the site_settings row', async () => {
  const n = await loadSiteNumbers(fakeClient(Promise.resolve({ data: { hotline: '19999', whatsapp: '' }, error: null })), brand)
  assert.deepEqual(n, { hotline: '19999', whatsapp: '201277610492' })
})

test('loadSiteNumbers keeps the brand numbers when the table is missing or there is no client', async () => {
  assert.deepEqual(await loadSiteNumbers(fakeClient(Promise.resolve({ data: null, error: { message: 'relation does not exist' } })), brand), brand)
  assert.deepEqual(await loadSiteNumbers(fakeClient(Promise.reject(new Error('offline'))), brand), brand)
  assert.deepEqual(await loadSiteNumbers(null, brand), brand)
})
