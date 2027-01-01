// Logika grid (modul murni, tanpa three.js): 12 x 12 tile, satu tile = 2 unit, pusat grid di (0,0).

export function createGridLogic(size = 12) {
  const occupied = new Map(); // "c,r" -> id bangunan
  const key = (c, r) => `${c},${r}`;
  const inBounds = (c, r) =>
    Number.isInteger(c) && Number.isInteger(r) && c >= 0 && c < size && r >= 0 && r < size;
  const isFree = (c, r) => inBounds(c, r) && !occupied.has(key(c, r));

  return {
    size,
    inBounds,
    isFree,
    occupy(c, r, id) {
      if (!isFree(c, r)) return false;
      occupied.set(key(c, r), id);
      return true;
    },
    free(c, r) {
      return occupied.delete(key(c, r));
    },
    occupiedBy(c, r) {
      return occupied.get(key(c, r)) ?? null;
    },
  };
}

// Koordinat dunia -> tile (c, r). Mengembalikan null jika di luar grid.
export function tileFromWorld(x, z, size = 12, tile = 2) {
  const c = Math.floor(x / tile + size / 2);
  const r = Math.floor(z / tile + size / 2);
  if (c < 0 || c >= size || r < 0 || r >= size) return null;
  return { c, r };
}

// Tile -> titik pusat di dunia.
export function tileCenter(c, r, size = 12, tile = 2) {
  const half = (size - 1) / 2;
  return { x: (c - half) * tile, z: (r - half) * tile };
}
