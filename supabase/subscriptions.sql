-- Plans: a row exists only for players who have paid. Only the server can write it.
create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan text not null check (plan in ('plus', 'premium')),
  status text not null check (status in ('active', 'trialing', 'past_due', 'canceled', 'incomplete')),
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  provider text,
  provider_customer_id text,
  provider_subscription_id text unique,
  updated_at timestamptz not null default now()
);
alter table public.subscriptions enable row level security;
revoke all on public.subscriptions from anon, authenticated;
grant select on public.subscriptions to authenticated;
drop policy if exists "Players can see their own plan" on public.subscriptions;
create policy "Players can see their own plan" on public.subscriptions
  for select to authenticated using ((select auth.uid()) = user_id);

-- The plan in force right now. An ended subscription counts as free (3 days' grace for late renewals).
create or replace function public.my_plan()
returns text language sql stable security definer set search_path = '' as $$
  select coalesce((
    select plan from public.subscriptions
    where user_id = auth.uid() and status in ('active', 'trialing', 'past_due')
      and (current_period_end is null or current_period_end > now() - interval '3 days')
  ), 'free')
$$;
revoke execute on function public.my_plan() from public, anon;
grant execute on function public.my_plan() to authenticated;

-- Free accounts: 3 reviewed games per day (days change at midnight UTC)
create table if not exists public.review_uses (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  game text not null,
  primary key (user_id, day, game)
);
-- No policies: the browser cannot read or delete these rows, only call the function below
alter table public.review_uses enable row level security;
revoke all on public.review_uses from anon, authenticated;

create or replace function public.use_review(game_moves text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  today date := (now() at time zone 'utc')::date;
  key text := md5(game_moves);
  used int;
begin
  if me is null then raise exception 'Not logged in'; end if;
  if public.my_plan() <> 'free' then
    return jsonb_build_object('allowed', true, 'left', null);
  end if;
  -- Two tabs at once must not get a fourth review
  perform pg_advisory_xact_lock(hashtext(me::text));
  select count(*) into used from public.review_uses where user_id = me and day = today;
  -- Opening a game you already reviewed today is free
  if exists (select 1 from public.review_uses where user_id = me and day = today and game = key) then
    return jsonb_build_object('allowed', true, 'left', greatest(3 - used, 0));
  end if;
  if used >= 3 then
    return jsonb_build_object('allowed', false, 'left', 0);
  end if;
  insert into public.review_uses (user_id, day, game) values (me, today, key);
  return jsonb_build_object('allowed', true, 'left', 2 - used);
end $$;
revoke execute on function public.use_review(text) from public, anon;
grant execute on function public.use_review(text) to authenticated;
