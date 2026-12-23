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

  async function loadTests() {
    const rows = await loadTable('tests_local?select=code,name,price,popular&order=name', { page: true });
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

  const api = { loadTable, on, fire, loadBranches, refreshCartPrices, loadTests, loadAbout, setCounter };
  root.TL_LIVE = Object.assign(root.TL_LIVE || {}, api);
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TL_LIVE;
})(typeof window !== 'undefined' ? window : globalThis);
