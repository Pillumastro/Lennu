-- Saves how much each player's ELO moved in their latest rated game
alter table public.profiles add column if not exists last_elo_change int;

create or replace function public.apply_game_result()
returns trigger language plpgsql security definer set search_path to '' as $function$
declare
  w public.profiles;
  b public.profiles;
  score numeric;
  counts boolean := coalesce(new.rated, true);
  w_new int;
  b_new int;
begin
  if new.black is null or new.black = new.white then return new; end if;
  score := case
    when new.result like 'White wins%' then 1
    when new.result like 'Black wins%' then 0
    when new.result = 'Draw' then 0.5
  end;
  if score is null then return new; end if;

  perform 1 from public.profiles where id in (new.white, new.black) order by id for update;
  select * into w from public.profiles where id = new.white;
  select * into b from public.profiles where id = new.black;

  w_new := case when counts then greatest(100, w.elo + public.rating_change(w.elo, b.elo, score, w.rated_games)) else w.elo end;
  b_new := case when counts then greatest(100, b.elo + public.rating_change(b.elo, w.elo, 1 - score, b.rated_games)) else b.elo end;

  update public.profiles set
    elo = w_new,
    last_elo_change = case when counts then w_new - w.elo else last_elo_change end,
    rated_games = rated_games + counts::int,
    wins = wins + (score = 1)::int,
    losses = losses + (score = 0)::int,
    draws = draws + (score = 0.5)::int
  where id = new.white;

  update public.profiles set
    elo = b_new,
    last_elo_change = case when counts then b_new - b.elo else last_elo_change end,
    rated_games = rated_games + counts::int,
    wins = wins + (score = 0)::int,
    losses = losses + (score = 1)::int,
    draws = draws + (score = 0.5)::int
  where id = new.black;

  return new;
end $function$;
