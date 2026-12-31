// Alur Pasar: sapaan NPC → 3–5 kata baru kontekstual → tombol "Mulai" → match.
import { createDialog } from '../../ui/dialog.js';
import { shuffled, run as runMatch } from './match.js';
import market from '../../data/vocab/market.json';

const GREETING =
  'Selamat malam, pendatang. Lapak-lapak di sini sudah lama diam — ' +
  'tak ada yang ingat nama barang. Bantu aku mengingat beberapa kata dulu?';

export function run(ctx, loc) {
  const { progress } = ctx;
  // Utamakan kata yang belum ada di antrian review (kata baru), sisanya acak.
  const queued = new Set((progress.reviewQueue || []).map((r) => r.word));
  const fresh = shuffled(market.words.filter((w) => !queued.has(w.en)));
  const words = (fresh.length >= 4 ? fresh : shuffled(market.words)).slice(0, 4);

  return new Promise((resolve) => {
    createDialog({
      app: document.getElementById('app'),
      name: 'Penjaga Pasar',
      text: GREETING,
      words,
      button: 'Mulai',
      onClose: () => {
        runMatch(ctx, loc).then(resolve);
      },
    });
  });
}
