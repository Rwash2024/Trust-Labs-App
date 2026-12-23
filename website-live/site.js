/* Shared layout + behaviours for the inner pages (header, footer, cart, effects) */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer:fine)').matches;
  const ic = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M22 17v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3l2 5-2.5 1.5a11 11 0 0 0 6 6L14 12z"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 1-13.4 7.8L3 21l1.3-4.4A9 9 0 1 1 21 12z"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
    flask: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M7.5 15h9"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    drop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 5.6a5.5 5.5 0 0 0-7.8 0L12 6.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 22l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/></svg>',
    card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20M6 15h4"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 10h18"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>'
  };

  /* ---------- cart (shared across pages via localStorage) ---------- */
  const KEY = 'tl_mock_cart';
  const cart = {
    get() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } },
    set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} paintCart(); window.dispatchEvent(new Event('tl-cart')); },
    has(id) { return cart.get().some(x => x.id === id); },
    add(it) { const c = cart.get(); if (!c.some(x => x.id === it.id)) { c.push(it); cart.set(c); } },
    remove(id) { cart.set(cart.get().filter(x => x.id !== id)); },
    total() { return cart.get().reduce((a, x) => a + (x.price || 0), 0); }
  };
  function paintCart() {
    const n = cart.get().length, b = $('#cartN'), c = $('#cart');
    if (!b) return; b.textContent = n; c.classList.toggle('has', n > 0);
  }

  /* ---------- layout ---------- */
  const page = document.body.dataset.page || '';
  const menu = [['home', 'index.html', 'الرئيسية'], ['packages', 'packages.html', 'الباقات والتحاليل'], ['trust-card', 'trust-card.html', 'كارت الثقة'], ['branches', 'branches.html', 'فروعنا'], ['prep', 'prep.html', 'شروط التحاليل'], ['about', 'about.html', 'من نحن'], ['contact', 'contact.html', 'تواصل معنا']];
  const head = `
<div class="progress" id="progress"></div>
<div class="strip"><div class="wrap"><span><i class="pulse-dot"></i>الخط الساخن <b>16183</b></span><span>السبت - الخميس: 8ص - 11م</span></div></div>
<header class="nav" id="nav"><div class="wrap">
  <a class="brand" href="index.html" aria-label="Trust Labs"><img src="img/logo-ar.png" alt="Trust Labs - معمل تثق به"></a>
  <nav aria-label="القائمة الرئيسية"><ul class="menu">${menu.map(([k, h, t]) => `<li><a href="${h}"${k === page ? ' aria-current="page"' : ''}>${t}</a></li>`).join('')}</ul></nav>
  <div class="nav-end">
    <button class="cart" id="cart" type="button" aria-label="سلة الحجز" aria-expanded="false">${ic.flask}<b id="cartN">0</b></button>
    <a class="btn btn-primary mag" href="booking.html">احجز موعدك</a>
  </div>
</div></header>`;
  const foot = `
<footer><div class="wrap">
  <div class="f-grid">
    <div><img src="img/logo-white-full.png" alt="Trust Labs"><p>معمل تثق به. من أفضل 10 معامل تحاليل طبية في مصر.</p><div class="soc soc-foot"><a href="https://www.facebook.com/TrustLabsEgypt" target="_blank" rel="noopener" aria-label="فيسبوك" title="فيسبوك"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 8.5V7c0-.8.3-1.2 1.3-1.2H17V3h-2.4C12 3 11 4.6 11 6.8v1.7H9V11.5h2V21h3v-9.5h2.4l.4-3z"/></svg></a><a href="https://www.instagram.com/trust.labs/" target="_blank" rel="noopener" aria-label="إنستجرام" title="إنستجرام"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="17.2" cy="6.8" r="1.1"/></svg></a><a href="https://www.linkedin.com/company/trust-labs-egypt" target="_blank" rel="noopener" aria-label="لينكدإن" title="لينكدإن"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 9h3v10H5zM6.5 4.5a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6zM10 9h2.9v1.4c.5-.9 1.6-1.6 3.1-1.6 3 0 3.5 2 3.5 4.5V19h-3v-5c0-1.2 0-2.700-1.700-2.700S13 12.800 13 14v5h-3z"/></svg></a></div></div>
    <div><h4>الموقع</h4><ul><li><a href="index.html">الرئيسية</a></li><li><a href="packages.html">الباقات والتحاليل</a></li><li><a href="branches.html">فروعنا</a></li><li><a href="about.html">من نحن</a></li></ul></div>
    <div><h4>مساعدة</h4><ul><li><a href="prep.html">شروط التحاليل</a></li><li><a href="trust-card.html">كارت الثقة</a></li><li><a href="complaints.html">الشكاوى والاقتراحات</a></li><li><a href="rate-visit.html">قيّم زيارتك</a></li><li><a href="terms.html">الشروط والأحكام</a></li><li><a href="privacy.html">سياسة الخصوصية</a></li></ul></div>
    <div><h4>تواصل</h4><ul><li>الخط الساخن 16183</li><li>السبت - الخميس 8ص - 11م</li></ul><a class="fqr" href="https://app.trustlabseg.com/?utm_source=website&utm_medium=qr&utm_campaign=app_promo" target="_blank" rel="noopener"><img src="img/app-qr.svg" alt="QR لتطبيق Trust Labs"><span><b>حمّل التطبيق</b><small>امسح الكود بالكاميرا</small></span></a></div>
  </div>
  <div class="copy"><span dir="ltr">© 2026 Trust Labs. All rights reserved.</span><span dir="ltr">Designed &amp; Developed by Mohamed Rwash · v1.0</span></div>
</div></footer>
<div class="toast" id="toast"></div>`;
  document.body.insertAdjacentHTML('afterbegin', head);
  document.body.insertAdjacentHTML('beforeend', foot);
  paintCart();

  /* toast */
  const toast = $('#toast'); let tt;
  const say = m => { toast.textContent = m; toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('show'), 2600); };

  /* scroll */
  const prog = $('#progress'), nav = $('#nav');
  const onScroll = () => {
    const h = document.documentElement;
    prog.style.transform = `scaleX(${scrollY / (h.scrollHeight - innerHeight || 1)})`;
    nav.classList.toggle('stuck', scrollY > 20);
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* reveal + count */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
  const co = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; co.unobserve(e.target);
    /* target and suffix are re-read every frame: the dashboard value can arrive mid-animation */
    const el = e.target, to = () => +el.dataset.count, suf = () => el.dataset.suffix || '', plain = el.dataset.plain, t0 = performance.now();
    const tick = t => { const k = Math.min(1, (t - t0) / 1600), v = Math.round(to() * (1 - Math.pow(1 - k, 4)));
      el.textContent = (plain ? v : v.toLocaleString('en')) + (k === 1 ? suf() : ''); if (k < 1) requestAnimationFrame(tick); };
    reduce ? (el.textContent = to() + suf()) : requestAnimationFrame(tick);
    setTimeout(() => { el.textContent = (plain ? to() : to().toLocaleString('en')) + suf(); }, 1800);
  }), { threshold: .6 });

  const tilt = (el, max) => {
    if (!fine || reduce || el._t) return; el._t = 1;
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.style.transform = `perspective(900px) rotateY(${x * -max}deg) rotateX(${y * max}deg) translateY(-4px)`; });
    el.addEventListener('pointerleave', () => el.style.transform = '');
  };
  const mag = b => {
    if (b._m) return; b._m = 1;
    if (fine && !reduce) {
      b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .22}px,${(e.clientY - r.top - r.height / 2) * .3}px)`; });
      b.addEventListener('pointerleave', () => b.style.transform = '');
    }
    b.addEventListener('click', e => { const r = b.getBoundingClientRect(), s = document.createElement('span'), d = Math.max(r.width, r.height);
      s.className = 'ripple'; s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`; b.appendChild(s); setTimeout(() => s.remove(), 600); });
  };
  const init = (root = document) => {
    $$('.rv:not(.in),.rv-l:not(.in)', root).forEach(el => io.observe(el));
    $$('[data-count]', root).forEach(el => co.observe(el));
    $$('.tilt', root).forEach(c => tilt(c, 8));
    $$('.mag', root).forEach(mag);
  };

  /* decorative hero background (blobs, ECG, bubbles) */
  $$('[data-deco]').forEach(h => {
    h.insertAdjacentHTML('afterbegin', '<div class="blob b1"></div><div class="blob b2"></div><svg class="ecg" viewBox="0 0 1400 160" preserveAspectRatio="none" aria-hidden="true"><path d="M0 80 H300 L330 80 L350 30 L380 130 L405 10 L430 80 H700 L730 80 L750 40 L775 120 L800 20 L825 80 H1100 L1130 80 L1150 45 L1175 115 L1200 25 L1225 80 H1400"/></svg><div class="bubbles"></div><div class="vlp" data-vlp="rand" data-seed="' + (document.body.dataset.page || 'p') + '" aria-hidden="true"></div>');
    const b = $('.bubbles', h);
    if (!reduce) for (let i = 0; i < 4; i++) { const e = document.createElement('i'), s = 8 + Math.random() * 16;
      e.style.cssText = `width:${s}px;height:${s}px;left:${Math.random() * 100}%;animation-duration:${8 + Math.random() * 10}s;animation-delay:${-Math.random() * 12}s;--dx:${(Math.random() - .5) * 80}px`; b.appendChild(e); }
  });

  /* fly-to-cart for any element */
  const fly = (from) => {
    const c = $('#cart'); if (!c || reduce) return;
    const a = from.getBoundingClientRect(), t = c.getBoundingClientRect(), d = document.createElement('div');
    d.className = 'fly'; d.style.left = a.left + a.width / 2 - 9 + 'px'; d.style.top = a.top + a.height / 2 - 9 + 'px'; document.body.appendChild(d);
    requestAnimationFrame(() => { d.style.transform = `translate(${t.left - a.left}px,${t.top - a.top}px) scale(.4)`; d.style.opacity = '.4'; });
    setTimeout(() => { d.remove(); c.classList.add('bump'); setTimeout(() => c.classList.remove('bump'), 500); }, 800);
  };

  /* confetti */
  const confetti = () => {
    if (reduce) return;
    const cv = document.createElement('canvas'); cv.className = 'conf'; document.body.appendChild(cv);
    const x = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight;
    const cols = ['#43C97E', '#2E9A5A', '#1F8F5A', '#B6F0CF', '#8BE0AE'];
    const ps = Array.from({ length: 150 }, () => ({ x: innerWidth / 2, y: innerHeight * .4, vx: (Math.random() - .5) * 18, vy: -Math.random() * 16 - 4, s: 5 + Math.random() * 7, r: Math.random() * 6, c: cols[Math.random() * 5 | 0] }));
    let f = 0; const loop = () => { x.clearRect(0, 0, cv.width, cv.height);
      ps.forEach(p => { p.vy += .45; p.x += p.vx; p.y += p.vy; p.r += .2; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); });
      if (++f < 140) requestAnimationFrame(loop); else cv.remove(); };
    loop();
  };

  window.TL = { $, $$, ic, cart, say, init, fly, confetti, reduce, fine, data: window.TL_DATA };
  document.addEventListener('DOMContentLoaded', () => init());
  if (document.readyState !== 'loading') init();
})();
