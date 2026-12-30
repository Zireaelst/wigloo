-- Supabase panelinde: SQL Editor > New query > yapıştır > Run
create table if not exists public.wigloo_kv (
  room       text        not null,
  key        text        not null,
  value      jsonb       not null,
  updated_at timestamptz not null default now(),
  primary key (room, key)
);

-- Politika eklemiyoruz: tabloya yalnızca sunucudaki gizli anahtar erişebilir,
-- böylece kimse tarayıcıdan oylara bakamaz.
alter table public.wigloo_kv enable row level security;
revoke all on public.wigloo_kv from anon, authenticated;
grant select, insert, update, delete on public.wigloo_kv to service_role;

-- Deneme sınırları: şifre, kod ve yayın kurma sayaçları. Tek sorguda artar, yarışta sayı kaçmaz.
create table if not exists public.wigloo_hits (
  key  text        primary key,
  n    int         not null,
  ends timestamptz not null
);
alter table public.wigloo_hits enable row level security;
revoke all on public.wigloo_hits from anon, authenticated;
grant select, insert, update, delete on public.wigloo_hits to service_role;

create or replace function public.wigloo_hit(p_key text, p_seconds int) returns int
language sql set search_path = '' as $$
  insert into public.wigloo_hits as s (key, n, ends) values (p_key, 1, now() + make_interval(secs => p_seconds))
  on conflict (key) do update set
    n    = case when s.ends < now() then 1 else s.n + 1 end,
    ends = case when s.ends < now() then excluded.ends else s.ends end
  returning n;
$$;
revoke all on function public.wigloo_hit(text, int) from public, anon, authenticated;
grant execute on function public.wigloo_hit(text, int) to service_role;

-- Belirtilen gündür hiç kullanılmayan yayınlar. Her gün /api/temizlik bunları dosyalarıyla siler.
create or replace function public.wigloo_eski(p_days int) returns setof text
language sql stable set search_path = '' as $$
  select room from public.wigloo_kv where room ~ '^[A-Z]{6}$'
  group by room having max(updated_at) < now() - make_interval(days => p_days)
  order by max(updated_at) limit 40;
$$;
revoke all on function public.wigloo_eski(int) from public, anon, authenticated;
grant execute on function public.wigloo_eski(int) to service_role;

-- Kaç yayın kuruldu, kaç kişi oynadı? (yalnızca aylık sayılar tutulur)
-- select split_part(key, ':', 3) as ay, split_part(key, ':', 2) as ne, n from public.wigloo_hits where key like 'say:%' order by 1 desc, 2;
