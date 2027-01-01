// Ekonomi (modul murni): koin per menit dari bangunan selesai, dan populasi sebagai total bangunan selesai.
// Pemanggil menyimpan progress (saveProgress) secara berkala agar lastTickAt ikut tersimpan.
import { findDef } from './build-state.js';

// Usulan: hasil saat game ditutup dibatasi 8 jam, agar pemain tidak mendapat koin tak terbatas.
export const MAX_OFFLINE_MINUTES = 480;

export function createEconomy(progress, defs) {
  function coinsPerMinute() {
    let perMin = 0;
    for (const b of progress.buildings) {
      if (!b.done) continue;
      const def = findDef(defs, b.type);
      if (def) perMin += def.production.coinsPerMinute;
    }
    return perMin;
  }

  function population() {
    let total = 0;
    for (const b of progress.buildings) {
      if (!b.done) continue;
      const def = findDef(defs, b.type);
      if (def) total += def.production.population;
    }
    return total;
  }

  // Panggil setiap frame atau tiap beberapa detik. Mengembalikan koin yang baru didapat.
  function tick(now = Date.now()) {
    if (!progress.lastTickAt) {
      progress.lastTickAt = now;
      return 0;
    }
    const elapsedMin = Math.min(
      Math.max(0, (now - progress.lastTickAt) / 60000),
      MAX_OFFLINE_MINUTES
    );
    progress.lastTickAt = now;
    const gained = coinsPerMinute() * elapsedMin;
    progress.coins = (progress.coins || 0) + gained;
    progress.population = population();
    return gained;
  }

  function canAfford(cost) {
    return (progress.coins || 0) >= cost;
  }

  function spend(cost) {
    if (!canAfford(cost)) return false;
    progress.coins -= cost;
    return true;
  }

  return { tick, spend, canAfford, coinsPerMinute, population };
}
