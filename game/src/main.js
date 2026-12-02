// Zeronom's Garden — game loop, state machine, and tool actions.
import {
  CANVAS_W, GRID_COLS, GRID_ROWS, CROPS, CROP_ORDER, TOOLS,
  bedRect, toolRect, seedCardRect, END_DAY_RECT, pointInRect, GOAL_COINS,
} from './config.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import { Bed, Crop, Inventory, levelFor } from './entities.js';
import { advanceDay } from './seasons.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = {
  screen: 'title', // 'title' | 'playing' | 'summary'
  day: 1,
  level: 1,
  goalCoins: GOAL_COINS,
  beds: [],
  inventory: new Inventory(),
  tool: 'seeds',
  selectedSeed: 'zeroberry',
  summary: null,
  floats: [],
  message: null,
  time: 0,
  clouds: [
    { x: 80, y: 34, speed: 6, scale: 1 },
    { x: 420, y: 62, speed: 4, scale: 0.8 },
    { x: 700, y: 26, speed: 8, scale: 1.2 },
  ],
};

function newGarden() {
  state.beds = [];
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) state.beds.push(new Bed(col, row));
  }
  state.inventory = new Inventory();
  state.day = 1;
  state.level = 1;
  state.tool = 'seeds';
  state.selectedSeed = 'zeroberry';
  state.summary = null;
  state.floats = [];
  state.message = null;
}

state.levelForHarvests = function () {
  return levelFor(state.inventory.totalHarvests);
};

function showMessage(text, seconds = 2.2) {
  state.message = { text, life: seconds, maxLife: seconds };
}

function addFloat(x, y, text, color = '#b8860b') {
  state.floats.push({ x, y, text, color, life: 1.6, maxLife: 1.6 });
}

function bedAt(px, py) {
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const r = bedRect(col, row);
      if (pointInRect(px, py, r)) return state.beds[row * GRID_COLS + col];
    }
  }
  return null;
}

function useToolOnBed(bed, sfx) {
  const inv = state.inventory;
  if (state.tool === 'seeds') {
    if (!bed.empty) {
      showMessage('This bed is already planted — shovel it first to replant');
      sfx.error();
      return;
    }
    if (!inv.plantSeed(state.selectedSeed)) {
      showMessage(`No ${CROPS[state.selectedSeed].name} seeds — buy some in the seed shop`);
      sfx.error();
      return;
    }
    bed.crop = new Crop(state.selectedSeed);
    sfx.plant();
  } else if (state.tool === 'water') {
    if (bed.empty) {
      showMessage('Nothing to water here — plant a seed first');
      sfx.error();
      return;
    }
    if (bed.crop.withered) {
      showMessage('This crop withered — clear it with the shovel');
      sfx.error();
      return;
    }
    if (bed.wateredToday) {
      showMessage('Already watered today — it will grow at day end');
      return;
    }
    bed.wateredToday = true;
    sfx.water();
  } else if (state.tool === 'harvest') {
    if (bed.empty || !bed.crop.mature || bed.crop.withered) {
      showMessage('Nothing ripe here yet — wait for the glow');
      sfx.error();
      return;
    }
    const name = bed.crop.def.name;
    inv.addHarvest(bed.crop.cropId);
    bed.crop = null;
    bed.wateredToday = false;
    sfx.harvest();
    showMessage(`${name} harvested — it sells at day end`);
  } else if (state.tool === 'shovel') {
    if (bed.empty) {
      showMessage('This bed is already empty');
      return;
    }
    bed.crop = null;
    bed.wateredToday = false;
    sfx.dig();
  }
}

function endDay(sfx) {
  const summary = advanceDay(state);
  state.summary = summary;
  state.screen = 'summary';
  if (summary.soldCoins > 0) {
    addFloat(CANVAS_W / 2, 100, `+${summary.soldCoins} coins`, '#b8860b');
    sfx.coin();
  }
  sfx.dayEnd();
}

function handleClick(click, sfx) {
  const { x, y } = click;
  // Seed shop cards: buy one seed and select that crop.
  for (let i = 0; i < CROP_ORDER.length; i++) {
    if (pointInRect(x, y, seedCardRect(i))) {
      const id = CROP_ORDER[i];
      state.selectedSeed = id;
      state.tool = 'seeds';
      if (state.inventory.buySeed(id)) {
        sfx.coin();
        showMessage(`${CROPS[id].name} seed bought — ${state.inventory.seedCount(id)} owned`);
      } else {
        showMessage(`Not enough coins for a ${CROPS[id].name} seed (${CROPS[id].seedCost} coins)`);
        sfx.error();
      }
      return;
    }
  }
  // Tool buttons.
  for (let i = 0; i < TOOLS.length; i++) {
    if (pointInRect(x, y, toolRect(i))) {
      state.tool = TOOLS[i].id;
      sfx.ensure();
      return;
    }
  }
  // End Day button.
  if (pointInRect(x, y, END_DAY_RECT)) {
    endDay(sfx);
    return;
  }
  // Garden beds.
  const bed = bedAt(x, y);
  if (bed) useToolOnBed(bed, sfx);
}

const input = new Input(canvas);
const sfx = new Sfx();
newGarden();

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;

  // Floats drift up and fade.
  for (const f of state.floats) {
    f.y -= 28 * dt;
    f.life -= dt;
  }
  state.floats = state.floats.filter((f) => f.life > 0);
  if (state.message) state.message.life -= dt;

  // Keyboard.
  if (input.wasPressed('enter')) {
    if (state.screen === 'title') {
      state.screen = 'playing';
      sfx.ensure();
    }
  }
  if (input.wasPressed('r')) {
    newGarden();
    state.screen = 'playing';
    showMessage('A fresh garden — good luck, Zeronom!');
    sfx.ensure();
  }
  if (input.wasPressed('m')) {
    const muted = sfx.toggleMute();
    showMessage(muted ? 'Sound off' : 'Sound on');
  }
  if (state.screen === 'playing') {
    for (const t of TOOLS) {
      if (input.wasPressed(t.key)) state.tool = t.id;
    }
    // Keys 5-8 pick a seed type you already own, without buying a new one,
    // so switching seeds never costs coins by accident.
    CROP_ORDER.forEach((id, i) => {
      if (input.wasPressed(String(i + 5))) {
        state.selectedSeed = id;
        state.tool = 'seeds';
        showMessage(`${CROPS[id].name} selected — ${state.inventory.seedCount(id)} owned`);
      }
    });
    if (input.wasPressed(' ')) endDay(sfx);
    const click = input.consumeClick();
    if (click) handleClick(click, sfx);
  } else if (state.screen === 'summary') {
    if (input.wasPressed(' ') || input.wasPressed('enter')) {
      state.screen = 'playing';
      state.summary = null;
    } else {
      const click = input.consumeClick();
      if (click) {
        state.screen = 'playing';
        state.summary = null;
      }
    }
  } else if (state.screen === 'title') {
    input.consumeClick();
  }

  render(ctx, state, input);
  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
