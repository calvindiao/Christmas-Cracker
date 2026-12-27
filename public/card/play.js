// The squishy game at /play: page 3 of the card on its own, with a start button, a longer pace and another toy after every one. Everything that differs from the card is set here, page 3 itself reads it from its config
import { CARD } from './config.js';
import { CONFIG } from './pages/squishy/config.js';

Object.assign(CARD, { pages: ['squishy'], backgrounds: [2], music: false });

const KEY = 'squishy-game-total'; let total = 0;
Object.assign(CONFIG, {
  start: { button: '开始捏', tip: '一共二十秒，捏到它没脾气' },   // The opening. Without this the toy starts by itself, as in the card
  another: true,                              // The lower button brings another toy instead of the next page
  skip: '先放过它，换一只',
  next: '换一只接着捏',
  // How progress is counted (see squishy/card/embed.js): steady kneading finishes in about 20 seconds. The card takes 10 to 15
  pace: { enough: .75, perSec: .0265 },
  /** Counts the finished toys on this device, printed on the receipt */
  tally() { try { total = +localStorage.getItem(KEY) || total; } catch { /* Private browsing: counts this visit only */ } total++; try { localStorage.setItem(KEY, total); } catch { /* Same as above */ } return total; },
});
CONFIG.tips.done = '没捏够就再来一次，或者换一只';
CONFIG.receipt.foot = [['烦恼', () => '已碎，概不退换'], ['找零', () => '一身轻松'], ['累计', d => '第 ' + d.total + ' 只']];

await import('./app.js');
