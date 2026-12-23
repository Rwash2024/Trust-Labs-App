/* Reads the site's content from the app's admin dashboard (Supabase, public anon key).
   The page always renders its bundled copy first; anything that fails here leaves it as it is. */
(function (root) {
  const PAGE = 1000;   /* Supabase REST returns at most 1000 rows per request */

  /* GET /rest/v1/<path>; with {page:true} keeps asking for the next 1000 until a short page. null on any failure. */
  async function loadTable(path, opts = {}) {
    const cfg = root.TL_CHAT_CONFIG || {};
    if (!cfg.url || !cfg.key) return null;
    const headers = { apikey: cfg.key, Authorization: 'Bearer ' + cfg.key };
    try {
      let rows = [];
      for (let from = 0; ; from += PAGE) {
        const h = opts.page ? { ...headers, Range: from + '-' + (from + PAGE - 1) } : headers;
        const r = await fetch(cfg.url + '/rest/v1/' + path, { headers: h });
        if (!r.ok) return null;
        const part = await r.json();
        if (!Array.isArray(part)) return null;
        rows = rows.concat(part);
        if (!opts.page || part.length < PAGE) return rows;
      }
    } catch (e) {
      return null;
    }
  }

  const on = (name, fn) => root.addEventListener && root.addEventListener('tl-' + name, fn);
  const fire = name => root.dispatchEvent && root.dispatchEvent(new Event('tl-' + name));

  const M = () => root.TL_MAP;
  /* swap the contents, not the array: page code that already holds a reference sees the new data */
  const replace = (arr, list) => { arr.splice(0, arr.length, ...list); };

  async function loadBranches() {
    const rows = await loadTable('branches?select=governorate,name,address,phone,hours,maps_url,sort_order&order=sort_order');
    if (!rows || !rows.length || !root.TL_DATA || !Array.isArray(root.TL_DATA.branches)) return;
    replace(root.TL_DATA.branches, M().mapBranches(rows));
    fire('branches');
  }

  /* a test saved in the cart earlier must not keep its old price (cart ids for tests are 't' + code) */
  function refreshCartPrices(all) {
    try {
      const price = new Map(all.map(([code, , p]) => ['t' + code, p]));
      const cart = JSON.parse(root.localStorage.getItem('tl_mock_cart')) || [];
      cart.forEach(it => { if (price.has(it.id)) it.price = price.get(it.id); });
      root.localStorage.setItem('tl_mock_cart', JSON.stringify(cart));
    } catch (e) {}
  }

  /* one saved cart item gets a new price (used by the homepage test cards, ids 'idx-<name>') */
  function setCartPrice(id, price) {
    try {
      const cart = JSON.parse(root.localStorage.getItem('tl_mock_cart')) || [];
      const it = cart.find(x => x.id === id);
      if (!it || !(price > 0)) return;
      it.price = price;
      root.localStorage.setItem('tl_mock_cart', JSON.stringify(cart));
    } catch (e) {}
  }

  async function loadTests() {
    const rows = await loadTable('tests_local?select=code,name,price,popular&order=name,code', { page: true });
    const T = root.TL_TESTS;
    if (!rows || !rows.length || !T || !Array.isArray(T.all)) return;
    const live = M().mapTests(rows);
    replace(T.all, live.all);
    replace(T.popular, live.popular);
    refreshCartPrices(live.all);
    fire('tests');
    fire('cart');
  }

  async function loadAbout() {
    const rows = await loadTable('about_content?select=*&id=eq.1');
    if (!rows || !rows.length) return;
    root.TL_ABOUT = M().mapAbout(rows[0]);
    fire('about');
  }

  /* a [data-count] counter (site.js animates it when it scrolls into view): point it at a dashboard value like "+800K" */
  function setCounter(el, value) {
    const s = el && M().parseStat(value);
    if (!s) return;
    el.dataset.count = String(s.n);
    if (s.suffix) el.dataset.suffix = s.suffix; else delete el.dataset.suffix;
    if (el.textContent.trim() !== '0') el.textContent = (el.dataset.plain ? s.n : s.n.toLocaleString('en')) + s.suffix;
  }

  /* "محتوى الموقع" values into the page: [data-set="key"] text, [data-set-href="tel:key" | "wa:key"] links,
     [data-set-src="key"] images (shown once they have a picture). A key the dashboard left empty changes nothing. */
  const HREF = { tel: v => 'tel:' + v, wa: v => 'https://wa.me/' + v };
  function applySettings(doc, S) {
    if (!doc || !S) return;
    doc.querySelectorAll('[data-set]').forEach(el => { const v = S[el.dataset.set]; if (v) el.textContent = v; });
    doc.querySelectorAll('[data-set-href]').forEach(el => {
      const [kind, key] = el.dataset.setHref.split(':'), v = S[key];
      if (v && HREF[kind]) el.href = HREF[kind](v);
    });
    doc.querySelectorAll('[data-set-src]').forEach(el => { const v = S[el.dataset.setSrc]; if (v) { el.src = v; el.hidden = false; } });
    /* the hotline / WhatsApp / contact number written anywhere else in the page (text and links) */
    if (!doc.createTreeWalker || !doc.body) return;
    const w = doc.createTreeWalker(doc.body, 4 /* NodeFilter.SHOW_TEXT */);
    for (let n = w.nextNode(); n; n = w.nextNode()) { const t = M().swapNumbers(n.nodeValue, S); if (t !== n.nodeValue) n.nodeValue = t; }
    doc.querySelectorAll('a[href]').forEach(a => { const h = a.getAttribute('href'), t = M().swapNumbers(h, S); if (t !== h) a.setAttribute('href', t); });
  }

  async function loadSettings() {
    const rows = await loadTable('site_settings?select=*&id=eq.1');
    if (!rows || !rows.length) return;
    root.TL_SETTINGS = M().mapSettings(rows[0]);
    applySettings(root.document, root.TL_SETTINGS);
    fire('settings');
  }

  const api = { loadTable, on, fire, loadBranches, refreshCartPrices, loadTests, loadAbout, setCounter, applySettings, loadSettings, setCartPrice };
  root.TL_LIVE = Object.assign(root.TL_LIVE || {}, api);
  /* every page: hero text and contact numbers follow the dashboard */
  if (root.document && root.document.readyState) {
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', loadSettings); else loadSettings();
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TL_LIVE;
})(typeof window !== 'undefined' ? window : globalThis);
