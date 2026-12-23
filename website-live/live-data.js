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

  const api = { loadTable, on, fire };
  root.TL_LIVE = Object.assign(root.TL_LIVE || {}, api);
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TL_LIVE;
})(typeof window !== 'undefined' ? window : globalThis);
