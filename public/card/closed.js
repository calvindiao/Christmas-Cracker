// 拉炮已经被别人拉响过时看到的一页：说得委婉一点，再送一则冷笑话
import { gap, width } from './sign.js';
import cracker from './pages/cracker/config.js';

export const TEXT = {
  title: '拉炮已经响过啦',
  sub: '圣诞拉炮，一生只响一次',
  mine: ['这只已经有人拆开了，', '惊喜也跟着飞走了。'],
  from: (from, to) => [to ? `这是${pad(from)}写给${pad(to)}的，` : `这是${pad(from)}写给一个人的，`, '惊喜已经送到了。'],
  wish: from => ['也想要一只？', `去问问${from ? pad(from) : '寄卡的人'}吧。`],
  joke: '不让你白来，送一则冷笑话',
  again: from => ['你就是收卡的人？', `换过手机的话，`, `请${from ? pad(from) : '寄卡的人'}再发一条新的就好。`],
};
/** 英文名和汉字之间留一个空格 */
function pad(name) { return (/^[!-~\u00c0-\u024f]/.test(name) ? ' ' : '') + `\n${name}\n` + gap(name); }   // 换行夹着的是名字，显示时加粗（名字里不会有换行）

export function showClosed(host, { from, to }) {
  const el = document.createElement('section'), [q, a] = cracker.text.jokes[Math.floor(Math.random() * cracker.text.jokes.length)], A = cracker.assets;
  el.className = 'page closed';
  el.innerHTML = `
    <h1 class="title"></h1><p class="sub"></p>
    <div class="burst" aria-hidden="true"><img class="rays" src="${A.rays}" alt=""><img class="l" src="${A.left}" alt=""><img class="r" src="${A.right}" alt=""></div>
    <div class="paper"><p class="who"></p><p class="wish"></p><p class="again"></p></div>
    <button class="joke" type="button"><small></small><span class="q"></span><span class="a"></span></button>`;
  const set = (s, t) => { el.querySelector(s).textContent = t; };
  const lines = (s, parts) => el.querySelector(s).append(...parts.map(t => { const s = document.createElement('span'); s.append(...t.split('\n').map((x, i) => i % 2 ? Object.assign(document.createElement('b'), { textContent: x }) : x)); return s; }));   // 只在两句之间换行
  set('.title', TEXT.title); set('.sub', TEXT.sub); lines('.who', from ? TEXT.from(from, width(from + to) > 22 ? '' : to) : TEXT.mine); lines('.wish', TEXT.wish(from));
  set('.joke small', TEXT.joke); set('.joke .q', q); set('.joke .a', a); lines('.again', TEXT.again(from));
  el.querySelector('.joke').onclick = e => e.currentTarget.classList.add('told');
  document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('./closed.css', import.meta.url).href, onload: () => requestAnimationFrame(() => el.classList.add('on')) }));
  host.append(el);
}
