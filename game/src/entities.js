// Garden entities: beds, crops, and the player's inventories.
import { CROPS, CROP_ORDER, LEVEL_THRESHOLDS, START_COINS, START_SEEDS } from './config.js';

export function levelFor(totalHarvests) {
  let level = 1;
  for (const t of LEVEL_THRESHOLDS) {
    if (totalHarvests >= t) level++;
    else break;
  }
  return level;
}

export class Crop {
  constructor(cropId) {
    this.cropId = cropId;
    this.def = CROPS[cropId];
    this.progress = 0; // watered days so far
    this.mature = false;
    this.daysMature = 0; // days spent mature without being picked
    this.withered = false;
  }

  // Growth stage 0..4 for drawing: 0 seed, 1 sprout, 2 growing, 3 nearly ripe, 4 ready.
  stage() {
    if (this.withered) return -1;
    if (this.mature) return 4;
    const ratio = this.progress / this.def.growDays;
    if (ratio <= 0) return 0;
    if (ratio < 0.5) return 1;
    if (ratio < 0.9) return 2;
    return 3;
  }
}

export class Bed {
  constructor(col, row) {
    this.col = col;
    this.row = row;
    this.crop = null;
    this.wateredToday = false;
  }

  get empty() {
    return this.crop === null;
  }
}

export class Inventory {
  constructor() {
    this.coins = START_COINS;
    this.seeds = { ...START_SEEDS };
    this.harvest = {};
    for (const id of CROP_ORDER) this.harvest[id] = 0;
    this.totalEarned = 0;
    this.totalHarvests = 0;
    this.goalReached = false;
  }

  seedCount(id) {
    return this.seeds[id] ?? 0;
  }

  buySeed(id) {
    const def = CROPS[id];
    if (this.coins < def.seedCost) return false;
    this.coins -= def.seedCost;
    this.seeds[id] = (this.seeds[id] ?? 0) + 1;
    return true;
  }

  plantSeed(id) {
    if ((this.seeds[id] ?? 0) <= 0) return false;
    this.seeds[id]--;
    return true;
  }

  addHarvest(id) {
    this.harvest[id] = (this.harvest[id] ?? 0) + 1;
    this.totalHarvests++;
  }

  // Sell everything in the harvest basket at day end. Returns coins earned.
  sellHarvest() {
    let earned = 0;
    for (const id of CROP_ORDER) {
      earned += (this.harvest[id] ?? 0) * CROPS[id].sellPrice;
      this.harvest[id] = 0;
    }
    this.coins += earned;
    this.totalEarned += earned;
    return earned;
  }
}
