// Boot: build the art sheet, wire the modules together and run the frame loop.
// ?shot=title|mining|shaft|log stages a screenshot scene; ?seed=N pins the mine.

import { VIEW_W, VIEW_H } from './config.js';
import { Art } from './art.js';
import { Audio } from './audio.js';
import { Hud } from './hud.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { Game } from './game.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('mine');
const params = new URLSearchParams(window.location.search);

const art = new Art();
const audio = new Audio();
const input = new Input(canvas, VIEW_W, VIEW_H);
const renderer = new Renderer(canvas, art);
const hud = new Hud(art);

const requestedSeed = Number(params.get('seed'));
const seed = Number.isFinite(requestedSeed) && requestedSeed > 0
  ? requestedSeed
  : (Date.now() ^ 0x9e3779b9) % 1000000;

const game = new Game({ canvas, art, audio, hud, renderer, input, seed });
window.__game = game;
window.__shotReady = false;

const shot = params.get('shot');
if (shot) {
  document.body.classList.add('shot');
  setupShot(game, shot);
} else {
  game.toTitle(seed);
}

let last = performance.now();
let frames = 0;

function frame(now) {
  const dt = (now - last) / 1000;
  last = now;
  game.update(dt);
  game.render();
  frames += 1;
  if (shot && frames >= 20) window.__shotReady = true;
  window.requestAnimationFrame(frame);
}

window.requestAnimationFrame(frame);
