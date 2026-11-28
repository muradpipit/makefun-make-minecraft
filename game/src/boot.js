// Boot: paint the texture sheets, wire the session to the frame loop, and let
// ?shot=name&seed=N freeze a staged scene for screenshots.

import { Session } from './director.js';
import { Painter } from './painter.js';
import { Panel } from './panel.js';
import { Sfx } from './sfx.js';
import { Controls } from './keys.js';
import { paintTiles, paintCracks, paintHalo, paintCave } from './textures.js';
import { stageScene } from './stages.js';
import { POCKET, BLOCKS } from './tuning.js';

const canvas = document.getElementById('mine');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);

const tiles = paintTiles();
const painter = new Painter(canvas, tiles, paintCracks(), paintHalo(), paintCave());
const panel = new Panel(tiles);
const sfx = new Sfx();
const controls = new Controls(canvas);

const askedSeed = Number(params.get('seed'));
const seed = Number.isFinite(askedSeed) && askedSeed > 0
  ? Math.floor(askedSeed)
  : ((Date.now() ^ 0x5bf03635) % 900000) + 1;

const session = new Session(seed, sfx);
const shot = params.get('shot');
if (shot) {
  document.body.classList.add('shot');
  stageScene(session, shot);
}

window.__game = session;
window.__shotReady = false;

canvas.addEventListener('mousedown', () => {
  sfx.wake();
  session.begin();
});

window.addEventListener('keydown', (event) => {
  const code = event.code;
  if (session.mode === 'shot') return;
  if (session.mode === 'title') {
    if (code === 'Enter' || code === 'Space' || code === 'KeyR') {
      sfx.wake();
      if (code === 'KeyR') session.restart();
      else session.begin();
    }
    return;
  }
  if (code === 'KeyR') {
    session.restart();
    return;
  }
  if (code === 'KeyM') {
    sfx.wake();
    session.say(sfx.toggle() ? 'Sound off.' : 'Sound on.');
    return;
  }
  if (session.mode === 'won' || session.mode === 'lost') return;
  if (code === 'KeyE') {
    session.logOpen = !session.logOpen;
    return;
  }
  if (code === 'KeyP' || code === 'Escape') {
    if (session.logOpen) {
      session.logOpen = false;
    } else {
      session.mode = session.mode === 'paused' ? 'play' : 'paused';
    }
    return;
  }
  if (code.startsWith('Digit')) {
    const index = Number(code.slice(5)) - 1;
    if (index >= 0 && index < POCKET.length) {
      session.slot = index;
      session.say(`${BLOCKS[POCKET[index]].label} in hand.`);
    }
  }
});

let last = performance.now();
let frames = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  session.update(dt, controls.snapshot());
  painter.draw(session);
  panel.frame(session, ctx);
  frames += 1;
  if (shot && frames >= 24) window.__shotReady = true;
  window.requestAnimationFrame(frame);
}

window.requestAnimationFrame(frame);
