// Season and day director: what season it is, and what happens when a day ends.
import { CROPS, DAYS_PER_SEASON, SEASONS, TOTAL_DAYS } from './config.js';

export function seasonOf(day) {
  const idx = Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length;
  return SEASONS[idx];
}

export function yearOf(day) {
  return Math.floor((day - 1) / TOTAL_DAYS) + 1;
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

// A watered day counts double when the crop loves the current season.
export function growthFor(crop, season) {
  return crop.def.favoriteSeason === season ? 2 : 1;
}

/**
 * Advance one day. Mutates beds and inventory, and returns a summary of what
 * happened, for the day-summary overlay:
 *   { grew: [names], matured: [names], withered: [names], soldCoins, levelUp }
 */
export function advanceDay(state) {
  const season = seasonOf(state.day);
  const summary = { grew: [], matured: [], withered: [], soldCoins: 0, levelUp: 0 };

  for (const bed of state.beds) {
    const crop = bed.crop;
    if (!crop || crop.withered) {
      bed.wateredToday = false;
      continue;
    }
    if (crop.mature) {
      crop.daysMature++;
      if (crop.daysMature >= 2) {
        crop.withered = true;
        summary.withered.push(crop.def.name);
      }
      bed.wateredToday = false;
      continue;
    }
    if (bed.wateredToday) {
      const before = crop.progress;
      crop.progress += growthFor(crop, season);
      if (crop.progress > before) summary.grew.push(crop.def.name);
      if (crop.progress >= crop.def.growDays) {
        crop.mature = true;
        crop.daysMature = 0;
        summary.matured.push(crop.def.name);
      }
    }
    // Unwatered crops simply stall: no growth, no penalty.
    bed.wateredToday = false;
  }

  // Harvested crops auto-sell at day end.
  summary.soldCoins = state.inventory.sellHarvest();

  const levelBefore = state.level;
  state.level = state.levelForHarvests();
  if (state.level > levelBefore) summary.levelUp = state.level;

  if (!state.inventory.goalReached && state.inventory.coins >= state.goalCoins) {
    state.inventory.goalReached = true;
    summary.goalReached = true;
  }

  state.day++;
  return summary;
}

// One-line season hint shown under the calendar strip.
export function seasonHint(season) {
  if (season === 'Summer') return 'Sunpetal & Moonmelon grow twice as fast in Summer';
  if (season === 'Autumn') return 'Glowpumpkin grows twice as fast in Autumn';
  if (season === 'Spring') return 'Zeroberry grows twice as fast in Spring';
  return 'Winter is slow — every crop grows at normal speed';
}

// Short name of the crop that loves this season, for the hint line.
export function seasonFavorite(season) {
  for (const id of Object.keys(CROPS)) {
    if (CROPS[id].favoriteSeason === season) return CROPS[id].name;
  }
  return null;
}
