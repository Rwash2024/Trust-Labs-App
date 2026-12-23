# Shared Website Content (Plan 1 of 2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The public website (`website-live/`) reads branches, tests/prices, about content, hotline/WhatsApp/contact numbers and the homepage hero from the same Supabase tables the app's admin dashboard edits, with the bundled copy as fallback.

**Architecture:** Same pattern as the existing `live-packages.js`: the page renders from the bundled fallback (`data.js`, `tests-data.js`, HTML text) first, then one shared loader fetches live rows with the public anon key, maps them with pure functions, replaces the data in place and fires an event the page re-renders on. A new singleton table `site_settings` plus an admin tab "محتوى الموقع" cover the hero and phone numbers. Offers and booking discounts are **Plan 2** (separate plan, written after this one is live).

**Tech Stack:** Plain HTML/JS site (no build), Supabase REST (anon key from `website-live/chat-config.js`), React 19 + Vite admin in `src/pages/admin/`, Node 20+ built-in test runner (`node --test`) for the pure mappers.

**Spec:** `docs/superpowers/specs/2026-12-23-shared-website-dashboard-design.md`

## Global Constraints

- The bundled fallback always renders first; a failed or slow fetch leaves the page exactly as it is today (no blank sections, no zero prices).
- Every string from the database is passed through the existing `clean` rule (`String(s ?? '').replace(/[<>"]/g, '')`) before it goes into HTML.
- Writes to new tables only for `(auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'`, same as `branch_role_migration.sql`; public read only.
- Supabase REST returns at most 1000 rows per request: any list that can exceed that (tests: 1117 rows) must page with the `Range` header.
- Migrations are applied to the live project `thghrkzeyfinbspaascz` only after Mohamed says yes; each piece is checked on the live website and approved before the next.
- Arabic UI copy in Egyptian Arabic, matching the existing admin tabs.

## Review Focus

1. Supabase down / anon key rejected → page keeps the bundled data, no console-visible crash beyond a caught fetch error. (Task 1 test `loadTable resolves null on network error`.)
2. A branch with empty `maps_url` (16 of 19 today) → the map button still works, using a Google Maps search for name + address. (Task 1 test `mapBranches builds a search link when maps_url is empty`.)
3. A test the customer already put in the cart changes price in the dashboard → cart shows the new price on next load, same as packages do. (Task 3 test `refreshCartPrices updates test prices`.)
4. A hotline or WhatsApp field left empty in the dashboard → the site keeps the bundled number instead of showing an empty link. (Task 5 test `mapSettings drops empty values`.)
5. Text containing `<script>` or quotes typed into the dashboard → rendered as plain text. (Task 1 test `clean strips tags and quotes`.)

---

### Task 1: Shared loader and pure mappers

**Files:**
- Create: `website-live/live-map.js` (pure functions, works as a browser script and as a Node module)
- Create: `website-live/live-data.js` (fetching, paging, events)
- Test: `website-live/tests/live-map.test.js`

**Interfaces:**
- Produces (on `window.TL_MAP`, and `module.exports` under Node):
  - `clean(s: any) -> string`
  - `mapBranches(rows: {governorate,name,address,phone,hours,maps_url,sort_order}[]) -> {gov: string, list: {name,address,phone,hours,maps}[]}[]` — groups by governorate in order of first appearance after sorting by `sort_order`; `maps` = `maps_url` or `https://www.google.com/maps/search/?api=1&query=` + encodeURIComponent(name + ' ' + address).
  - `mapTests(rows: {code,name,price,popular}[]) -> {all: [code,name,price][], popular: code[]}` — same shape as `window.TL_TESTS`.
  - `mapAbout(row) -> {tagline, founded, branches, cases, story: [p1,p2], pillars, team, accreditations}`.
  - `mapSettings(row) -> object` with only non-empty values among `hero_title, hero_subtitle, hero_button, hero_image_url, hotline, whatsapp, contact_phones (string[]), email`.
- Produces (on `window.TL_LIVE`): `loadTable(path: string, {page?: boolean}) -> Promise<array|null>` — GETs `cfg.url + '/rest/v1/' + path` with `apikey` + `Authorization: Bearer`, pages with `Range: 0-999`, `1000-1999`, … until a short page when `page` is true; resolves `null` on any error or empty config. `TL_LIVE.on(name, fn)` = `window.addEventListener('tl-' + name, fn)`.

- [ ] **Step 1: Write the failing tests** in `website-live/tests/live-map.test.js` using `node:test` + `node:assert/strict`:
  - `clean strips tags and quotes`: `clean('<b>"x"</b>') === 'bx/b'`, `clean(null) === ''`.
  - `mapBranches groups by governorate in sort order`: rows Cairo(sort 1), Giza(sort 0), Cairo(sort 2) → `[{gov:'الجيزة',…},{gov:'القاهرة', list.length 2}]`.
  - `mapBranches builds a search link when maps_url is empty`: `maps` starts with `https://www.google.com/maps/search/?api=1&query=`.
  - `mapTests returns TL_TESTS shape`: `all[0]` is `[code,name,price]` with `price` a Number; `popular` lists only codes with `popular: true`.
  - `mapSettings drops empty values`: `{hotline:'', whatsapp:'201277610492'}` → `{whatsapp:'201277610492'}`.
  - `loadTable resolves null on network error`: stub `global.fetch = () => Promise.reject(new Error())`, set `global.window = {TL_CHAT_CONFIG:{url:'x',key:'k'}}`, require `live-data.js`, expect `null`.
  - `loadTable pages past 1000 rows`: stub fetch returning 1000 rows then 117 → resolves 1117 rows, second call's `Range` header is `1000-1999`.
- [ ] **Step 2: Run** `node --test website-live/tests/` — expected FAIL (modules missing).
- [ ] **Step 3: Implement** `live-map.js` and `live-data.js` (IIFE that assigns to `window`, plus `if (typeof module !== 'undefined') module.exports = …`).
- [ ] **Step 4: Run** `node --test website-live/tests/` — expected PASS.
- [ ] **Step 5: Commit** `git add website-live/live-map.js website-live/live-data.js website-live/tests && git commit -m "website: shared live-data loader and mappers"`

### Task 2: Branches from the dashboard

**Files:**
- Modify: `website-live/branches.html:24-60` (include scripts; wrap `draw` so it re-reads `TL_DATA.branches` on `tl-branches`)
- Modify: `website-live/index.html:163-165` (three hard-coded branch cards → rendered from the first three branches of `TL_DATA.branches`, the bundled cards stay as the no-JS fallback)
- Modify: `website-live/live-data.js` (add `loadBranches()`)

**Interfaces:**
- Consumes: `TL_LIVE.loadTable`, `TL_MAP.mapBranches`.
- Produces: `TL_LIVE.loadBranches()` — loads `branches?select=governorate,name,address,phone,hours,maps_url,sort_order&order=sort_order`, replaces `TL_DATA.branches` in place (`splice`, like packages), dispatches `tl-branches`. Does nothing if the result is null or empty.

- [ ] **Step 1:** Add test `loadBranches keeps fallback when fetch returns []` to `website-live/tests/live-map.test.js` (TL_DATA.branches unchanged, no event).
- [ ] **Step 2:** Run `node --test website-live/tests/` — FAIL.
- [ ] **Step 3:** Implement `loadBranches`, add `<script src="chat-config.js"></script><script src="live-map.js"></script><script src="live-data.js"></script>` after `data.js` on `branches.html` and `index.html`, call `TL_LIVE.loadBranches()` and re-render on `tl-branches`.
- [ ] **Step 4:** Run tests — PASS. Then preview `website-live` locally, check branches page shows 19 branches, pills per governorate, call and map links work; change nothing in the DB.
- [ ] **Step 5:** Commit `website: branches read live from the dashboard`.

### Task 3: Tests and prices from the dashboard

**Files:**
- Modify: `website-live/live-data.js` (add `loadTests()`, `refreshCartPrices(list)`)
- Modify: `website-live/packages.html`, `website-live/booking.html` (include scripts, re-render test lists on `tl-tests`)
- Modify: `website-live/chat.js:14-17` (load `live-data.js` the same way it loads `live-packages.js`; it already reads `TL_TESTS.all` / `.popular`)

**Interfaces:**
- Produces: `TL_LIVE.loadTests()` — `loadTable('tests_local?select=code,name,price,popular&order=name', {page:true})` → `mapTests` → replaces `TL_TESTS.all` and `TL_TESTS.popular` in place → `refreshCartPrices` → dispatch `tl-tests` then `tl-cart`.
- Produces: `refreshCartPrices(all: [code,name,price][])` — for each item in `localStorage.tl_mock_cart` whose `id` equals a test code, set `price` to the live price.

- [ ] **Step 1:** Add tests `refreshCartPrices updates test prices` (cart item `{id:'259',price:1000}` + live `['259','25-Hydroxy Vitamin D',1440]` → price 1440, package items untouched) and `loadTests replaces arrays in place` (same array object identity before and after).
- [ ] **Step 2:** Run — FAIL.
- [ ] **Step 3:** Implement; add the scripts; hook re-render.
- [ ] **Step 4:** Run tests — PASS. Preview: packages page search finds a test only in rows 1001–1117 (e.g. last by name), booking page adds a test with the live price.
- [ ] **Step 5:** Commit `website: tests and prices read live from the dashboard`.

### Task 4: About content from the dashboard

**Files:**
- Modify: `website-live/about.html` (mark the tagline, the 4 stat numbers, the two story paragraphs, pillars, team and accreditations blocks with `data-about="…"` hooks; fill them on `tl-about`)
- Modify: `website-live/index.html` hero stats (founded / branches / cases counters) — same hooks
- Modify: `website-live/live-data.js` (add `loadAbout()`)

**Interfaces:**
- Produces: `TL_LIVE.loadAbout()` — `about_content?select=*&id=eq.1` → `mapAbout` → `window.TL_ABOUT` → dispatch `tl-about`. Counter animation reads its target from the element's `data-n` (set before the animation starts).

- [ ] **Step 1:** Add test `mapAbout keeps stat strings as written` (`cases_count: '+800K'` stays `'+800K'`; missing `team` → `[]`).
- [ ] **Step 2:** Run — FAIL.
- [ ] **Step 3:** Implement and wire the hooks.
- [ ] **Step 4:** Run tests — PASS. **Before going live:** show Mohamed that the dashboard currently says 24 branches / +800K cases vs the site's 19 / 500K and have him correct the "من نحن" tab first.
- [ ] **Step 5:** Commit `website: about content reads live from the dashboard`.

### Task 5: `site_settings` table and the "محتوى الموقع" admin tab

**Files:**
- Create: `supabase/site_settings_migration.sql`
- Create: `src/pages/admin/SiteContentTab.jsx`
- Modify: `src/pages/admin/AdminDashboard.jsx:5-40` (import + `{ key: 'site', label: 'محتوى الموقع' }` after `about`)
- Modify: `website-live/live-map.js` (`mapSettings` already from Task 1 — no change unless fields differ)

**Interfaces:**
- Table `site_settings`: `id int primary key default 1 check (id = 1)`, `hero_title text`, `hero_subtitle text`, `hero_button text`, `hero_image_url text`, `hotline text`, `whatsapp text` (international digits, e.g. `201277610492`), `contact_phones jsonb not null default '[]'`, `email text`, `updated_at timestamptz default now()`. Seed row id 1 with today's values: hero title «معمل تثق به، ونتيجة تطمئن عليها», current hero sub-text, button «احجز تحليل الآن», hotline `16183`, whatsapp `201277610492`, contact_phones `["01277610492"]`. Policies: `public read site_settings` (select using true) and `admin write site_settings` (same expression as `branch_role_migration.sql`).
- Admin tab: one form, fields above, hero image uploaded to bucket `trust-labs-images` the same way `FeaturedTestsTab.jsx` does; saves with `update(...).eq('id', 1)` like `AboutTab.jsx`. WhatsApp field validated as digits starting with `20`; hotline digits only.

- [ ] **Step 1:** Write the migration; run it against a Supabase branch or local stack and check `select * from site_settings` as anon returns the row and an anon `update` is refused.
- [ ] **Step 2:** Build the tab; `npm run lint` clean; `npm run build` succeeds.
- [ ] **Step 3:** Preview the admin locally, edit the hotline, reload — value persists (local/branch DB only).
- [ ] **Step 4:** Ask Mohamed before applying `site_settings_migration.sql` to live (pass as a file with `-f`, never inline multi-line SQL in PowerShell).
- [ ] **Step 5:** Commit `admin: site content tab (hero + contact numbers)`.

### Task 6: Website reads hero and numbers

**Files:**
- Modify: `website-live/index.html` (hero `h1`, sub-text, button, image get `data-set="hero_title"` etc.; every `16183` → `<span data-set="hotline">16183</span>`, `tel:` links get `data-set-href="tel:hotline"`)
- Modify: `website-live/site.js:59-61` (footer hotline), `website-live/contact.html`, `website-live/trust-card.html` (same hooks)
- Modify: `website-live/chat.js:7` (`WA` / `HOT` read from `TL_SETTINGS` when present)
- Modify: `website-live/live-data.js` (add `loadSettings()`, `applySettings(root)`)

**Interfaces:**
- Produces: `TL_LIVE.loadSettings()` — `site_settings?select=*&id=eq.1` → `mapSettings` → `window.TL_SETTINGS` → `applySettings(document)` → dispatch `tl-settings`. `applySettings` sets `textContent` for `[data-set]`, `href` for `[data-set-href]` (`tel:<hotline>`, `https://wa.me/<whatsapp>`), `src` for `[data-set-src]`; a key missing from `TL_SETTINGS` leaves the element as is.

- [ ] **Step 1:** Add test `applySettings leaves elements alone for missing keys` (use a minimal fake element list; no jsdom dependency).
- [ ] **Step 2:** Run — FAIL.
- [ ] **Step 3:** Implement and add hooks/scripts on every page that shows a number or the hero.
- [ ] **Step 4:** Run tests — PASS. Preview with a changed hotline on the branch DB: header, hero, footer, contact page and chat all show it.
- [ ] **Step 5:** Commit `website: hero and contact numbers read live from the dashboard`.

### Task 7: App uses the same numbers

**Files:**
- Create: `src/lib/siteSettings.js` — `useSiteSettings() -> {hotline: string, whatsapp: string}`; fetches `site_settings` once per session, falls back to `'16183'` / `'201277610492'`.
- Modify: `src/lib/chatFlows.js:10`, `src/components/ChatWidget.jsx:410-414`, `src/pages/DeleteData.jsx:6`, `src/pages/InternationalContact.jsx:17,40-46` to use it.

- [ ] **Step 1:** Implement hook and replace the listed hard-coded numbers.
- [ ] **Step 2:** `npm run lint`, `npm run build` clean.
- [ ] **Step 3:** Preview app: chat widget and contact page show the number from the DB.
- [ ] **Step 4:** Commit `app: hotline and WhatsApp from site_settings`.

### Task 8: Fallback refresh script

**Files:**
- Create: `scripts/refresh-site-fallback.mjs` — reads anon key from `website-live/chat-config.js`, loads branches, packages, prep and tests (paged) with `live-map.js`, and rewrites `website-live/data.js` (`branches`, `packages`, `prep`) and `website-live/tests-data.js`, keeping their current `window.TL_DATA=` / `window.TL_TESTS=` format.
- Modify: `package.json` scripts: `"site:refresh": "node scripts/refresh-site-fallback.mjs"`.

- [ ] **Step 1:** Run it; `git diff --stat website-live/data.js website-live/tests-data.js` shows only data changes; `node --test website-live/tests/` still passes.
- [ ] **Step 2:** Open the site with the network blocked to Supabase: everything still renders from the refreshed copy.
- [ ] **Step 3:** Commit `scripts: refresh the website fallback data from the dashboard`.

## Go-live order (each one approved by Mohamed on the live site)

Task 2 branches → Task 3 tests → Task 4 about (after he fixes the numbers) → Task 5 migration (his yes) → Task 6 hero + numbers → Task 7 app → Task 8. Then write Plan 2: offers and booking discounts.
