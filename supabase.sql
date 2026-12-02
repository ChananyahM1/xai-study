-- Run this once in your Supabase project: SQL Editor → New query → paste → Run.
create table public.trials (
  id bigint generated always as identity primary key,
  received_at timestamptz default now(),
  study_code text,
  version text,
  run_id text,
  test_run numeric,
  prolific_pid text,
  study_id text,
  session_id text,
  latin_group numeric,
  group_source text,
  started_at text,
  finished_at text,
  trial_index numeric,
  block text,
  photo_id text,
  wnid text,
  class_name text,
  category text,
  condition text,
  image_file text,
  response text,
  response_label text,
  correct numeric,
  rt_ms numeric,
  visible_at_response numeric,
  display_ms numeric,
  input text,
  too_fast numeric,
  attention_score numeric,
  fast_share numeric,
  max_same_streak numeric,
  excluded numeric,
  exclusion_reason text,
  difficulty numeric,
  two_sec_enough text,
  age_range text,
  vision text,
  comment text,
  hidden_tab_events numeric,
  display_px numeric,
  window_w numeric,
  window_h numeric,
  screen_w numeric,
  screen_h numeric,
  dpr numeric,
  user_agent text
);

-- Participants may only add rows. Nobody can read them with the publishable key; you read them in the Supabase dashboard.
alter table public.trials enable row level security;
create policy "participants can insert" on public.trials for insert to anon with check (true);

-- Balanced group assignment: each new participant gets the next number (the page uses it mod 5).
create sequence if not exists public.group_counter;
create or replace function public.next_group() returns bigint
  language sql security definer set search_path = public
  as $$ select nextval('public.group_counter') $$;
revoke all on function public.next_group() from public;
grant execute on function public.next_group() to anon;
