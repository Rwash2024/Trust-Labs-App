/* Trust Labs visual language: squares scattered on a grid, in three tints of the lab green
   (100% / 50% / 25%). `data-vlp="hero"` reproduces the supplied artwork's composition (clusters pinned to the
   edges and corners); `data-vlp="rand"` scatters squares with the same rules, seeded by `data-seed`.
   Square size is fixed (not a fraction of the section width), so it stays small on wide screens. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* the supplied artwork, as clusters: ax/ay = anchor as a fraction of the area, cells = [dx, dy, tint]; tint 1 = solid, 2 = 50%, 3 = 25% */
  const HERO = [
    { ax: 0, ay: 0, cells: [[0, 0, 2], [0, 1, 1]] },
    { ax: .25, ay: 0, cells: [[0, 0, 3], [1, 0, 2]] },
    { ax: .625, ay: 0, cells: [[0, 0, 1]] },
    { ax: 1, ay: 0, cells: [[0, 0, 2]] },
    { ax: 1, ay: .4, cells: [[0, 0, 1]] },
    { ax: 1, ay: .8, cells: [[0, 0, 1]] },
    { ax: .125, ay: .8, cells: [[0, 0, 1]] },
    { ax: 0, ay: 1, cells: [[0, 0, 3], [1, 0, 2], [2, 0, 3]] }
  ];
  const seeded = seed => { let h = 2166136261; for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return () => { h += 0x6D2B79F5; let t = Math.imul(h ^ (h >>> 15), 1 | h); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  const build = el => {
    const cell = innerWidth < 700 ? 40 : 72;
    const w = el.clientWidth || el.parentElement.clientWidth || innerWidth, h = el.clientHeight || el.parentElement.clientHeight || 600;
    const N = Math.max(4, Math.ceil(w / cell)), R = Math.max(2, Math.ceil(h / cell));
    const seen = new Set(), cells = [], add = (x, y, t) => { const k = x + ',' + y; if (x < 0 || y < 0 || x >= N || y >= R || seen.has(k)) return; seen.add(k); cells.push([x, y, t]); };
    if (el.dataset.vlp === 'hero') HERO.forEach(g => { const x0 = Math.round(g.ax * (N - 1)), y0 = Math.round(g.ay * (R - 1)); g.cells.forEach(([dx, dy, t]) => add(x0 + dx, y0 + dy, t)); });
    else {
      const r = seeded(el.dataset.seed || 'trustlabs');
      for (let y = 0; y < R; y++) for (let x = 0; x < N; x++) {
        const band = Math.max(1, Math.round(N * .09)), edge = Math.min(x, N - 1 - x) < band ? 1 : 0;   // squares live only on the side edges, never over the text in the middle
        const k = el.classList.contains('vlp-soft') ? 1.5 : 1;   // ordinary sections need a bit more density to be noticed
        if (edge && r() < .07 * k) { const t = r(); add(x, y, t < .36 ? 1 : t < .7 ? 2 : 3); }
      }
    }
    el.style.setProperty('--cell', cell + 'px');
    el.classList.toggle('vlp-dark', el.hasAttribute('data-dark'));
    el.innerHTML = cells.map(([x, y, t]) => `<i class="t${t}" style="--x:${x};--y:${y};--d:${Math.round(Math.random() * 800)}ms"></i>`).join('');
  };

  /* site-wide: every section that has no pattern of its own gets a soft (dimmer) one.  Set window.VL_ALL = false to switch it off. */
  if (window.VL_ALL !== false) document.querySelectorAll('main > section').forEach((s, i) => {
    if (s.querySelector(':scope > [data-vlp]')) return;
    const d = document.createElement('div'); d.className = 'vlp vlp-soft'; d.dataset.vlp = 'rand'; d.dataset.seed = (document.body.dataset.page || 'home') + '-' + i; d.setAttribute('aria-hidden', 'true'); s.prepend(d);
  });
  const all = [...document.querySelectorAll('[data-vlp]')];
  all.forEach(build);

  /* gentle life: now and then one square shifts to another tint (never in reduced-motion) */
  if (!reduce) setInterval(() => {
    if (document.hidden) return;
    const el = all[Math.floor(Math.random() * all.length)], cells = el && el.querySelectorAll('i'); if (!cells || !cells.length) return;
    const c = cells[Math.floor(Math.random() * cells.length)], cur = +c.className.replace('t', '') || 1;
    c.className = 't' + ((cur % 3) + 1);
  }, 2400);

  let w0 = innerWidth, t = null;
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (Math.abs(innerWidth - w0) > 80) { w0 = innerWidth; all.forEach(build); } }, 250); });
})();
