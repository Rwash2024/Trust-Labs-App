/* Results dropdown in the header menu + floating "get the app" QR chip. Works on every page. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const base = 'http://webresults.trustlabseg.com/Login/Index/?Type=';
  const ext = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';
  const items = [
    ['Individual', 'مريض / فرد', 'حمّل نتيجة تحاليلك', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M5 21c0-4 3-7 7-7s7 3 7 7"/></svg>'],
    ['Doctor', 'طبيب', 'نتايج مرضاك بحساب الدكتور', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3v6a4 4 0 0 0 8 0V3M10 13v3a4 4 0 0 0 8 0v-1"/><circle cx="18" cy="13" r="2"/></svg>'],
    ['Hospital', 'مستشفى', 'دخول المستشفيات المتعاقدة', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21V7l8-4 8 4v14M9 21v-6h6v6M12 8v4M10 10h4"/></svg>'],
    ['Center', 'مركز', 'دخول المراكز والمعامل', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 12h6M12 9v6"/></svg>']
  ];

  /* ---- results dropdown ---- */
  const menu = $('.menu');
  if (menu) {
    const li = document.createElement('li'); li.className = 'rm-li';
    li.innerHTML = `<button class="rm-btn" type="button" aria-haspopup="true" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 14l2 2 4-4"/></svg>صفحة النتائج<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button>`;
    menu.appendChild(li);
    const pop = document.createElement('div'); pop.className = 'rm-pop'; pop.hidden = true; pop.setAttribute('role', 'menu');
    pop.innerHTML = `<div class="rm-h">اختار نوع حسابك</div>` + items.map(([t, n, d, i]) => `<a role="menuitem" href="${base}${t}" target="_blank" rel="noopener noreferrer"><span class="rm-i">${i}</span><span class="rm-t"><b>${n}</b><small>${d}</small></span><span class="rm-e">${ext}</span></a>`).join('');
    document.body.appendChild(pop);
    const btn = $('.rm-btn', li);
    const place = () => { const r = btn.getBoundingClientRect(), w = Math.min(330, innerWidth - 24); pop.style.width = w + 'px';
      let left = r.right - w; left = Math.max(12, Math.min(left, innerWidth - w - 12)); pop.style.left = left + 'px'; pop.style.top = (r.bottom + 10) + 'px'; };
    const open = o => { pop.hidden = !o; btn.setAttribute('aria-expanded', o); li.classList.toggle('open', o); if (o) { place(); pop.classList.remove('in'); void pop.offsetWidth; pop.classList.add('in'); } };
    btn.addEventListener('click', e => { e.stopPropagation(); open(pop.hidden); });
    pop.addEventListener('click', e => e.stopPropagation());
    document.addEventListener('click', () => { if (!pop.hidden) open(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) { open(false); btn.focus(); } });
    addEventListener('resize', () => { if (!pop.hidden) place(); });
    addEventListener('scroll', () => { if (!pop.hidden) place(); }, { passive: true });
  }

  /* ---- floating app QR chip (desktop only, dismissible per session) ---- */
  let dismissed = false; try { dismissed = !!sessionStorage.getItem('tl_qr_off'); } catch (e) {}
  if (!dismissed && matchMedia('(pointer:fine)').matches && innerWidth > 900) {
    const el = document.createElement('div'); el.className = 'qrchip';
    el.innerHTML = `
      <div class="qrc-pop" hidden><img src="img/app-qr.svg" alt="QR لتطبيق Trust Labs" width="150" height="150"><b>امسح وحمّل التطبيق</b><small>افتح كاميرا موبايلك وجّهها على الكود</small></div>
      <button class="qrc-b" type="button" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/></svg>حمّل التطبيق</button>
      <button class="qrc-x" type="button" aria-label="إخفاء">×</button>`;
    document.body.appendChild(el);
    const pop = $('.qrc-pop', el), b = $('.qrc-b', el);
    const show = () => el.classList.toggle('on', scrollY > 350);
    addEventListener('scroll', show, { passive: true }); show();
    b.addEventListener('click', e => { e.stopPropagation(); pop.hidden = !pop.hidden; b.setAttribute('aria-expanded', !pop.hidden); });
    document.addEventListener('click', () => { pop.hidden = true; b.setAttribute('aria-expanded', false); });
    $('.qrc-x', el).addEventListener('click', () => { el.remove(); try { sessionStorage.setItem('tl_qr_off', '1'); } catch (e) {} });
  }
})();
