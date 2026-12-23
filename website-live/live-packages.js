/* الباقات (الاسم والسعر والتحاليل) من لوحة أدمن التطبيق. data.js يفضل نسخة احتياطية لو الاتصال فشل. */
(() => {
  const cfg = window.TL_CHAT_CONFIG || {};
  if (!cfg.url || !cfg.key || !window.TL_DATA || window.TL_LIVE_PK) return;
  const clean = s => String(s ?? '').replace(/[<>"]/g, '');
  window.TL_LIVE_PK = fetch(cfg.url + '/rest/v1/packages_local?select=id,name,price,test_count,tests&order=sort_order', { headers: { apikey: cfg.key, Authorization: 'Bearer ' + cfg.key } })
    .then(r => r.ok ? r.json() : Promise.reject(new Error(r.status)))
    .then(rows => {
      if (!Array.isArray(rows) || !rows.length) return;
      const list = rows.map(r => { const tests = (r.tests || []).map(clean); return { id: clean(r.id), name: clean(r.name), price: Number(r.price), count: r.test_count || tests.length, tests }; });
      /* same array object, so code that already holds a reference sees the new data */
      TL_DATA.packages.splice(0, TL_DATA.packages.length, ...list);
      /* a package saved in the cart earlier must not keep its old price */
      try {
        const cart = JSON.parse(localStorage.getItem('tl_mock_cart')) || [];
        cart.forEach(it => { const p = list.find(x => x.id === it.id); if (p) { it.price = p.price; it.name = 'باقة ' + p.name; } });
        localStorage.setItem('tl_mock_cart', JSON.stringify(cart));
      } catch (e) {}
      window.dispatchEvent(new Event('tl-packages'));
      window.dispatchEvent(new Event('tl-cart'));
    })
    .catch(() => {});
})();
