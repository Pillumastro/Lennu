-- Draw offers and rematches. Run once in the Supabase SQL editor. Safe to run twice.
alter table public.games
  add column if not exists draw_offer text,           -- who is offering a draw
  add column if not exists white_draw_ply int,        -- move count when White last offered
  add column if not exists black_draw_ply int,
  add column if not exists rematch_offer text,        -- who wants a rematch
  add column if not exists rematch_offer_at timestamptz,
  add column if not exists rematch_id text;           -- the new game, once both agree
