import { dailyRouteIndex, makePuzzle, parseDateParam } from './puzzles.js';
import { initUI } from './ui.js';

const params = new URLSearchParams(window.location.search);
const date = parseDateParam(params.get('date')) ?? new Date();
const routeParam = params.get('route');
const override = routeParam !== null && /^\d+$/.test(routeParam) ? Number(routeParam) : null;
const routeIndex = Number.isInteger(override) ? override : dailyRouteIndex(date);

initUI(makePuzzle(routeIndex, date));
