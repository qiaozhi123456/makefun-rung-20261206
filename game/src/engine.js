import { swapLetters } from './puzzles.js';

export function createGame(puzzle) {
  return {
    puzzle,
    current: puzzle.start,
    route: [puzzle.start],
    used: 0,
    swapsLeft: puzzle.budget,
    viaSeen: false,
    status: 'playing',
    feedback: { kind: 'info', text: 'Click two tiles to swap. Reach the waypoint, then the goal.' },
  };
}

export function resetGame(game) {
  return createGame(game.puzzle);
}

export function attemptSwap(game, i, j) {
  if (game.status === 'won') return { ok: false, reason: 'won' };
  if (i === j) return reject(game, 'Pick two different tiles.');
  if (game.current[i] === game.current[j]) return reject(game, 'Those letters are already the same.');
  if (game.swapsLeft <= 0) {
    game.status = 'stuck';
    game.feedback = { kind: 'bad', text: 'No swaps left. Undo or retry the route.' };
    return { ok: false, reason: 'empty' };
  }

  const next = swapLetters(game.current, i, j);
  if (!game.puzzle.bank.includes(next)) {
    return reject(game, 'Not in today\'s word bank. Try a different pair.', i, j);
  }
  if (game.route.includes(next)) {
    return reject(game, 'That rung is already in your route.');
  }

  game.used += 1;
  game.swapsLeft -= 1;
  game.route.push(next);
  game.current = next;
  if (next === game.puzzle.via) game.viaSeen = true;

  if (next === game.puzzle.goal) {
    if (!game.viaSeen) {
      game.feedback = { kind: 'bad', text: 'That is the goal, but the waypoint comes first.' };
      return { ok: true, goal: true, via: false };
    }
    game.status = 'won';
    game.feedback = { kind: 'good', text: 'Goal reached. Route rebuilt.' };
    return { ok: true, won: true, via: true };
  }

  if (game.viaSeen && next !== game.puzzle.via) {
    game.feedback = { kind: 'good', text: `${next.toUpperCase()} — now finish on the goal.` };
  } else if (game.viaSeen) {
    game.feedback = { kind: 'via', text: 'Waypoint reached. Head for the goal.' };
  } else {
    game.feedback = { kind: 'good', text: `${next.toUpperCase()} — a real rung.` };
  }

  if (game.swapsLeft <= 0) {
    game.status = 'stuck';
    game.feedback = { kind: 'bad', text: 'No swaps left. Undo or retry the route.' };
  }
  return { ok: true, won: false, via: game.viaSeen };
}

function reject(game, text, i, j) {
  game.feedback = { kind: 'bad', text };
  return { ok: false, reason: 'invalid', i, j };
}

export function undoSwap(game) {
  if (game.route.length <= 1) {
    game.feedback = { kind: 'info', text: 'Nothing to undo yet.' };
    return false;
  }
  game.route.pop();
  game.current = game.route[game.route.length - 1];
  game.used = Math.max(0, game.used - 1);
  game.swapsLeft = game.puzzle.budget - game.used;
  game.viaSeen = game.route.includes(game.puzzle.via);
  game.status = 'playing';
  game.feedback = { kind: 'info', text: 'Undid the last swap. One swap refunded.' };
  return true;
}
