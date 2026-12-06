import { attemptSwap, createGame, resetGame, undoSwap } from './engine.js';

const $ = (id) => document.getElementById(id);
const ARROW = '\u2192';

let game;
let cursor = 0;
let selected = null;
let helpOpen = false;
let winOpen = false;
let soundOn = true;
let audio = null;

const el = {};

function grabElements() {
  for (const id of [
    'dateChip', 'routeNo', 'parNo', 'swapNo', 'startWord', 'viaWord', 'goalWord',
    'viaCard', 'tiles', 'feedback', 'pips', 'budgetNote', 'undoBtn', 'retryBtn',
    'soundBtn', 'helpBtn', 'routeList', 'routeCount', 'routeNote', 'bankList',
    'bankCount', 'helpOverlay', 'helpToday', 'startBtn', 'winOverlay', 'winBadge',
    'winTitle', 'winSub', 'winLadder', 'winSwaps', 'winPar', 'winBank', 'againBtn',
    'winHelpBtn',
  ]) el[id] = $(id);
}

export function initUI(puzzle) {
  grabElements();
  game = createGame(puzzle);
  el.dateChip.textContent = puzzle.dateLabel;
  el.routeNo.textContent = `#${puzzle.number}`;
  el.parNo.textContent = String(puzzle.par);
  el.startWord.textContent = puzzle.start.toUpperCase();
  el.viaWord.textContent = puzzle.via.toUpperCase();
  el.goalWord.textContent = puzzle.goal.toUpperCase();
  el.helpToday.textContent = `${puzzle.start.toUpperCase()} ${ARROW} ${puzzle.via.toUpperCase()} ${ARROW} ${puzzle.goal.toUpperCase()}`;
  bindEvents();
  renderAll();
  openHelp();
}

function bindEvents() {
  el.startBtn.addEventListener('click', () => {
    closeHelp();
    beep(540, 0.06);
    focusTile(0);
  });
  el.helpBtn.addEventListener('click', () => {
    openHelp();
  });
  el.undoBtn.addEventListener('click', undo);
  el.retryBtn.addEventListener('click', retry);
  el.soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    el.soundBtn.textContent = soundOn ? 'Sound on' : 'Sound off';
    el.soundBtn.setAttribute('aria-pressed', String(soundOn));
    if (soundOn) beep(620, 0.05);
  });
  el.tiles.addEventListener('click', (event) => {
    const tile = event.target.closest('.tile');
    if (!tile) return;
    selectTile(Number(tile.dataset.index));
  });
  el.againBtn.addEventListener('click', () => {
    hideWin();
    retry();
  });
  el.winHelpBtn.addEventListener('click', () => {
    hideWin();
    openHelp();
  });
  document.addEventListener('keydown', onKeyDown);
}

function onKeyDown(event) {
  const key = event.key;
  if (key === 'Escape') {
    if (helpOpen) closeHelp();
    else if (winOpen) hideWin();
    else if (selected !== null) { selected = null; renderTiles(); }
    event.preventDefault();
    return;
  }
  if (helpOpen) {
    if (key === 'h' || key === 'H') { closeHelp(); event.preventDefault(); }
    return;
  }
  if (winOpen) {
    if (key === 'h' || key === 'H') { openHelp(); event.preventDefault(); }
    return;
  }
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    const size = game.current.length;
    cursor = (cursor + (key === 'ArrowRight' ? 1 : size - 1)) % size;
    renderTiles();
    focusTile(cursor);
    event.preventDefault();
    return;
  }
  if (key === ' ' || key === 'Spacebar') {
    if (isButton(event.target)) return;
    event.preventDefault();
    selectTile(cursor);
    return;
  }
  if (key === 'Enter') {
    if (isButton(event.target)) return;
    event.preventDefault();
    selectTile(cursor);
    return;
  }
  if (key === 'u' || key === 'U') { event.preventDefault(); undo(); return; }
  if (key === 'r' || key === 'R') { event.preventDefault(); retry(); return; }
  if (key === 'h' || key === 'H') { event.preventDefault(); openHelp(); }
}

function isButton(node) {
  return node instanceof Element && Boolean(node.closest('button'));
}

function selectTile(index) {
  if (helpOpen || winOpen || game.status === 'won') return;
  cursor = index;
  if (selected === null) {
    selected = index;
    game.feedback = { kind: 'info', text: `Picked ${game.current[index].toUpperCase()}. Now choose the tile to trade with.` };
    renderAll();
    beep(420, 0.04);
    return;
  }
  if (selected === index) {
    selected = null;
    game.feedback = { kind: 'info', text: 'Selection cleared.' };
    renderAll();
    return;
  }
  const first = selected;
  selected = null;
  const result = attemptSwap(game, first, index);
  renderAll({ pop: result.ok, shake: !result.ok, changed: [first, index] });
  if (result.ok) {
    beep(result.won ? 880 : 560, result.won ? 0.16 : 0.05);
    el.feedback.textContent = game.feedback.text;
  } else {
    beep(170, 0.08, 'square');
  }
  if (result.won) window.setTimeout(showWin, 260);
}

function renderAll(options = {}) {
  el.parNo.textContent = String(game.puzzle.par);
  el.swapNo.textContent = String(game.swapsLeft);
  el.budgetNote.textContent = `Par ${game.puzzle.par} · ${game.puzzle.budget} swaps`;
  el.routeCount.textContent = `${game.route.length} rung${game.route.length === 1 ? '' : 's'}`;
  renderTargets();
  renderTiles(options);
  renderPips();
  renderRoute();
  renderBank();
  setFeedback(game.feedback.kind, game.feedback.text);
  el.undoBtn.disabled = game.route.length <= 1 || game.status === 'won';
  el.routeNote.textContent = game.status === 'won'
    ? 'Route complete. Every rung is an anagram.'
    : game.viaSeen
      ? 'Waypoint cleared. Finish on the goal.'
      : 'Visit the waypoint before the goal.';
}

function renderTargets() {
  el.viaCard.classList.toggle('done', game.viaSeen);
  const goalCard = document.querySelector('.target-goal');
  if (goalCard) goalCard.classList.toggle('done', game.status === 'won');
}

function renderTiles(options = {}) {
  const letters = [...game.current];
  el.tiles.replaceChildren();
  letters.forEach((letter, index) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'tile';
    tile.dataset.index = String(index);
    tile.tabIndex = -1;
    tile.textContent = letter.toUpperCase();
    tile.setAttribute('aria-label', `Tile ${index + 1}: ${letter.toUpperCase()}`);
    tile.setAttribute('aria-pressed', String(selected === index));
    if (selected === index) tile.classList.add('selected');
    if (options.pop && options.changed && options.changed.includes(index)) tile.classList.add('pop');
    if (options.shake && options.changed && options.changed.includes(index)) tile.classList.add('shake');
    el.tiles.append(tile);
  });
}

function renderPips() {
  el.pips.replaceChildren();
  for (let i = 0; i < game.puzzle.budget; i += 1) {
    const pip = document.createElement('span');
    pip.className = 'pip';
    if (i < game.used) pip.classList.add('spent');
    if (i === game.puzzle.par) pip.classList.add('par');
    el.pips.append(pip);
  }
}

function renderRoute() {
  el.routeList.replaceChildren();
  game.route.forEach((word, index) => {
    const item = document.createElement('li');
    item.className = 'route-item';
    if (word === game.puzzle.via) item.classList.add('is-via');
    if (word === game.puzzle.goal) item.classList.add('is-goal');
    const num = document.createElement('span');
    num.className = 'rung-no';
    num.textContent = String(index + 1).padStart(2, '0');
    const text = document.createElement('span');
    text.className = 'route-word';
    text.textContent = word.toUpperCase();
    const tag = document.createElement('span');
    tag.className = 'route-tag';
    if (index === 0) tag.textContent = 'START';
    else if (word === game.puzzle.goal) { tag.textContent = 'GOAL'; tag.classList.add('goal'); }
    else if (word === game.puzzle.via) { tag.textContent = 'WAYPOINT'; tag.classList.add('via'); }
    item.append(num, text, tag);
    el.routeList.append(item);
  });
}

function renderBank() {
  el.bankCount.textContent = `${game.puzzle.bank.length} words`;
  el.bankList.replaceChildren();
  for (const word of game.puzzle.bank) {
    const chip = document.createElement('span');
    chip.className = 'bank-word';
    if (game.route.includes(word)) chip.classList.add('used');
    if (word === game.puzzle.start) chip.classList.add('start');
    if (word === game.puzzle.via) chip.classList.add('via');
    if (word === game.puzzle.goal) chip.classList.add('goal');
    chip.textContent = word.toUpperCase();
    chip.title = `${word}${word === game.puzzle.via ? ' — waypoint' : ''}${word === game.puzzle.goal ? ' — goal' : ''}`;
    el.bankList.append(chip);
  }
}

function setFeedback(kind, text) {
  el.feedback.className = 'feedback';
  if (kind === 'good') el.feedback.classList.add('good');
  else if (kind === 'bad') el.feedback.classList.add('bad');
  else if (kind === 'via') el.feedback.classList.add('via');
  el.feedback.textContent = text;
}

function focusTile(index) {
  const tile = el.tiles.querySelector(`.tile[data-index="${index}"]`);
  if (tile) tile.focus({ preventScroll: true });
}

function undo() {
  if (winOpen || game.status === 'won') return;
  if (undoSwap(game)) {
    selected = null;
    renderAll();
    beep(330, 0.04);
  } else {
    setFeedback(game.feedback.kind, game.feedback.text);
  }
}

function retry() {
  if (winOpen) return;
  game = resetGame(game);
  selected = null;
  cursor = 0;
  renderAll();
  beep(470, 0.05);
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}

function openHelp() {
  helpOpen = true;
  el.helpOverlay.hidden = false;
  window.setTimeout(() => el.startBtn.focus({ preventScroll: true }), 30);
}

function closeHelp() {
  helpOpen = false;
  el.helpOverlay.hidden = true;
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}

function showWin() {
  winOpen = true;
  const perfect = game.used <= game.puzzle.par;
  el.winBadge.textContent = perfect ? 'PERFECT LINE' : 'ROUTE COMPLETE';
  el.winTitle.textContent = perfect ? 'Perfect line.' : 'Route rebuilt.';
  el.winSub.textContent = perfect
    ? `A clean par ${game.puzzle.par} route through the waypoint.`
    : `You used ${game.used} of ${game.puzzle.budget} swaps.`;
  el.winSwaps.textContent = String(game.used);
  el.winPar.textContent = String(game.puzzle.par);
  el.winBank.textContent = String(game.puzzle.bank.length);
  el.winLadder.replaceChildren();
  game.route.forEach((word, index) => {
    if (index > 0) {
      const arrow = document.createElement('span');
      arrow.className = 'win-arrow';
      arrow.textContent = ARROW;
      el.winLadder.append(arrow);
    }
    const chip = document.createElement('span');
    chip.className = 'win-word';
    if (word === game.puzzle.via) chip.classList.add('via');
    if (word === game.puzzle.goal) chip.classList.add('goal');
    chip.textContent = word.toUpperCase();
    el.winLadder.append(chip);
  });
  el.winOverlay.hidden = false;
  window.setTimeout(() => el.againBtn.focus({ preventScroll: true }), 30);
  beep(700, 0.09);
  window.setTimeout(() => beep(920, 0.14), 110);
}

function hideWin() {
  winOpen = false;
  el.winOverlay.hidden = true;
}

function beep(frequency, duration, type = 'sine') {
  if (!soundOn) return;
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.045, audio.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + duration + 0.02);
  } catch {
    // Sound is a bonus; the game never depends on it.
  }
}


