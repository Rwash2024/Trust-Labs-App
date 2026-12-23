/* Trust Card page: live prices from the app's database + the order form (same rules and tables as the app's TrustCard page). */
document.addEventListener('DOMContentLoaded', () => {   // after the page's own inline script has attached the savings-calculator handlers
  const { $, $$ } = TL, F = TLForms, CFG = window.TL_BOOKING_CONFIG || {}, SB = window.TL_CHAT_CONFIG || {};
  if (!$('#tcf')) return;
  const fmt = n => Number(n).toLocaleString('en-US');
  const S = { prices: { personal: 250, family: 650 }, ct: null, fw: null, t0: Date.now(), busy: false, tried: false };   // 250 / 650 = the app's fallback

  /* ---- live prices (same function the app calls: get_trust_card_prices) ---- */
  const paintPrices = () => {
    $('[data-price=personal]').textContent = fmt(S.prices.personal) + ' جنيه'; $('[data-price=family]').textContent = fmt(S.prices.family) + ' جنيه · حتى 5 أفراد';
    $$('#seg button').forEach(b => { const fam = b.dataset.p === '650' || b.dataset.fam === '1'; b.dataset.fam = fam ? '1' : '0'; b.dataset.p = fam ? S.prices.family : S.prices.personal; b.textContent = (fam ? 'عائلي' : 'شخصي') + ' · ' + fmt(fam ? S.prices.family : S.prices.personal) + ' ج.م'; });
    const on = $$('#seg button').find(b => b.getAttribute('aria-pressed') === 'true'); if (on) on.click();   // re-run the savings calculator with the new price
    paintBox();
  };
  if (SB.url && SB.key) fetch(SB.url + '/rest/v1/rpc/get_trust_card_prices', { method: 'POST', headers: { apikey: SB.key, Authorization: 'Bearer ' + SB.key, 'Content-Type': 'application/json' }, body: '{}' })
    .then(r => r.ok ? r.json() : null).then(j => { const row = Array.isArray(j) ? j[0] : null; if (row) { S.prices = { personal: Number(row.personal_price) || S.prices.personal, family: Number(row.family_price) || S.prices.family }; } paintPrices(); }).catch(() => paintPrices());
  else paintPrices();

  /* ---- validation (same rules as the app) ---- */
  const fullNameError = value => { const w = value.trim().split(/\s+/).filter(Boolean);
    if (!w.length) return 'اكتب الاسم رباعي'; if (w.some(x => !/^[ء-يa-zA-Z]{2,}$/.test(x))) return 'الاسم لازم يكون حروف بس، وكل اسم حرفين على الأقل';
    if (w.length < 4) return `لازم الاسم يكون رباعي (كتبت ${w.length} ${w.length === 1 ? 'اسم' : 'أسماء'} بس)`; return ''; };
  const gift = () => S.fw === 'other', price = () => S.ct === 'family' ? S.prices.family : S.prices.personal;
  const errors = () => ({ ct: S.ct ? '' : 'اختار نوع الكارت', fw: S.fw ? '' : 'اختار الكارت ليك ولا لشخص تاني',
    nm: !S.fw ? '' : gift() ? ($('#tnm').value.trim() ? '' : 'اكتب اسمك') : fullNameError($('#tnm').value),
    hn: gift() ? fullNameError($('#hnm').value) : '', rel: gift() && !$('#rel').value ? 'اختار صلة القرابة' : '', ph: S.fw ? F.phoneError($('#tph').value) : '' });
  const showErrors = () => { const e = errors(); const map = { ct: 'e_ct', fw: 'e_fw', nm: 'e_nm', hn: 'e_hn', rel: 'e_rel', ph: 'e_ph' };
    for (const [k, id] of Object.entries(map)) { const el = $('#' + id); const msg = S.tried ? e[k] : ''; el.hidden = !msg; el.textContent = msg; } return Object.values(e).some(Boolean); };

  const paintBox = () => { const b = $('#pbox'); b.hidden = !S.ct; if (!S.ct) { $('#tcGo').textContent = 'اطلب الكارت'; return; }
    $('#pboxL').textContent = 'سعر الكارت ' + (S.ct === 'family' ? 'العائلي' : 'الشخصي'); $('#pboxP').textContent = fmt(price()) + ' جنيه';
    $('#pboxN').textContent = S.ct === 'family' ? 'يغطي صاحب الكارت + حتى 5 أفراد من العائلة، وخصم 25% على كل التحاليل لمدة سنة' : 'وخصم 25% على كل التحاليل لمدة سنة';
    $('#tcGo').textContent = 'اطلب الكارت — ' + fmt(price()) + ' جنيه'; };
  $('#ctChoice').addEventListener('click', e => { const b = e.target.closest('[data-ct]'); if (!b) return; S.ct = b.dataset.ct; $$('#ctChoice .ch').forEach(x => x.setAttribute('aria-pressed', x === b)); paintBox(); if (S.tried) showErrors(); });
  $('#fwChoice').addEventListener('click', e => { const b = e.target.closest('[data-fw]'); if (!b) return; S.fw = b.dataset.fw; $$('#fwChoice .ch').forEach(x => x.setAttribute('aria-pressed', x === b));
    $('#tcMore').hidden = false; $('#giftBox').hidden = !gift(); $('#nmL').textContent = gift() ? 'اسمك *' : 'اسمك رباعي *'; $('#tnm').placeholder = gift() ? 'اسمك' : 'مثلاً: محمد أحمد محمود علي'; if (S.tried) showErrors(); });
  $('#tph').addEventListener('input', e => { e.target.value = F.cleanPhone(e.target.value); if (S.tried) showErrors(); });
  ['tnm', 'hnm', 'rel'].forEach(id => $('#' + id).addEventListener('input', () => { if (S.tried) showErrors(); }));
  const showErr = m => { const e = $('#tcErr'); e.hidden = !m; e.textContent = m || ''; };

  /* ---- submit: database row is the order of record, the Formspree email is the heads-up (like the app) ---- */
  $('#tcf').addEventListener('submit', async ev => {
    ev.preventDefault(); if (S.busy) return; showErr(''); S.tried = true; if (showErrors()) return;
    if ($('#thp').value || Date.now() - S.t0 < 2500) return showErr('حصل خطأ، حاول تاني بعد شوية.');
    S.busy = true; const btn = $('#tcGo'), old = btn.textContent; btn.disabled = true; btn.textContent = 'جاري الإرسال...';
    const holder = gift() ? $('#hnm').value.trim() : $('#tnm').value.trim(), phone = $('#tph').value.trim();
    let saved = false, limited = '';
    try { await F.insert('trust_card_requests', { for_whom: S.fw, buyer_name: $('#tnm').value.trim(), card_holder_name: holder, relationship: gift() ? $('#rel').value : null, phone, card_type: S.ct }); saved = true; }
    catch (e) { console.error('saving trust card request failed', e); if (e.limited) limited = e.message; }
    if (limited) { S.busy = false; btn.disabled = false; btn.textContent = old; return showErr(limited); }
    let emailed = false;
    if (CFG.formspreeId) emailed = await fetch('https://formspree.io/f/' + CFG.formspreeId, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ requestType: 'طلب كارت الثقة', cardType: S.ct === 'family' ? 'عائلي' : 'شخصي', forWhom: gift() ? 'لشخص تاني (هدية)' : 'لنفسه', buyerName: $('#tnm').value.trim(), cardHolderName: holder, relationship: gift() ? $('#rel').value : '—', phone, price: price() + ' جنيه', bookingSource: 'موقع المعمل' }) })
      .then(r => r.ok).catch(() => false);
    if (saved || emailed) {
      $('#tcf').hidden = true; $('#tcDone').hidden = false;
      $('#tcDoneTxt').textContent = (gift() ? `هيتواصل معاك فريق خدمة العملاء لتفعيل كارت الثقة لـ ${holder}.` : 'هيتواصل معاك فريق خدمة العملاء لتفعيل كارت الثقة الخاص بيك.') + ' وبعد ما تستلمه، تقدر تفعّله بموبايلك من "ملفك الطبي".';
      TL.confetti(); $('#order').scrollIntoView({ block: 'start', behavior: 'smooth' });
    } else { S.busy = false; btn.disabled = false; btn.textContent = old; showErr('حصل خطأ أثناء إرسال الطلب، حاول تاني أو اتصل بينا على 16183.'); }
  });
});
