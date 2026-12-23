/* Mini cart dropdown on the header cart icon. Works on every page (reads the same localStorage cart). */
(() => {
  const KEY = 'tl_mock_cart';
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
  const set = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} window.dispatchEvent(new Event('tl-cart')); };
  const btn = document.getElementById('cart'); if (!btn) return;
  const box = document.createElement('div');
  box.className = 'minicart'; box.id = 'mini'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'سلة الحجز'); box.hidden = true;
  btn.parentElement.style.position = 'relative'; btn.after(box);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = n => n.toLocaleString('en');

  const paint = () => {
    const c = get(), total = c.reduce((a, x) => a + (x.price || 0), 0);
    const badge = document.getElementById('cartN'); if (badge) badge.textContent = c.length; btn.classList.toggle('has', c.length > 0);
    box.innerHTML = c.length ? `
      <div class="mc-h"><b>سلة الحجز</b><span>${c.length} عنصر</span></div>
      <ul class="mc-l">${c.map(x => `<li><span class="mc-n">${esc(x.name)}</span><span class="mc-p">${fmt(x.price || 0)}</span><button class="mc-x" data-rm="${esc(x.id)}" aria-label="حذف ${esc(x.name)}">×</button></li>`).join('')}</ul>
      <div class="mc-t"><span>الإجمالي</span><b>${fmt(total)} ج.م</b></div>
      <div class="mc-a"><button class="btn tgl" data-clear>مسح الكل</button><a class="btn btn-primary" href="booking.html">كمّل الحجز</a></div>`
      : `<div class="mc-e"><b>السلة فاضية</b><p>ضيف تحاليل أو باقة وتظهر هنا.</p><a class="btn btn-primary" href="packages.html">تصفح الباقات</a></div>`;
  };
  const open = o => { box.hidden = !o; btn.setAttribute('aria-expanded', o); if (o) { paint(); box.classList.remove('in'); void box.offsetWidth; box.classList.add('in'); } };

  btn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); open(box.hidden); });
  box.addEventListener('click', e => {
    e.stopPropagation();
    const x = e.target.closest('[data-rm]');
    if (x) { const li = x.closest('li'); li.classList.add('out'); setTimeout(() => set(get().filter(i => String(i.id) !== x.dataset.rm)), 220); }
    if (e.target.closest('[data-clear]')) set([]);
  });
  document.addEventListener('click', () => { if (!box.hidden) open(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) { open(false); btn.focus(); } });
  window.addEventListener('tl-cart', () => { paint(); });
  window.addEventListener('storage', paint);
  paint();
  window.TLMini = { paint };
})();
