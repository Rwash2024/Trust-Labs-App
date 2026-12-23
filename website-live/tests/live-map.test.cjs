/* Run: node --test website-live/tests/*.test.cjs */
const test = require('node:test');
const assert = require('node:assert/strict');

global.window = { TL_CHAT_CONFIG: { url: 'https://x.supabase.co', key: 'k' } };
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
/* the site files are plain browser scripts: run them the way a page would, then read what they put on window */
const load = f => vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), { filename: f });
load('live-map.js'); load('live-data.js');
const M = window.TL_MAP, L = window.TL_LIVE;

const realFetch = global.fetch;
test.afterEach(() => { global.fetch = realFetch; });

test('clean strips tags and quotes', () => {
  assert.equal(M.clean('<b>"x"</b>'), 'bx/b');
  assert.equal(M.clean(null), '');
});

const br = (governorate, name, sort_order, maps_url = null) =>
  ({ governorate, name, address: 'شارع ' + name, phone: '0110', hours: '8ص - 11م', maps_url, sort_order });

test('mapBranches groups by governorate in sort order', () => {
  const out = M.mapBranches([br('القاهرة', 'أ', 1, 'https://m/a'), br('الجيزة', 'ب', 0, 'https://m/b'), br('القاهرة', 'ج', 2, 'https://m/c')]);
  assert.deepEqual(out.map(g => g.gov), ['الجيزة', 'القاهرة']);
  assert.equal(out[1].list.length, 2);
  assert.deepEqual(out[1].list[0], { name: 'أ', address: 'شارع أ', phone: '0110', hours: '8ص - 11م', maps: 'https://m/a' });
});

test('mapBranches builds a search link when maps_url is empty', () => {
  const [g] = M.mapBranches([br('القاهرة', 'فرع حلوان', 0, '')]);
  assert.ok(g.list[0].maps.startsWith('https://www.google.com/maps/search/?api=1&query='));
  assert.ok(g.list[0].maps.endsWith(encodeURIComponent('فرع حلوان شارع فرع حلوان')));
});

test('mapTests returns TL_TESTS shape', () => {
  const out = M.mapTests([{ code: '259', name: '25-Hydroxy Vitamin D', price: '1440', popular: true }, { code: '1', name: 'CBC', price: 100, popular: false }]);
  assert.deepEqual(out.all[0], ['259', '25-Hydroxy Vitamin D', 1440]);
  assert.equal(typeof out.all[0][2], 'number');
  assert.deepEqual(out.popular, ['259']);
});

test('mapSettings drops empty values', () => {
  assert.deepEqual(M.mapSettings({ id: 1, hotline: '', whatsapp: '201277610492', contact_phones: [], email: null }), { whatsapp: '201277610492' });
  assert.deepEqual(M.mapSettings({ contact_phones: ['01277610492', ''] }), { contact_phones: ['01277610492'] });
});

test('loadTable resolves null on network error', async () => {
  global.fetch = () => Promise.reject(new Error('offline'));
  assert.equal(await L.loadTable('branches?select=*'), null);
});

test('loadTable pages past 1000 rows', async () => {
  const ranges = [];
  global.fetch = (url, opts) => {
    ranges.push(opts.headers.Range);
    const n = ranges.length === 1 ? 1000 : 117;
    return Promise.resolve({ ok: true, json: () => Promise.resolve(Array.from({ length: n }, (_, i) => ({ i }))) });
  };
  const rows = await L.loadTable('tests_local?select=code', { page: true });
  assert.equal(rows.length, 1117);
  assert.deepEqual(ranges, ['0-999', '1000-1999']);
});

/* ---- live loaders: fake page state ---- */
const events = [];
window.dispatchEvent = e => { events.push(e.type); return true; };
const respond = rows => () => Promise.resolve({ ok: true, json: () => Promise.resolve(rows) });

test('loadBranches keeps fallback when fetch returns []', async () => {
  const before = [{ gov: 'القاهرة', list: [{ name: 'x' }] }];
  window.TL_DATA = { branches: before.slice() };
  events.length = 0;
  global.fetch = respond([]);
  await L.loadBranches();
  assert.deepEqual(window.TL_DATA.branches, before);
  assert.deepEqual(events, []);
});

test('loadBranches replaces the list in place and fires tl-branches', async () => {
  const arr = [{ gov: 'old', list: [] }];
  window.TL_DATA = { branches: arr };
  events.length = 0;
  global.fetch = respond([br('الجيزة', 'فرع الدقي', 0, 'https://m/d')]);
  await L.loadBranches();
  assert.equal(window.TL_DATA.branches, arr);
  assert.equal(arr[0].gov, 'الجيزة');
  assert.deepEqual(events, ['tl-branches']);
});

const store = {};
window.localStorage = global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };

test('refreshCartPrices updates test prices', () => {
  store.tl_mock_cart = JSON.stringify([{ id: 't259', name: 'Vit D', price: 1000 }, { id: 'golden-men', name: 'باقة', price: 4860 }]);
  L.refreshCartPrices([['259', '25-Hydroxy Vitamin D', 1440]]);
  const cart = JSON.parse(store.tl_mock_cart);
  assert.equal(cart[0].price, 1440);
  assert.deepEqual(cart[1], { id: 'golden-men', name: 'باقة', price: 4860 });
});

test('loadTests replaces arrays in place', async () => {
  const all = [['1', 'old', 1]], popular = ['1'];
  window.TL_TESTS = { all, popular };
  store.tl_mock_cart = '[]';
  events.length = 0;
  global.fetch = respond([{ code: '259', name: '25-Hydroxy Vitamin D', price: 1440, popular: true }]);
  await L.loadTests();
  assert.equal(window.TL_TESTS.all, all);
  assert.equal(window.TL_TESTS.popular, popular);
  assert.deepEqual(all, [['259', '25-Hydroxy Vitamin D', 1440]]);
  assert.deepEqual(popular, ['259']);
  assert.deepEqual(events, ['tl-tests', 'tl-cart']);
});

test('mapAbout keeps stat strings as written', () => {
  const a = M.mapAbout({ cases_count: '+800K', founded_year: '1989', branches_count: '24' });
  assert.equal(a.cases, '+800K');
  assert.deepEqual(a.team, []);
  assert.deepEqual(a.story, ['', '']);
});

test('parseStat splits number and suffix for the counters', () => {
  assert.deepEqual(M.parseStat('+800K'), { n: 800, suffix: 'K+' });
  assert.deepEqual(M.parseStat('24'), { n: 24, suffix: '' });
  assert.deepEqual(M.parseStat('30+'), { n: 30, suffix: '+' });
  assert.equal(M.parseStat('كتير'), null);
});

test('mapAbout points app-relative image paths at the app', () => {
  const a = M.mapAbout({ team: [{ name: 'x', title: 'y', photo_url: '/assets/a.png' }], accreditations: [{ name: 'ISO', logo_url: 'https://cdn/x.png' }] });
  assert.equal(a.team[0].photo_url, 'https://app.trustlabseg.com/assets/a.png');
  assert.equal(a.accreditations[0].logo_url, 'https://cdn/x.png');
});

test('loadAbout publishes TL_ABOUT and fires tl-about', async () => {
  events.length = 0; delete window.TL_ABOUT;
  global.fetch = respond([{ id: 1, tagline: 'شعار', founded_year: '1989' }]);
  await L.loadAbout();
  assert.equal(window.TL_ABOUT.tagline, 'شعار');
  assert.deepEqual(events, ['tl-about']);
});

test('setCounter retargets a counter that has not run yet', () => {
  const el = { dataset: { count: '500', suffix: 'K+' }, textContent: '0' };
  L.setCounter(el, '24');
  assert.equal(el.dataset.count, '24');
  assert.equal(el.dataset.suffix, undefined);
  assert.equal(el.textContent, '0');
});

test('setCounter rewrites a counter that already finished', () => {
  const el = { dataset: { count: '500', suffix: 'K+' }, textContent: '500K+' };
  L.setCounter(el, '+800K');
  assert.equal(el.textContent, '800K+');
  L.setCounter(el, 'كتير');
  assert.equal(el.textContent, '800K+');
});

/* minimal stand-in for document: querySelectorAll('[data-set]') etc. by dataset key */
const fakeRoot = els => ({ querySelectorAll: sel => {
  const key = { '[data-set]': 'set', '[data-set-href]': 'setHref', '[data-set-src]': 'setSrc' }[sel];
  return els.filter(e => key in e.dataset);
} });

test('applySettings leaves elements alone for missing keys', () => {
  const t = { dataset: { set: 'hotline' }, textContent: '16183' };
  const a = { dataset: { setHref: 'tel:hotline' }, href: 'tel:16183' };
  L.applySettings(fakeRoot([t, a]), { whatsapp: '201000000000' });
  assert.equal(t.textContent, '16183');
  assert.equal(a.href, 'tel:16183');
});

test('applySettings fills text, tel and WhatsApp links, and the banner image', () => {
  const t = { dataset: { set: 'hotline' }, textContent: '16183' };
  const tel = { dataset: { setHref: 'tel:hotline' }, href: '' };
  const wa = { dataset: { setHref: 'wa:whatsapp' }, href: '' };
  const img = { dataset: { setSrc: 'hero_image_url' }, src: '', hidden: true };
  L.applySettings(fakeRoot([t, tel, wa, img]), { hotline: '19999', whatsapp: '201000000000', hero_image_url: 'https://cdn/b.webp' });
  assert.equal(t.textContent, '19999');
  assert.equal(tel.href, 'tel:19999');
  assert.equal(wa.href, 'https://wa.me/201000000000');
  assert.equal(img.src, 'https://cdn/b.webp');
  assert.equal(img.hidden, false);
});

test('loadSettings publishes TL_SETTINGS and fires tl-settings', async () => {
  events.length = 0; delete window.TL_SETTINGS;
  window.document = fakeRoot([]);
  global.fetch = respond([{ id: 1, hotline: '16183', whatsapp: '' }]);
  await L.loadSettings();
  assert.deepEqual(window.TL_SETTINGS, { hotline: '16183' });
  assert.deepEqual(events, ['tl-settings']);
});

test('swapNumbers replaces the old hotline, WhatsApp and contact number', () => {
  const S = { hotline: '19999', whatsapp: '201000000000', contact_phones: ['01000000000'] };
  assert.equal(M.swapNumbers('كلّمنا على 16183 أو tel:16183', S), 'كلّمنا على 19999 أو tel:19999');
  assert.equal(M.swapNumbers('https://wa.me/201277610492?text=hi', S), 'https://wa.me/201000000000?text=hi');
  assert.equal(M.swapNumbers('واتساب 01277610492', S), 'واتساب 01000000000');
  assert.equal(M.swapNumbers('160183 216183', S), '160183 216183');
});

test('swapNumbers keeps numbers the dashboard left empty', () => {
  assert.equal(M.swapNumbers('16183 / 201277610492', {}), '16183 / 201277610492');
});

/* ---- final review fixes ---- */
test('setCartPrice updates one saved cart item (homepage test cards)', () => {
  store.tl_mock_cart = JSON.stringify([{ id: 'idx-Homocysteine', name: 'Homocysteine', price: 1505 }, { id: 't1', price: 5 }]);
  L.setCartPrice('idx-Homocysteine', 1600);
  const cart = JSON.parse(store.tl_mock_cart);
  assert.equal(cart[0].price, 1600);
  assert.equal(cart[1].price, 5);
});

test('loadTests pages on a stable order (name, then code)', async () => {
  window.TL_TESTS = { all: [], popular: [] };
  let url = '';
  global.fetch = u => { url = u; return Promise.resolve({ ok: true, json: () => Promise.resolve([{ code: '1', name: 'A', price: 1, popular: false }]) }); };
  await L.loadTests();
  assert.ok(url.includes('order=name,code'), url);
});
