// The ?shot= preview entry used by tooling/make-shots.mjs: it stages one scripted shot from
// shots.js, paints it once, and sets window.__shotReady so the capture page can export the
// canvas. Without ?shot= it falls through to the normal game (main.js is not loaded here, so the
// preview is always still: a shot, not a session).

import { createRenderer } from './render.js';
import { createHud } from './hud.js';
import { shotById, stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = shotById(params.get('shot') ?? 'title');
const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const hud = createHud();
const { state, ui } = stageShot(shot);
ui.hud = hud;

renderer.draw(state, ui, shot.screen);
window.__shotReady = true;
document.title = `TIDELEDGER · ${shot.name}`;
