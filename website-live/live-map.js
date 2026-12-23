/* Turns rows from the app's dashboard tables into the shapes the site already uses (TL_DATA / TL_TESTS). Pure functions, no network. */
(function (root) {
  const clean = s => String(s ?? '').replace(/[<>"]/g, '');
  const bySort = rows => [...rows].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

  /* [{governorate,...}] -> [{gov, list:[{name,address,phone,hours,maps}]}], governorates in order of first branch */
  function mapBranches(rows) {
    const groups = new Map();
    bySort(rows || []).forEach(r => {
      const gov = clean(r.governorate), name = clean(r.name), address = clean(r.address);
      const maps = r.maps_url ? clean(r.maps_url) : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(name + ' ' + address);
      if (!groups.has(gov)) groups.set(gov, []);
      groups.get(gov).push({ name, address, phone: clean(r.phone), hours: clean(r.hours), maps });
    });
    return [...groups].map(([gov, list]) => ({ gov, list }));
  }

  /* [{code,name,price,popular}] -> {all:[[code,name,price]], popular:[code]} */
  function mapTests(rows) {
    const all = (rows || []).map(r => [clean(r.code), clean(r.name), Number(r.price)]);
    const popular = (rows || []).filter(r => r.popular).map(r => clean(r.code));
    return { all, popular };
  }

  /* images the app ships itself are stored as "/assets/..."; on the website they live on the app's domain */
  const APP = 'https://app.trustlabseg.com';
  const absUrl = u => (typeof u === 'string' && u.startsWith('/') && !u.startsWith('//') ? APP + u : u);
  const cleanList = v => (Array.isArray(v) ? v : []).map(o => {
    const out = {};
    Object.keys(o || {}).forEach(k => { out[k] = o[k] == null ? null : clean(/_url$/.test(k) ? absUrl(o[k]) : o[k]); });
    return out;
  });

  /* "+800K" -> {n:800, suffix:'K+'} (the counters show number then suffix); null when there is no number */
  function parseStat(s) {
    const t = clean(s).trim(), m = t.match(/\d+/);
    if (!m) return null;
    const rest = t.replace(m[0], '').replace(/\s+/g, '');
    const plus = rest.includes('+'), letters = rest.replace(/\+/g, '');
    return { n: Number(m[0]), suffix: letters + (plus ? '+' : '') };
  }

  function mapAbout(row) {
    const r = row || {};
    return {
      tagline: clean(r.tagline), founded: clean(r.founded_year), branches: clean(r.branches_count), cases: clean(r.cases_count),
      story: [clean(r.story_p1), clean(r.story_p2)],
      pillars: cleanList(r.pillars), team: cleanList(r.team), accreditations: cleanList(r.accreditations),
    };
  }

  const SETTING_KEYS = ['hero_title', 'hero_subtitle', 'hero_button', 'hero_image_url', 'hotline', 'whatsapp', 'email'];
  /* only filled-in values, so an empty dashboard field never blanks out the site's own copy */
  function mapSettings(row) {
    const r = row || {}, out = {};
    SETTING_KEYS.forEach(k => { const v = clean(r[k]).trim(); if (v) out[k] = v; });
    const phones = (Array.isArray(r.contact_phones) ? r.contact_phones : []).map(p => clean(p).trim()).filter(Boolean);
    if (phones.length) out.contact_phones = phones;
    return out;
  }

  /* the numbers written into the site today; swapNumbers turns them into the dashboard's (whole numbers only) */
  const BUILT_IN = { hotline: '16183', whatsapp: '201277610492', contact: '01277610492' };
  function swapNumbers(text, S) {
    const s = S || {}, to = { hotline: s.hotline, whatsapp: s.whatsapp, contact: (s.contact_phones || [])[0] };
    let out = String(text);
    Object.keys(BUILT_IN).forEach(k => {
      if (!to[k] || to[k] === BUILT_IN[k]) return;
      out = out.replace(new RegExp('(^|\\D)' + BUILT_IN[k] + '(?!\\d)', 'g'), (m, pre) => pre + to[k]);
    });
    return out;
  }

  const api = { clean, mapBranches, mapTests, mapAbout, mapSettings, parseStat, swapNumbers, BUILT_IN };
  root.TL_MAP = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
