/* Shared helpers for the website's complaint + rating forms.
   Same rules as the app: Egyptian phone validation (src/lib/phone.js) and direct inserts into the app's Supabase tables. */
(() => {
  const SB = window.TL_CHAT_CONFIG || {};
  const normDigits = t => String(t ?? '').replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06f0));
  const cleanPhone = v => { let d = normDigits(v).replace(/\D/g, ''); if (d.startsWith('0020')) d = d.slice(4); else if (d.startsWith('20') && d.length > 11) d = d.slice(2); if (d.startsWith('1') && d.length === 10) d = '0' + d; return d.slice(0, 11); };
  const looksFake = d => { if (/^(\d)\1+$/.test(d)) return true; if (/(\d)\1{6,}/.test(d)) return true; if (/^(\d\d)\1{3,}$/.test(d)) return true;
    if (d.length >= 8 && d === d.slice(0, 3).repeat(6).slice(0, d.length)) return true; const a = '01234567890123456789', b = '98765432109876543210'; return a.includes(d) || b.includes(d); };
  const phoneError = v => { const d = cleanPhone(v); if (!d) return 'اكتب رقم الموبايل'; if (!/^01[0125]\d{8}$/.test(d)) return 'لازم يكون رقم موبايل مصري صحيح (11 رقم، يبدأ بـ 010 أو 011 أو 012 أو 015)'; if (looksFake(d.slice(3))) return 'الرقم ده شكله مش حقيقي، اكتب رقم موبايلك الصحيح'; return ''; };

  /* insert one row; on failure throws an Error carrying the database's Arabic message when it is a rate-limit */
  const insert = async (table, row) => {
    if (!SB.url || !SB.key) { const e = new Error('unavailable'); e.unavailable = true; throw e; }
    const r = await fetch(SB.url + '/rest/v1/' + table, { method: 'POST', headers: { apikey: SB.key, Authorization: 'Bearer ' + SB.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(row) });
    if (r.ok) return;
    let j = {}; try { j = await r.json(); } catch (e) {}
    const e = new Error(j.message || ('http ' + r.status)); e.hint = j.hint; e.code = j.code; e.limited = String(j.hint || '').startsWith('rate_limited') || j.code === 'P0001'; throw e;
  };
  window.TLForms = { cleanPhone, phoneError, insert };
})();
