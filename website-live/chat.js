/* Trust Labs website chat widget.
   - Free-text questions go to the existing `chat-assistant` Supabase function (Claude).
   - If that is unavailable (e.g. API credit), or for the quick-action buttons, it answers locally
     from the real branches / tests / packages / prep data, so the chat is never dead. */
(() => {
  const cfg = window.TL_CHAT_CONFIG || {};
  /* WhatsApp + hotline follow the "محتوى الموقع" tab of the app's dashboard once live-data.js has loaded it */
  let WA = '201277610492', HOT = '16183';
  const useSettings = () => { const S = window.TL_SETTINGS || {}; if (S.whatsapp) WA = S.whatsapp; if (S.hotline) HOT = S.hotline; };
  useSettings(); addEventListener('tl-settings', useSettings);
  const APP = 'https://app.trustlabseg.com/?utm_source=website&utm_medium=chat&utm_campaign=app_promo';
  const RES = 'http://webresults.trustlabseg.com/Login/Index/?Type=';
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = 'chat.css'; document.head.appendChild(link);

  /* ---------- load local data if the page did not ---------- */
  const need = src => new Promise(res => { const s = document.createElement('script'); s.src = src; s.onload = s.onerror = res; document.body.appendChild(s); });
  const ready = (async () => { if (!window.TL_DATA) await need('data.js'); if (!window.TL_TESTS) await need('tests-data.js'); })();
  /* packages: replace the bundled copy with what is saved in the admin dashboard */
  ready.then(() => { if (!window.TL_LIVE_PK) need('live-packages.js'); });
  /* prep conditions: refresh from the app's live table so the chat answers with the same list as the page */
  ready.then(async () => { if (!cfg.url || !cfg.key) return; try { const r = await fetch(cfg.url + '/rest/v1/prep_instructions?select=test_name,instruction', { headers: { apikey: cfg.key, Authorization: 'Bearer ' + cfg.key } }); if (!r.ok) return; const rows = await r.json(); if (Array.isArray(rows) && rows.length) { const o = {}; rows.forEach(x => { if (x.test_name && x.instruction) o[x.test_name] = x.instruction; }); TL_DATA.prep = o; } } catch (e) {} });

  /* ---------- DOM ---------- */
  const root = document.createElement('div');
  root.innerHTML = `
  <button class="tlc-fab" type="button" aria-label="افتح الشات" aria-expanded="false"><svg class="c" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" stroke-width="2.6"/></svg><svg class="x" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg><i class="tlc-dot"></i></button>
  <div class="tlc-tip" hidden><button type="button" aria-label="إغلاق">×</button>محتاج مساعدة؟<small>اسألني عن الفروع والأسعار والحجز</small></div>
  <section class="tlc" role="dialog" aria-label="مساعد معمل ترست" hidden>
    <header class="tlc-h"><span class="tlc-av"><img src="img/mark-white.png" alt="" style="filter:brightness(.55) saturate(3) hue-rotate(-5deg)"></span>
      <div class="tlc-ht"><b>مساعد معمل ترست</b><span><i></i><em id="tlcMode">متصل الآن</em></span></div>
      <button type="button" data-clear title="محادثة جديدة" aria-label="محادثة جديدة"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 15.5-6.3L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.3L3 16M3 21v-5h5"/></svg></button>
      <button type="button" data-close title="إغلاق" aria-label="إغلاق"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg></button></header>
    <div class="tlc-m" id="tlcM" aria-live="polite"></div>
    <div class="tlc-q" id="tlcQ"></div>
    <form class="tlc-f" id="tlcF"><input id="tlcI" type="text" maxlength="500" placeholder="اكتب سؤالك هنا..." autocomplete="off" aria-label="رسالتك"><button type="submit" aria-label="إرسال"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/></svg></button></form>
    <div class="tlc-foot">المساعد بيجاوب عن الخدمات فقط، ومش بيفسّر نتايج ولا بيشخّص.</div>
  </section>`;
  document.body.appendChild(root);
  const fab = $('.tlc-fab', root), panel = $('.tlc', root), tip = $('.tlc-tip', root), msgs = $('#tlcM'), quick = $('#tlcQ'), input = $('#tlcI'), form = $('#tlcF'), modeEl = $('#tlcMode');
  const dot = $('.tlc-dot', root);

  /* ---------- helpers ---------- */
  const fmt = n => Number(n).toLocaleString('en');
  const ar = s => String(s).toLowerCase().replace(/[ً-ٟـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^a-z0-9؀-ۿ]+/g, ' ').trim();
  const md = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\n/g, '<br>');
  const store = { get() { try { return JSON.parse(sessionStorage.getItem('tl_chat')) || []; } catch (e) { return []; } }, set(v) { try { sessionStorage.setItem('tl_chat', JSON.stringify(v.slice(-40))); } catch (e) {} } };
  let log = store.get(), busy = false;

  const scroll = () => { msgs.scrollTop = msgs.scrollHeight; };
  const render = (m, animate = true) => {
    const el = document.createElement('div'); el.className = 'tlc-r ' + m.r; if (!animate) el.style.animation = 'none';
    el.innerHTML = (m.r === 'bot' ? '<span class="tlc-mini"><img src="img/mark-white.png" alt="" style="filter:brightness(.55) saturate(3)"></span>' : '') + `<div class="tlc-b">${m.html || md(m.t)}</div>`;
    msgs.appendChild(el); scroll(); return el;
  };
  const push = m => { log.push(m); store.set(log); return render(m); };
  const typing = () => { const el = document.createElement('div'); el.className = 'tlc-r bot'; el.innerHTML = '<span class="tlc-mini"><img src="img/mark-white.png" alt="" style="filter:brightness(.55) saturate(3)"></span><div class="tlc-b tlc-typing"><i></i><i></i><i></i></div>'; msgs.appendChild(el); scroll(); return el; };
  const setQuick = list => { quick.innerHTML = list.map(([l, v]) => `<button class="tlc-chip" type="button" data-q="${esc(v)}">${esc(l)}</button>`).join(''); };
  const MAIN = [['📅 احجز تحليل', 'حجز'], ['📍 أقرب فرع', 'فروع'], ['💰 سعر تحليل', 'سعر'], ['📋 شروط التحضير', 'شروط'], ['📄 نتيجتي', 'نتيجة'], ['💬 موظف', 'موظف']];

  /* ---------- local brain ---------- */
  const alias = [['cbc', 'complete blood picture'], ['صورة دم', 'complete blood picture'], ['سكر تراكمي', 'hba1c'], ['سكر', 'glucose'], ['فيتامين د', 'vitamin d'], ['فيتامين ب12', 'vitamin b12'], ['فيتامين', 'vitamin'], ['غدة', 'thyroid'], ['كبد', 'liver'], ['كلي', 'creatinine'], ['كوليسترول', 'cholesterol'], ['دهون', 'lipid'], ['بول', 'urine'], ['براز', 'stool'], ['حديد', 'iron'], ['انيميا', 'ferritin'], ['حمل', 'hcg'], ['هرمون', 'hormone'], ['نقرس', 'uric'], ['كالسيوم', 'calcium'], ['تجلط', 'pt inr'], ['سيوله', 'pt inr']];
  const STOP = new Set(['فين', 'اقرب', 'فرع', 'فروع', 'عايز', 'عايزه', 'اعرف', 'سعر', 'اسعار', 'بكام', 'كام', 'تحليل', 'تحاليل', 'تكلفه', 'ايه', 'هو', 'هي', 'في', 'من', 'على', 'عن', 'لو', 'ممكن', 'احجز', 'حجز', 'شروط', 'تحضير', 'عندكم', 'عندي', 'لل', 'ال', 'بتاع', 'الفرع', 'محتاج', 'اريد', 'ابغي', 'price', 'cost', 'how', 'much', 'the', 'of', 'test', 'branch', 'where']);
  const findTests = q => {
    let s = ar(q); const hit = alias.map(([k, v]) => [ar(k), v]).filter(([k]) => s.includes(k)).sort((a, b) => b[0].length - a[0].length)[0];
    if (hit) s = s.replace(hit[0], hit[1]);
    const toks = s.split(' ').filter(t => t && !STOP.has(t)); if (!toks.length || !window.TL_TESTS) return [];
    const nq = toks.join(' '), pop = new Set(TL_TESTS.popular.map(c => 't' + c));
    const all = TL_TESTS.all.map(([c, n, p]) => ({ id: 't' + c, code: c, name: n, price: p, k: ar(n) }));
    const wordHit = (k, t) => t.length === 1 ? (' ' + k + ' ').includes(' ' + t + ' ') : (' ' + k).includes(' ' + t) || (t.length >= 3 && k.includes(t));
    const sc = i => (i.k.includes(nq) ? 0 : 10) + (i.k.startsWith(toks[0]) ? 0 : 3) + (pop.has(i.id) ? -4 : 0) + i.k.length / 100;
    return all.filter(i => toks.every(t => wordHit(i.k, t))).sort((a, b) => sc(a) - sc(b)).slice(0, 4);
  };
  const h24 = (n, ap) => { n = +n; return ap === 'م' ? (n === 12 ? 12 : n + 12) : (n === 12 ? 0 : n); };
  const openNow = hours => {
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Africa/Cairo' })), d = now.getDay(), hr = now.getHours() + now.getMinutes() / 60;
    const part = d === 5 ? (hours.split('|')[1] || '') : hours.split('|')[0], m = part.match(/(\d+)\s*(ص|م)\s*-\s*(\d+)\s*(ص|م)/);
    return !!m && hr >= h24(m[1], m[2]) && hr < h24(m[3], m[4]);
  };
  const branchCards = list => '<div class="tlc-cards">' + list.map(b => { const on = openNow(b.hours); return `<div class="tlc-card"><b>${esc(b.name)} <span class="tlc-st ${on ? 'on' : 'off'}">${on ? 'مفتوح الآن' : 'مغلق الآن'}</span></b><small>${esc(b.address)}</small><small>${esc(b.hours)}</small><div class="row"><a class="tlc-chip" href="tel:${b.phone}">📞 ${b.phone}</a><a class="tlc-chip" target="_blank" rel="noopener" href="${b.maps}">📍 الخريطة</a></div></div>`; }).join('') + '</div>';

  /* keep only the branches that match the MOST words of the question (so "مدينة نصر" does not pull in "شارع النصر") */
  const matchBranches = q => {
    if (!window.TL_DATA) return [];
    const flat = TL_DATA.branches.flatMap(g => g.list.map(b => ({ ...b, gov: g.gov })));
    const toks = ar(q).split(' ').filter(t => t.length >= 3 && !STOP.has(t)); if (!toks.length) return [];
    const scored = flat.map(b => { const k = ar(b.name + ' ' + b.address + ' ' + b.gov), nm = ar(b.name); return [b, toks.filter(t => k.includes(t)).length, toks.filter(t => nm.includes(t)).length]; });
    const best = Math.max(...scored.map(s => s[1]));
    return best ? scored.filter(s => s[1] === best).sort((a, b) => b[2] - a[2]).map(s => s[0]) : [];
  };
  const actions = {
    book: () => ({ html: 'تقدر تحجز زيارة منزلية أو في الفرع في أقل من دقيقة، وتختار الميعاد والتحاليل بنفسك.<div class="row" style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><a class="tlc-chip solid" href="booking.html">📅 احجز دلوقتي</a><a class="tlc-chip" target="_blank" rel="noopener" href="https://wa.me/' + WA + '">💬 واتساب</a></div>' }),
    contact: () => ({ html: 'فريقنا موجود ليك على الخط الساخن <b>' + HOT + '</b> (السبت - الخميس 8ص - 11م) أو واتساب.<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><a class="tlc-chip solid" href="tel:' + HOT + '">📞 اتصل ' + HOT + '</a><a class="tlc-chip" target="_blank" rel="noopener" href="https://wa.me/' + WA + '">💬 واتساب</a><a class="tlc-chip" href="complaints.html">✉️ شكوى أو اقتراح</a><a class="tlc-chip" href="rate-visit.html">⭐ قيّم زيارتك</a></div>' }),
    results: () => ({ html: 'تقدر تحمّل نتيجتك أونلاين. اختار نوع حسابك:<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">' + [['Individual', '👤 مريض'], ['Doctor', '🩺 طبيب'], ['Hospital', '🏥 مستشفى'], ['Center', '🔬 مركز']].map(([t, l]) => `<a class="tlc-chip" target="_blank" rel="noopener" href="${RES}${t}">${l}</a>`).join('') + '</div>' }),
    branches: q => {
      const D = TL_DATA.branches, flat = D.flatMap(g => g.list.map(b => ({ ...b, gov: g.gov })));
      const hit = matchBranches(q);
      if (hit.length && hit.length <= 5) return { html: 'دي الفروع اللي لقيتها:' + branchCards(hit) };
      if (hit.length) return { html: 'لقيت ' + hit.length + ' فرع، دي أول 5:' + branchCards(hit.slice(0, 5)) + '<a class="tlc-chip" href="branches.html" style="margin-top:8px">كل الفروع</a>' };
      return { html: 'عندنا <b>19 فرع</b> في القاهرة والجيزة والفيوم وبني سويف والغردقة وشرم الشيخ. قولّي اسم منطقتك (مثال: المهندسين، مدينة نصر، التجمع) وأدلّك على أقرب فرع.', quick: D.map(g => [g.gov, 'فروع ' + g.gov]) };
    },
    price: q => {
      const r = findTests(q);
      if (!r.length) return { html: 'اكتب اسم التحليل (بالإنجليزي أو العربي، مثال: Vitamin D أو سكر أو غدة) وأقولك سعره.', quick: [['Vitamin D', 'سعر vitamin d'], ['CBC', 'سعر cbc'], ['TSH', 'سعر tsh'], ['سكر صايم', 'سعر blood glucose fasting']] };
      return { html: 'دي التحاليل اللي لقيتها:<div class="tlc-cards">' + r.map(t => `<div class="tlc-card"><b style="direction:ltr;text-align:start">${esc(t.name)}</b><div class="row"><span class="pr">${fmt(t.price)} ج.م</span><button class="tlc-chip" type="button" data-add="${t.id}|${esc(t.name)}|${t.price}">+ أضف للحجز</button></div></div>`).join('') + '</div><small style="color:var(--muted);display:block;margin-top:6px">الأسعار حسب القايمة الحالية وممكن تتغير.</small>' };
    },
    packages: () => ({ html: 'باقات الفحص:<div class="tlc-cards">' + TL_DATA.packages.slice(0, 6).map(p => `<div class="tlc-card"><b>${esc(p.name)}</b><small>${p.count} تحليل</small><div class="row"><span class="pr">${fmt(p.price)} ج.م</span></div></div>`).join('') + '</div><a class="tlc-chip" href="packages.html" style="margin-top:8px">كل الباقات والتفاصيل</a>' }),
    prep: q => {
      const s = ar(q).split(' ').filter(t => t.length >= 3 && !STOP.has(t)), P = TL_DATA.prep || {};
      const hit = Object.entries(P).filter(([n]) => s.some(t => ar(n).includes(t)))[0];
      if (hit) return { html: '<b>' + esc(hit[0]) + '</b><br>' + esc(hit[1]) + '<div style="margin-top:8px"><a class="tlc-chip" href="prep.html">كل شروط التحاليل</a></div>' };
      return { html: 'غالبية تحاليل الدم محتاجة <b>صيام من 6 لـ 8 ساعات</b> (مياه بس مسموحة)، وتحليل البول الأفضل <b>أول بول الصبح</b>. اكتب اسم تحليلك وأقولك شرطه بالظبط.', quick: [['HbA1c', 'شروط HbA1c'], ['سكر صايم', 'شروط سكر صائم'], ['PSA', 'شروط PSA']] };
    },
    card: () => ({ html: '<b>كارت الثقة</b>: خصم 25% على كل التحاليل لمدة سنة، وملف طوارئ بالـ QR، وبرنامج نقاط. شخصي <b>250 ج.م</b> أو عائلي (حتى 5 أفراد) <b>650 ج.م</b>.<div style="margin-top:8px"><a class="tlc-chip solid" href="trust-card.html">اطلب كارتك</a></div>' }),
    app: () => ({ html: 'حمّل تطبيق معمل ترست وتابع عينتك وحجوزاتك من الموبايل:<div style="margin-top:8px"><a class="tlc-chip solid" target="_blank" rel="noopener" href="' + APP + '">📱 افتح التطبيق</a></div>' }),
    hours: () => ({ t: 'مواعيد الشغل: السبت - الخميس من 8 ص لـ 11 م، والجمعة إجازة. فرع المهندسين بيفتح الجمعة من 10 ص لـ 10 م. (بعض فروع شرم الشيخ ليها مواعيد مختلفة، شوف صفحة الفروع).' }),
    medical: () => ({ html: 'مقدرش أفسّر نتايج أو أشخّص حالة، ده دور الدكتور المتابع. تقدر تتواصل معانا أو تعرض نتيجتك على طبيبك.' + actions.contact().html })
  };
  const intent = q => {
    const s = ar(q);
    if (/(^|\s)(مرحبا|اهلا|السلام|هاي|هلا|صباح|مساء|hello|hi)(\s|$)/.test(s) && s.split(' ').length <= 4) return 'hello';
    if (/(تفسير|اشرح|يعني ايه|خطير|عالي|عاليه|وطي|مرض|دوا|علاج|اعراض|تشخيص)/.test(s) && /(نتيج|تحليلي|قراءه|مستوي|نسبه)/.test(s)) return 'medical';
    if (/(موظف|واتساب|واتس|كلم|اتصال|خدمه عملاء|شكوي|اشتكي|اقتراح|مشكله|رقم|تليفون|مدير)/.test(s)) return 'contact';
    if (/(نتيجه|نتايج|نتيجتي|استلم|حمل نتيجه|الرزلت|result)/.test(s)) return 'results';
    if (/(كارت|خصم|نقاط)/.test(s)) return 'card';
    if (/(تطبيق|اب |app)/.test(s + ' ')) return 'app';
    if (/(مواعيد|بتفتح|بتقفل|ساعات|يفتح|يقفل|مفتوح|الجمعه)/.test(s) && !/فرع/.test(s)) return 'hours';
    if (/(شروط|صيام|اصوم|تحضير|اجهز|اكل قبل|قبل التحليل|prep)/.test(s)) return 'prep';
    if (/(باقه|باقات|فحص شامل|باكدج|package)/.test(s)) return 'packages';
    if (/(فرع|فروع|عنوان|فين|اقرب|منطقه|branch|address)/.test(s) && !/(سعر|بكام)/.test(s)) return 'branches';
    if (/(سعر|اسعار|بكام|كام|تكلف|price|cost)/.test(s)) return 'price';
    if (/(حجز|احجز|موعد|زياره|منزلي|تحصيل|booking)/.test(s)) return 'book';
    if (s.split(' ').length <= 4 && matchBranches(q).length && matchBranches(q).length < 12) return 'branches';   // just an area name
    const t = findTests(q); if (t.length && s.split(' ').length <= 4) return 'price';
    return null;
  };
  const local = q => {
    const i = intent(q);
    if (i === 'hello') return { t: 'أهلًا بيك في معمل ترست 👋 أقدر أساعدك في الحجز والفروع والأسعار وشروط التحاليل. تحب نبدأ بإيه؟', quick: MAIN };
    if (i === 'branches') return actions.branches(q);
    if (i === 'price') return actions.price(q);
    if (i === 'prep') return actions.prep(q);
    if (i === 'book') return actions.book();
    if (i === 'contact') return actions.contact();
    if (i === 'results') return actions.results();
    if (i === 'packages') return actions.packages();
    if (i === 'card') return actions.card();
    if (i === 'app') return actions.app();
    if (i === 'hours') return actions.hours();
    if (i === 'medical') return actions.medical();
    return { html: 'مش متأكد إني فهمت قصدك 🙏 جرّب تسأل عن فرع أو سعر تحليل أو الحجز، أو كلّم فريقنا على <b>' + HOT + '</b>.', quick: MAIN };
  };

  /* ---------- AI (existing Supabase function) ---------- */
  const aiDown = () => { try { return +sessionStorage.getItem('tl_chat_ai_down') > Date.now(); } catch (e) { return false; } };
  const markDown = () => { try { sessionStorage.setItem('tl_chat_ai_down', String(Date.now() + 5 * 60 * 1000)); } catch (e) {} setMode(false); };
  const setMode = ai => { modeEl.textContent = ai ? 'مساعد ذكي · متصل' : 'ردود سريعة · متصل'; };
  async function askAI(text) {
    if (!cfg.url || !cfg.key || aiDown()) throw new Error('ai-off');
    const history = log.filter(m => m.t || m.html).map(m => ({ role: m.r === 'bot' ? 'assistant' : 'user', content: m.t || m.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() })).slice(-12);
    while (history.length && history[0].role !== 'user') history.shift();
    if (history.length && history[history.length - 1].role === 'user') history.pop();   // current message is sent separately
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 25000);
    try {
      const res = await fetch(cfg.url + '/functions/v1/chat-assistant', { method: 'POST', signal: ctl.signal, headers: { apikey: cfg.key, Authorization: 'Bearer ' + cfg.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ message: text, history }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.reply) throw new Error(data.error || 'bad-response');
      setMode(true); return data.reply;
    } finally { clearTimeout(to); }
  }

  /* ---------- send ---------- */
  async function send(text, forceLocal) {
    text = text.trim(); if (!text || busy) return; busy = true; form.querySelector('button').disabled = true; quick.innerHTML = '';
    push({ r: 'user', t: text });
    const tp = typing(), wait = ms => new Promise(r => setTimeout(r, ms));
    let out = null;
    const i = intent(text);
    /* structured intents are answered instantly from real data; open questions go to the AI first */
    const longQ = text.split(/\s+/).length > 5 && i !== 'contact';   // long open questions are better answered by the AI first
    if (forceLocal || (i && i !== 'medical' && !longQ)) { await wait(450 + Math.random() * 300); out = local(text); }
    else {
      try { const r = await askAI(text); out = { t: r }; }
      catch (e) { if (e.message !== 'ai-off') markDown(); await wait(300); out = local(text); }
    }
    tp.remove(); push(out.html ? { r: 'bot', html: out.html } : { r: 'bot', t: out.t });
    setQuick(out.quick || MAIN.slice(0, 4)); busy = false; form.querySelector('button').disabled = false; if (innerWidth > 620) input.focus();
  }

  /* ---------- wiring ---------- */
  const open = o => {
    panel.hidden = !o; fab.classList.toggle('open', o); fab.setAttribute('aria-expanded', o); tip.hidden = true; if (dot) dot.style.display = 'none';
    if (o) { panel.classList.remove('in'); void panel.offsetWidth; panel.classList.add('in'); if (!msgs.children.length) start(); setTimeout(() => { scroll(); if (innerWidth > 620) input.focus(); }, 60); }
  };
  const start = () => {
    msgs.innerHTML = '';
    if (log.length) { log.forEach(m => render(m, false)); setQuick(MAIN.slice(0, 4)); return; }
    push({ r: 'bot', t: 'أهلًا بيك في **معمل ترست** 👋\nأنا مساعدك الرقمي، أقدر أساعدك في الحجز والفروع والأسعار وشروط التحاليل.' }); setQuick(MAIN);
  };
  fab.addEventListener('click', () => open(panel.hidden));
  $('[data-close]', root).addEventListener('click', () => open(false));
  $('[data-clear]', root).addEventListener('click', () => { log = []; store.set(log); start(); });
  tip.addEventListener('click', e => { if (e.target.tagName !== 'BUTTON') open(true); else tip.hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) open(false); });
  form.addEventListener('submit', e => { e.preventDefault(); const v = input.value; input.value = ''; send(v); });
  quick.addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (!b) return; const v = b.dataset.q;
    const map = { 'حجز': 'احجز موعد', 'فروع': 'فين أقرب فرع', 'سعر': 'عايز أعرف سعر تحليل', 'شروط': 'شروط التحاليل', 'نتيجة': 'عايز أستلم نتيجتي', 'موظف': 'عايز أكلم موظف' };
    const label = b.textContent.replace(/^[^؀-ۿa-zA-Z0-9]+/, '').trim(); send(map[v] ? label : v, true); });
  msgs.addEventListener('click', e => {
    const a = e.target.closest('[data-add]'); if (!a || a.classList.contains('on')) return;
    const [id, name, price] = a.dataset.add.split('|');
    try { const c = JSON.parse(localStorage.getItem('tl_mock_cart')) || []; if (!c.some(x => x.id === id)) { c.push({ id, name, price: +price }); localStorage.setItem('tl_mock_cart', JSON.stringify(c)); } } catch (x) {}
    window.dispatchEvent(new Event('tl-cart')); a.classList.add('on'); a.textContent = '✓ اتضاف';
    if (!msgs.querySelector('[data-checkout]')) { const n = document.createElement('div'); n.dataset.checkout = 1; push({ r: 'bot', html: 'تمام ✅ اتضاف لحجزك. <a class="tlc-chip solid" href="booking.html" style="margin-top:6px">كمّل الحجز</a>' }); }
  });
  /* the first question after load always uses data, so wait for it */
  ready.then(() => { if (!aiDown()) setMode(!!(cfg.url && cfg.key) && false); modeEl.textContent = 'متصل الآن'; });
  setTimeout(() => { if (panel.hidden && !sessionStorage.getItem('tl_chat_tip')) { tip.hidden = false; try { sessionStorage.setItem('tl_chat_tip', '1'); } catch (e) {} setTimeout(() => { tip.hidden = true; }, 9000); } }, 7000);
})();
