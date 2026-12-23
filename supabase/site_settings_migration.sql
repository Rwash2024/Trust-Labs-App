-- Trust Labs — "محتوى الموقع": homepage banner + contact numbers, edited in the app's admin
-- dashboard and read by both the website (website-live/live-data.js) and the app
-- (src/lib/siteSettings.js). Single row (id = 1), same pattern as about_content.
-- Apply with the SQL editor or `psql -f supabase/site_settings_migration.sql` (never inline).

create table if not exists site_settings (
  id integer primary key default 1,
  hero_title text,
  hero_subtitle text,
  hero_button text,
  hero_image_url text,
  hotline text,
  whatsapp text,          -- international digits, e.g. 201277610492
  contact_phones jsonb not null default '[]'::jsonb,
  email text,
  updated_at timestamptz default now(),
  constraint site_settings_singleton check (id = 1)
);

alter table site_settings enable row level security;

drop policy if exists "public read site_settings" on site_settings;
create policy "public read site_settings" on site_settings for select using (true);

drop policy if exists "admin write site_settings" on site_settings;
create policy "admin write site_settings" on site_settings
  for all using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- today's website values, so nothing changes on the site until someone edits them
insert into site_settings (id, hero_title, hero_subtitle, hero_button, hotline, whatsapp, contact_phones)
values (
  1,
  'معمل تثق به، ونتيجة تطمئن عليها',
  'خبرة أكثر من 30 عامًا في التحاليل الطبية. احجز تحصيل منزلي أو موعد في أقرب فرع، وتابع نتيجتك أونلاين خطوة بخطوة.',
  'احجز تحليل الآن',
  '16183',
  '201277610492',
  '["01277610492"]'::jsonb
)
on conflict (id) do nothing;
