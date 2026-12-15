-- PITBULL PRIME: migration already applied to the connected Supabase project.
-- Creates public news and platform view analytics while preserving existing records.
create table if not exists public.site_news (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 140),
  summary text not null default '' check (char_length(summary) <= 500),
  body text not null check (char_length(body) between 1 and 10000),
  cover_url text,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists site_news_published_idx on public.site_news(is_published,published_at desc);
create table if not exists public.platform_views (
  id uuid primary key default gen_random_uuid(),
  platform_id uuid not null references public.platforms(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  viewed_at timestamptz not null default now()
);
create index if not exists platform_views_platform_date_idx on public.platform_views(platform_id,viewed_at desc);
create index if not exists platform_views_user_date_idx on public.platform_views(user_id,viewed_at desc);
alter table public.site_news enable row level security;
alter table public.platform_views enable row level security;
revoke all on public.site_news, public.platform_views from anon, authenticated;
grant all on public.site_news, public.platform_views to service_role;
