import { createClient } from 'npm:@supabase/supabase-js@2';
import { Chess } from 'npm:chess.js@1';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify({ ...(body as object), now: Date.now() }), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

// Time left for the player whose turn it is, or null if the game has no clock
const remaining = (game: any, turn: string) =>
  game.base_seconds && game.turn_started_at
    ? (turn === 'w' ? game.white_ms : game.black_ms) - (Date.now() - Date.parse(game.turn_started_at))
    : null;

async function timeOut(game: any, chess: Chess) {
  const winner = chess.turn() === 'w' ? 'b' : 'w';
  // A lone king cannot win on time
  const bare = chess.board().flat().filter((p) => p?.color === winner).length === 1;
  const result = bare ? 'Draw' : `${winner === 'w' ? 'White' : 'Black'} wins on time`;
  const clock = chess.turn() === 'w' ? { white_ms: 0 } : { black_ms: 0 };
  const { data, error } = await db.from('games').update({ status: 'finished', result, ...clock })
    .eq('id', game.id).eq('pgn', game.pgn).eq('status', 'active').select().maybeSingle();
  if (error) throw error;
  return data ? reply({ game: data }) : reply({ error: 'Board changed, try again' }, 409);
}

// Draw offers. Every write checks that nothing changed since the game was read.
async function draw(game: any, uid: string, action: string) {
  if (game.status !== 'active') return reply({ error: 'Game is not active' }, 409);
  const chess = new Chess();
  if (game.pgn) chess.loadPgn(game.pgn);
  const left = remaining(game, chess.turn());
  if (left !== null && left <= 0) return await timeOut(game, chess);

  const color = game.white === uid ? 'w' : 'b';
  const other = game.white === uid ? game.black : game.white;
  const offered = game.draw_offer === other; // the opponent is offering
  const update = (values: Record<string, unknown>) =>
    db.from('games').update(values).eq('id', game.id).eq('pgn', game.pgn).eq('status', 'active');
  let query;

  if (action === 'declineDraw') {
    if (!offered) return reply({ game });
    query = update({ draw_offer: null }).eq('draw_offer', other);
  } else if (offered) {
    // Accepting, or both players offering
    query = update({ status: 'finished', result: 'Draw', draw_offer: null }).eq('draw_offer', other);
  } else {
    if (action === 'acceptDraw') return reply({ error: 'That draw offer is gone' }, 409);
    if (game.draw_offer === uid) return reply({ game });
    const column = color === 'w' ? 'white_draw_ply' : 'black_draw_ply';
    const history = chess.history({ verbose: true });
    if (game[column] != null && !history.slice(game[column]).some((m) => m.color === color)) {
      return reply({ error: 'Make a move before offering again' }, 409);
    }
    query = update({ draw_offer: uid, [column]: history.length }).is('draw_offer', null);
  }
  const { data, error } = await query.select().maybeSingle();
  if (error) throw error;
  return data ? reply({ game: data }) : reply({ error: 'Board changed, try again' }, 409);
}

// A rematch offer lasts one minute, so nobody gets pulled into a game long after leaving
const REMATCH_MS = 60000;

async function rematch(game: any, uid: string, action: string) {
  if (game.status !== 'finished' || !game.white || !game.black) return reply({ error: 'This game is not finished' }, 409);
  if (game.rematch_id) return reply({ game });
  const other = game.white === uid ? game.black : game.white;
  const update = (values: Record<string, unknown>) =>
    db.from('games').update(values).eq('id', game.id).is('rematch_id', null);
  const fresh = async () => (await db.from('games').select('*').eq('id', game.id).single()).data;

  if (action === 'clearRematch') {
    await update({ rematch_offer: null, rematch_offer_at: null });
    return reply({ game: await fresh() });
  }

  const live = !!game.rematch_offer && Date.now() - Date.parse(game.rematch_offer_at) < REMATCH_MS;
  if (!live || game.rematch_offer !== other) {
    if (action === 'acceptRematch') return reply({ error: 'That rematch offer has ended' }, 409);
    let query = update({ rematch_offer: uid, rematch_offer_at: new Date().toISOString() });
    // Do not overwrite an offer the opponent made a moment ago
    query = game.rematch_offer ? query.eq('rematch_offer', game.rematch_offer) : query.is('rematch_offer', null);
    const { data, error } = await query.select().maybeSingle();
    if (error) throw error;
    return data ? reply({ game: data }) : reply({ error: 'Please press Rematch again' }, 409);
  }

  // Both agreed: same settings, colours swapped
  const row: Record<string, unknown> = {
    white: game.black, black: game.white, rated: game.rated,
    status: 'active', turn_started_at: new Date().toISOString(),
  };
  if (game.base_seconds) {
    Object.assign(row, { base_seconds: game.base_seconds, increment_seconds: game.increment_seconds, days: game.days, white_ms: game.base_seconds * 1000, black_ms: game.base_seconds * 1000 });
  }
  const { data: next, error } = await db.from('games').insert(row).select().single();
  if (error) throw error;
  const { data: linked } = await update({ rematch_id: String(next.id), rematch_offer: null })
    .eq('rematch_offer', other).select().maybeSingle();
  if (linked) return reply({ game: linked });
  // The offer was withdrawn, or another request got there first
  await db.from('games').delete().eq('id', next.id);
  return reply({ game: await fresh() });
}

// Joins someone else's open search. Colours are picked at random.
async function claim(other: any, uid: string) {
  const [white, black] = Math.random() < 0.5 ? [uid, other.white] : [other.white, uid];
  const { data } = await db.from('games')
    .update({ white, black, status: 'active', turn_started_at: new Date().toISOString() })
    .eq('id', other.id).eq('white', other.white).is('black', null).select().maybeSingle();
  return data;
}

// Open searches with the same settings whose player was seen in the last 15 seconds
const searches = (game: any, uid: string) =>
  db.from('games').select('*').eq('matchmaking', true).eq('status', 'waiting').is('black', null).neq('white', uid)
    .eq('rated', game.rated).eq('base_seconds', game.base_seconds).eq('increment_seconds', game.increment_seconds)
    .gt('seen_at', new Date(Date.now() - 15000).toISOString()).order('id').limit(1);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    // Auth is checked here, so verify_jwt is off
    const token = (req.headers.get('Authorization') ?? '').replace('Bearer ', '');
    const { data: auth } = await db.auth.getUser(token);
    const uid = auth.user?.id;
    if (!uid) return reply({ error: 'Log in first' }, 401);

    const { action, gameId, from, to, base, inc, days, rated, random, promotion } = await req.json();

    if (action === 'create') {
      const row: Record<string, unknown> = { white: uid, rated: rated !== false };
      if (base !== undefined) {
        const whole = (n: unknown, min: number, max: number) => Number.isInteger(n) && (n as number) >= min && (n as number) <= max;
        const daily = days != null;
        if (daily ? !whole(days, 1, 14) : !whole(base, 20, 3600) || !whole(inc, 0, 60)) {
          return reply({ error: 'Invalid time control' }, 400);
        }
        const seconds = daily ? days * 86400 : base;
        Object.assign(row, { base_seconds: seconds, increment_seconds: daily ? 0 : inc, days: daily ? days : null, white_ms: seconds * 1000, black_ms: seconds * 1000 });
      }
      if (random) {
        if (!row.base_seconds) return reply({ error: 'Choose a time control' }, 400);
        // One search per player
        await db.from('games').delete().eq('white', uid).eq('status', 'waiting').eq('matchmaking', true);
        const { data: found } = await searches(row, uid);
        const joined = found?.[0] && await claim(found[0], uid);
        if (joined) return reply({ game: joined });
        Object.assign(row, { matchmaking: true, seen_at: new Date().toISOString() });
      }
      const { data, error } = await db.from('games').insert(row).select().single();
      if (error) throw error;
      return reply({ game: data });
    }

    const { data: game } = await db.from('games').select('*').eq('id', gameId).maybeSingle();
    if (!game) return reply({ error: 'Game not found' }, 404);

    if (action === 'join') {
      if (game.white === uid || game.black === uid) return reply({ game });
      const { data } = await db.from('games').update({ black: uid, status: 'active', turn_started_at: new Date().toISOString() })
        .eq('id', gameId).is('black', null).select().maybeSingle();
      return data ? reply({ game: data }) : reply({ error: 'Game is full' }, 409);
    }

    // Keeps a search alive, and pairs two players who started searching at the same moment
    if (action === 'ping') {
      if (game.white !== uid || game.status !== 'waiting' || !game.matchmaking) return reply({ game });
      await db.from('games').update({ seen_at: new Date().toISOString() }).eq('id', gameId).eq('status', 'waiting');
      const { data: found } = await searches(game, uid).lt('id', game.id);
      if (!found?.[0]) return reply({ game });
      const { data: mine } = await db.from('games').delete().eq('id', gameId).eq('status', 'waiting').select().maybeSingle();
      if (!mine) {
        const { data } = await db.from('games').select('*').eq('id', gameId).single();
        return reply({ game: data });
      }
      const joined = await claim(found[0], uid);
      if (joined) return reply({ game: joined });
      await db.from('games').insert(mine);
      return reply({ game: mine });
    }

    if (['offerDraw', 'acceptDraw', 'declineDraw', 'rematch', 'acceptRematch', 'clearRematch'].includes(action)) {
      if (game.white !== uid && game.black !== uid) return reply({ error: 'Not your game' }, 403);
      return action.endsWith('Draw') ? await draw(game, uid, action) : await rematch(game, uid, action);
    }

    if (action === 'resign') {
      if (game.white !== uid && game.black !== uid) return reply({ error: 'Not your game' }, 403);
      if (game.status !== 'active') return reply({ error: 'Game is not active' }, 409);
      const result = game.white === uid ? 'Black wins by resignation' : 'White wins by resignation';
      const { data, error } = await db.from('games').update({ status: 'finished', result })
        .eq('id', gameId).eq('status', 'active').select().maybeSingle();
      if (error) throw error;
      return data ? reply({ game: data }) : reply({ error: 'Game is not active' }, 409);
    }

    // Only the creator can cancel, and only before anyone has joined
    if (action === 'cancel') {
      const { data, error } = await db.from('games').delete()
        .eq('id', gameId).eq('white', uid).eq('status', 'waiting').select().maybeSingle();
      if (error) throw error;
      return data ? reply({ game: data }) : reply({ error: 'This game cannot be cancelled' }, 409);
    }

    if (action === 'move' || action === 'flag') {
      if (game.status !== 'active') return reply({ error: 'Game is not active' }, 409);
      if (game.white !== uid && game.black !== uid) return reply({ error: 'Not your game' }, 403);
      const chess = new Chess();
      if (game.pgn) chess.loadPgn(game.pgn);
      const left = remaining(game, chess.turn());
      if (left !== null && left <= 0) return await timeOut(game, chess);
      if (action === 'flag') return reply({ error: 'Time has not run out' }, 409);

      const mover = chess.turn();
      if ((mover === 'w' ? game.white : game.black) !== uid) return reply({ error: 'Not your turn' }, 403);
      try {
        chess.move({ from, to, promotion: ['q', 'r', 'b', 'n'].includes(promotion) ? promotion : 'q' });
      } catch {
        return reply({ error: 'Illegal move' }, 400);
      }
      const result = chess.isCheckmate()
        ? (chess.turn() === 'w' ? 'Black wins by checkmate' : 'White wins by checkmate')
        : chess.isDraw() ? 'Draw' : null;
      const clock: Record<string, unknown> = {};
      if (left !== null) {
        clock[mover === 'w' ? 'white_ms' : 'black_ms'] = game.days ? game.days * 86400000 : Math.round(left) + game.increment_seconds * 1000;
        clock.turn_started_at = new Date().toISOString();
      }
      // Moving turns down the opponent's draw offer
      if (game.draw_offer && game.draw_offer !== uid) clock.draw_offer = null;
      // The status check stops a late move from reopening a resigned game
      const { data, error } = await db.from('games')
        .update({ pgn: chess.pgn(), fen: chess.fen(), status: result ? 'finished' : 'active', result, ...clock })
        .eq('id', gameId).eq('pgn', game.pgn).eq('status', 'active').select().maybeSingle();
      if (error) throw error;
      return data ? reply({ game: data }) : reply({ error: 'Board changed, try again' }, 409);
    }

    return reply({ error: 'Unknown action' }, 400);
  } catch (e) {
    console.error(e);
    return reply({ error: 'Server error' }, 500);
  }
});
