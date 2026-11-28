// Boot and the main loop: input is read every frame, play advances in fixed 1/60 s steps and the
// renderer paints the result. Title, play, paused, log, won and lost screens live in those modules.
//
// ?seed=N fixes the world. ?shot=title|mining|build|log (with &seed=N) stages that scene instead of
// running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createGame, MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';
import { ACTION_CONFIRM, ACTION_LOG, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const audio = createAudio();
const game = createGame(createRandom(seed), audio);
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function runShot(name) {
  const result = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game, result.mouse, result.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, { width: canvas.width, height: canvas.height });
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let started = false;

  function begin() {
    game.reset();
    game.run.mode = MODE_PLAY;
    game.say(`Day ${game.run.day.toLocaleString('en-US')} · dig down. The Void Emerald waits at 190 m.`, 6);
    input.releaseClicks();
    audio.unlock();
    started = true;
  }

  function finish() {
    if (game.run.score > best) {
      best = game.run.score;
      try {
        window.localStorage.setItem(BEST_KEY, String(best));
      } catch {
        // Storage may be off: the best then lasts this visit only.
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    const run = game.run;
    if (actions & ACTION_MUTE) {
      audio.toggleMute();
      game.audioMuted = audio.muted;
      if (run.mode !== MODE_TITLE) game.say(audio.muted ? 'Sound off' : 'Sound on', 1.4);
    }
    if (actions & ACTION_RESTART && run.mode !== MODE_TITLE) begin();
    else if (run.mode === MODE_TITLE && actions & ACTION_CONFIRM) begin();
    else if ((run.mode === MODE_WON || run.mode === MODE_LOST) && actions & ACTION_CONFIRM) begin();
    else if (run.mode === MODE_PLAY && actions & ACTION_PAUSE && !run.logOpen) run.mode = MODE_PAUSED;
    else if (run.mode === MODE_PAUSED && actions & (ACTION_CONFIRM | ACTION_PAUSE)) run.mode = MODE_PLAY;
    if (actions & ACTION_LOG && (run.mode === MODE_PLAY || run.mode === MODE_PAUSED)) run.logOpen = !run.logOpen;

    while (accumulator >= STEP) {
      if (run.mode === MODE_PLAY && !run.logOpen) {
        const before = run.mode;
        game.step(STEP, {
          move: input.move(),
          jump: input.jump(),
          up: input.up(),
          down: input.down(),
          slot: input.takeSlot(),
          dig: input.mouse.dig,
          place: input.mouse.place,
          mouse: input.mouse,
        });
        if (before === MODE_PLAY && run.mode !== MODE_PLAY) finish();
      } else {
        input.takeSlot();
      }
      accumulator -= STEP;
    }
    renderer.draw(game, input.mouse, best);
    if (!started) started = true;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.run.mode === MODE_PLAY) game.run.mode = MODE_PAUSED;
  });
  requestAnimationFrame(frame);
}

game.audioMuted = audio.muted;
// A handle for the console and for play-testing the real rules, never used by the game itself.
window.__deepdelve = { game, audio };
if (shot) runShot(shot);
else runGame();
