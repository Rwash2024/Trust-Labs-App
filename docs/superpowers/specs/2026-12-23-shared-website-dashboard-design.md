# One dashboard for the app and the website — design

Date: 2026-12-23 · Owner: Mohamed (marketing) · Status: draft, awaiting approval

## Why

Every change to the public website (a price, a branch phone, a prep instruction, a line of text)
currently comes back to Claude as a code edit. Mohamed wants to make those changes himself,
in **the app's existing admin dashboard** (`src/pages/admin/`), and have the same edit show
on the app and on the website at once. No second dashboard, nothing new to learn.

## What exists today

- The website is the static site in `website-live/` (plain HTML/JS, deployed on Vercel). Its
  content comes from hard-coded files: `data.js` (`TL_DATA.prep`, `.branches`, `.packages`),
  `tests-data.js` (`TL_TESTS.all`, `.popular`) and text written directly in the HTML pages.
- The app and its admin dashboard read and write the Supabase project `thghrkzeyfinbspaascz`.
  The admin already has tabs for packages, tests, featured tests, branches, news, prep
  instructions, about ("من نحن"), partners and Trust Card pricing. All of those tables have a
  public read policy.
- **Already shared (found while planning):** packages, prep instructions (`prep.html` fetches
  `prep_instructions`) and Trust Card prices (`tc-order.js` calls `get_trust_card_prices`).
  `branches.maps_url` already exists (16 of 19 rows empty). The live `about_content` row says
  24 branches / +800K cases while the site says 19 / 500K — Mohamed must correct the
  dashboard values before the about piece goes live. For packages: `website-live/live-packages.js` fetches
  `packages_local` with the public anon key, swaps it into `TL_DATA.packages`, fires a
  `tl-packages` event, and keeps `data.js` as the fallback if the request fails. This is the
  pattern to copy.

## Goals

1. Everything the website shows that the admin already manages is read live from the same
   tables: tests and prices (`tests_local`, popular flag), prep instructions, branches,
   about content (founded year, branches count, cases count, story, pillars, team,
   accreditations), Trust Card prices, and — where the site has a matching spot — featured
   tests, news and partners.
2. Three things the admin does **not** manage yet get added to the same dashboard
   (Mohamed asked for these explicitly):
   - **Homepage banner / hero**: headline, sub-text, button text, image.
   - **Offers**: a list of offers (title, short text, image, optional price / old price,
     start and end date, on/off, order) whose discount is applied in the booking (see
     "Offers apply the discount at booking"). Ended or switched-off offers disappear by
     themselves.
   - **Phone numbers**: the hotline (16183), WhatsApp and the general contact numbers live
     in one settings place; each branch's phone keeps being edited in the branches tab.
3. An edit in the dashboard shows on the website on the next page load, with no deploy.

## Non-goals

- No new, separate website dashboard.
- No visual page builder or free-form HTML editing; only defined fields.
- No change to how bookings, complaints, ratings or ERP forwarding work.
- Foreign/international pricing pages are untouched in this round.

## Anti-goals (would count as failure even if it "works")

- The website showing blank sections or zero prices when Supabase is slow or down. The
  bundled fallback data must always render first.
- A dashboard edit that the website silently ignores (field exists in the admin, the site
  never reads it).
- Anyone without admin login being able to write content.

## Decisions (mine — flag if wrong)

- **Same pattern as packages**: the site keeps its static fallback data and, on load, fetches
  the live rows with the anon key and replaces them. One small loader script per data kind
  (or one shared loader), each firing an event the page re-renders on.
- **New tables**: `site_settings` (single row, id = 1: hero fields, hero image URL, hotline,
  WhatsApp, contact phones, email) and `offers` (rows). Public read, write only for
  authenticated admin roles — the same policies the other content tables use, including the
  branch-role restrictions in `branch_role_migration.sql`.
- **Branches** gets a `maps_url` column (the site links each branch to Google Maps; the table
  has no such field today).
- **Images** go to the existing `trust-labs-images` storage bucket, same as featured tests.
- **Admin UI**: one new tab "محتوى الموقع" (hero + phones) and one "العروض" tab, built like the
  existing tabs. Branch maps link added to the branches tab.
- **App side**: the app already reads these tables, so shared items show there automatically.
  The new hotline/WhatsApp setting replaces any hard-coded number in the app; offers show in
  the app only if a natural place exists (otherwise website only for now).
- The fallback files (`data.js`, `tests-data.js`) are refreshed from the database by a small
  script, run before each website deploy, so the fallback never drifts far.

## Offers apply the discount at booking (Mohamed's decision)

Offers are not display-only: the discount is taken off the price in the booking, on both the
website booking page and the app's booking page.

Today there is no discount logic anywhere (the Trust Card 25% is only text). Both bookings
compute `subtotal` / `total` in the browser and send them (website: Formspree + ERP forward;
app: `bookings` table; Paymob online payment exists but is off by default). Customer service
confirms every booking by phone.

My calls for how an offer works (each one is a field on the offer, so Mohamed picks per offer):
- **Discount type**: percent off, or fixed amount off.
- **Applies to**: the whole booking, or chosen packages, or chosen tests.
- **Code**: optional. Empty = applied automatically to everyone during the offer dates. Filled
  (e.g. `TRUST27`) = applied only when the customer types the code in the booking.
- **Dates and on/off**: outside the dates or switched off = no discount, not shown.
- Optional **limit** (max uses), counted the same safe way as the launch offer
  (`launch_offer_migration.sql`, security-definer function with a lock).
- Only one offer per booking (the best one for the customer); no stacking with each other.
  Trust Card discount stays as it is today (handled by staff), not combined automatically.

The booking shows the old total, the discount and the new total, and the booking record
(and the ERP forward and staff email) carries the offer name, code and discount amount, so
staff and ERP see exactly what the customer was promised. Because the browser sends the
price, the discount is re-checked in the database when the booking is saved (and before any
online payment), so a tampered price or an expired code is not honoured.

This is the biggest piece and goes last in the rollout, after the content pieces are live.

## Rollout

Ship one kind at a time, each verified live on the website before the next, Mohamed approving
each live step: branches + phones → tests and prices → prep → about → Trust Card prices →
hero → offers. Database migrations are applied to the live Supabase only with his OK.

## Left to the builder

Exact loader structure, field names inside `site_settings`, admin form layout, how each page
re-renders on the update event, and the fallback-refresh script.
