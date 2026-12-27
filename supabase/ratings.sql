-- A rating for each game mode, a history point after every rated game, and a global ranking.
-- Run once in the Supabase SQL editor. It does not change profiles.elo or the "chess" function.

create table if not exists public.ratings (
  user_id uuid not null references public.profiles (id) on delete cascade,
  mode text not null check (mode in ('bullet', 'blitz', 'rapid', 'classical')),
  rating int not null,
  games int not null default 0,
  primary key (user_id, mode)
);
create table if not exists public.rating_history (
  game_id text not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  mode text not null,
  before int not null,
  rating int not null,
  created_at timestamptz not null default now(),
  primary key (game_id, user_id)
);
create index if not exists rating_history_player on public.rating_history (user_id, mode, created_at);
create index if not exists ratings_rank on public.ratings (mode, rating desc);

-- Signed-in players can read. Only the trigger below can write.
alter table public.ratings enable row level security;
alter table public.rating_history enable row level security;
revoke all on public.ratings, public.rating_history from anon, authenticated;
grant select on public.ratings, public.rating_history to authenticated;
drop policy if exists "read ratings" on public.ratings;
create policy "read ratings" on public.ratings for select to authenticated using (true);
drop policy if exists "read rating history" on public.rating_history;
create policy "read rating history" on public.rating_history for select to authenticated using (true);

create or replace function public.rate_game()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  g jsonb := to_jsonb(new);
  secs int;
  m text;
  score numeric;  -- White's score
  w int; b int; change_w int; change_b int;
begin
  if coalesce(g->>'rated', 'true') <> 'true' or g->>'days' is not null
     or new.white is null or new.black is null or new.white = new.black
     or new.base_seconds is null then
    return new;
  end if;
  score := case
    when new.result like 'White%' or new.result = '1-0' then 1
    when new.result like 'Black%' or new.result = '0-1' then 0
    when new.result like 'Draw%' or new.result = '1/2-1/2' then 0.5
  end;
  if score is null then return new; end if;

  -- Same boundaries as the time picker
  secs := new.base_seconds + 40 * coalesce(new.increment_seconds, 0);
  m := case when secs < 180 then 'bullet' when secs < 600 then 'blitz'
            when secs < 1500 then 'rapid' else 'classical' end;

  -- A player's first game in a mode starts from their current overall ELO
  insert into public.ratings (user_id, mode, rating)
    select p.id, m, coalesce(p.elo, 1200) from public.profiles p
    where p.id in (new.white, new.black)
    on conflict do nothing;
  perform 1 from public.ratings where mode = m and user_id in (new.white, new.black)
    order by user_id for update;
  if exists (select 1 from public.rating_history where game_id = new.id::text) then return new; end if;

  select rating into w from public.ratings where user_id = new.white and mode = m;
  select rating into b from public.ratings where user_id = new.black and mode = m;
  change_w := round(32 * (score - 1 / (1 + power(10::numeric, (b - w) / 400.0))));
  change_b := -change_w;

  update public.ratings set rating = greatest(100, w + change_w), games = games + 1
    where user_id = new.white and mode = m;
  update public.ratings set rating = greatest(100, b + change_b), games = games + 1
    where user_id = new.black and mode = m;
  insert into public.rating_history (game_id, user_id, mode, before, rating) values
    (new.id::text, new.white, m, w, greatest(100, w + change_w)),
    (new.id::text, new.black, m, b, greatest(100, b + change_b));
  return new;
exception when others then
  -- A rating problem must never stop a game from finishing
  raise warning 'rate_game failed for game %: %', new.id, sqlerrm;
  return new;
end $$;

drop trigger if exists rate_finished_game on public.games;
create trigger rate_finished_game after update of status on public.games
  for each row when (new.status = 'finished' and old.status is distinct from 'finished')
  execute function public.rate_game();

-- Top 50 in a mode, plus your own place if you are further down
create or replace function public.leaderboard(p_mode text)
returns table (place bigint, user_id uuid, username text, rating int)
language sql stable security definer set search_path = '' as $$
  select * from (
    select rank() over (order by r.rating desc) as place, r.user_id, p.username::text, r.rating
    from public.ratings r join public.profiles p on p.id = r.user_id
    where r.mode = p_mode and r.games > 0
  ) t
  where t.place <= 50 or t.user_id = auth.uid()
  order by t.place, t.username
$$;
revoke execute on function public.leaderboard(text) from public, anon;
grant execute on function public.leaderboard(text) to authenticated;
