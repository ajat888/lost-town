// Alur bersama saat player masuk lokasi: tampilkan cerita, tandai dikunjungi, beri XP.
import { createDialog } from '../ui/dialog.js';
import { markVisited, saveProgress } from './progress.js';

export function runStory(ctx, loc) {
  const { hud, progress } = ctx;
  return new Promise((resolve) => {
    createDialog({
      app: document.getElementById('app'),
      name: loc.name,
      text: loc.story || 'Tidak ada yang terjadi di sini.',
      button: 'Kembali ke kota',
      onClose: () => {
        if (!progress.visited.includes(loc.id)) {
          progress.xp = (progress.xp || 0) + 10;
          markVisited(progress, loc.id);
        } else {
          saveProgress(progress);
        }
        hud.updateProgress();
        hud.setPrompt(null);
        resolve();
      },
    });
  });
}
