-- Lets the results page load answers by itself. Run in Supabase: SQL Editor → New query → paste → Run.
-- The answers stay private: they are returned only to someone who has the secret link this prints at the end.
-- Running it again makes a new link and switches the old one off.

create schema if not exists private;
create table if not exists private.results_key (id int primary key check (id = 1), key_hash text not null);
create table if not exists private.model_verdicts (photo_id text, condition text, judges_correct int, judges int, primary key (photo_id, condition));
alter table private.results_key enable row level security;
alter table private.model_verdicts enable row level security;

create or replace function public.study_results(access_key text) returns json
  language sql stable security definer set search_path = ''
  as $$
    select case when exists (
      select 1 from private.results_key where key_hash = encode(sha256(convert_to(access_key, 'UTF8')), 'hex')
    ) then json_build_object(
      'trials', (select coalesce(json_agg(t order by t.id), '[]'::json) from public.trials t),
      'model', (select coalesce(json_agg(json_build_object('photo_id', photo_id, 'condition', condition,
        'model_correct', case when judges_correct * 2 > judges then 1 else 0 end,
        'model_confidence', judges_correct::numeric / judges)), '[]'::json) from private.model_verdicts)
    ) end
  $$;
revoke all on function public.study_results(text) from public;
grant execute on function public.study_results(text) to anon;

-- Makes the secret link. Copy it from the result below.
with k as materialized (select replace(gen_random_uuid()::text, '-', '') as key),
saved as (
  insert into private.results_key (id, key_hash) select 1, encode(sha256(convert_to(key, 'UTF8')), 'hex') from k
  on conflict (id) do update set key_hash = excluded.key_hash
)
select 'https://chananyahm1.github.io/xai-study/results.html#key=' || key as results_link from k;
