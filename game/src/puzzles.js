export const WORD_BANK = [
  'trace', 'crate', 'carte', 'caret', 'cater',
  'least', 'steal', 'stale', 'slate', 'tales',
  'teals', 'stela', 'taels', 'leats', 'setal',
  'carets', 'caters', 'cartes', 'crates', 'caster', 'traces',
  'danger', 'gander', 'garden', 'ranged',
];

export const ROUTES = [
  { family: 'acert', start: 'crate', via: 'caret', goal: 'cater' },
  { family: 'acert', start: 'trace', via: 'carte', goal: 'caret' },
  { family: 'acert', start: 'trace', via: 'caret', goal: 'cater' },
  { family: 'acert', start: 'caret', via: 'carte', goal: 'trace' },
  { family: 'acert', start: 'cater', via: 'crate', goal: 'trace' },
  { family: 'acert', start: 'crate', via: 'carte', goal: 'cater' },
  { family: 'acert', start: 'caret', via: 'crate', goal: 'trace' },
  { family: 'acerst', start: 'carets', via: 'cartes', goal: 'traces' },
  { family: 'acerst', start: 'caster', via: 'carets', goal: 'caters' },
  { family: 'acerst', start: 'crates', via: 'carets', goal: 'caters' },
  { family: 'acerst', start: 'traces', via: 'cartes', goal: 'carets' },
  { family: 'acerst', start: 'caters', via: 'carets', goal: 'caster' },
  { family: 'adegnr', start: 'garden', via: 'danger', goal: 'ranged' },
  { family: 'adegnr', start: 'garden', via: 'gander', goal: 'ranged' },
  { family: 'adegnr', start: 'ranged', via: 'danger', goal: 'garden' },
  { family: 'adegnr', start: 'ranged', via: 'gander', goal: 'garden' },
  { family: 'aelst', start: 'least', via: 'teals', goal: 'tales' },
  { family: 'aelst', start: 'steal', via: 'stale', goal: 'slate' },
  { family: 'aelst', start: 'tales', via: 'teals', goal: 'least' },
  { family: 'aelst', start: 'slate', via: 'stale', goal: 'steal' },
];

const EPOCH = Date.UTC(2026, 11, 6);
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function signature(word) {
  return [...word].sort().join('');
}

export function wordBankFor(word) {
  const key = signature(word);
  return WORD_BANK.filter((candidate) => signature(candidate) === key).sort();
}

export function swapLetters(word, i, j) {
  const letters = [...word];
  [letters[i], letters[j]] = [letters[j], letters[i]];
  return letters.join('');
}

export function areNeighbours(a, b) {
  if (a === b || a.length !== b.length) return false;
  const diff = [];
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) diff.push(i);
  return diff.length === 2 && a[diff[0]] === b[diff[1]] && a[diff[1]] === b[diff[0]];
}

export function shortestPath(bank, from, to) {
  if (from === to) return [from];
  const allowed = new Set(bank);
  const queue = [from];
  const previous = new Map([[from, null]]);
  for (let head = 0; head < queue.length; head += 1) {
    const word = queue[head];
    for (let i = 0; i < word.length; i += 1) {
      for (let j = i + 1; j < word.length; j += 1) {
        if (word[i] === word[j]) continue;
        const next = swapLetters(word, i, j);
        if (!allowed.has(next) || previous.has(next)) continue;
        previous.set(next, word);
        if (next === to) {
          const path = [to];
          let cursor = word;
          while (cursor !== null) {
            path.push(cursor);
            cursor = previous.get(cursor);
          }
          return path.reverse();
        }
        queue.push(next);
      }
    }
  }
  return null;
}

export function shortestRoute(bank, start, via, goal) {
  const words = [...bank];
  const at = new Map(words.map((word, index) => [word, index]));
  const startIndex = at.get(start);
  const viaIndex = at.get(via);
  const goalIndex = at.get(goal);
  if (startIndex === undefined || viaIndex === undefined || goalIndex === undefined) return null;
  const firstMask = 1 << startIndex;
  const queue = [{ word: startIndex, mask: firstMask, viaSeen: startIndex === viaIndex, path: [start] }];
  const seen = new Set([`${startIndex}|${firstMask}|${startIndex === viaIndex ? 1 : 0}`]);
  for (let head = 0; head < queue.length; head += 1) {
    const state = queue[head];
    for (let next = 0; next < words.length; next += 1) {
      if (state.mask & (1 << next)) continue;
      if (next === goalIndex && !state.viaSeen) continue;
      if (!areNeighbours(words[state.word], words[next])) continue;
      const viaSeen = state.viaSeen || next === viaIndex;
      if (next === goalIndex && viaSeen) return [...state.path, words[next]];
      const mask = state.mask | (1 << next);
      const key = `${next}|${mask}|${viaSeen ? 1 : 0}`;
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push({ word: next, mask, viaSeen, path: [...state.path, words[next]] });
    }
  }
  return null;
}

export function resetAtUTC(date) {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

export function dailyRouteIndex(date) {
  const days = Math.floor((resetAtUTC(date) - EPOCH) / 86400000);
  return ((days % ROUTES.length) + ROUTES.length) % ROUTES.length;
}

export function formatDateUTC(date) {
  return `${WEEKDAYS[date.getUTCDay()]} ${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
}

export function parseDateParam(value) {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return Number.isNaN(date.getTime()) ? null : date;
}

export function makePuzzle(routeIndex, date) {
  const index = ((routeIndex % ROUTES.length) + ROUTES.length) % ROUTES.length;
  const route = ROUTES[index];
  const bank = wordBankFor(route.start);
  if (![route.start, route.via, route.goal].every((word) => bank.includes(word))) {
    throw new Error(`route ${index} is missing a bank word`);
  }
  const path = shortestRoute(bank, route.start, route.via, route.goal);
  if (!path) throw new Error(`route ${index} is not connected`);
  const par = path.length - 1;
  return {
    index,
    number: String(index + 1).padStart(2, '0'),
    family: route.family,
    start: route.start,
    via: route.via,
    goal: route.goal,
    bank,
    par,
    budget: par + 1,
    date,
    dateLabel: formatDateUTC(date),
    shortest: path,
  };
}
