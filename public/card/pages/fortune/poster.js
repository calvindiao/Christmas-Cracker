// The portrait picture to save: starry sky, rays, slip and one line of text
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const W = 1080, H = 1920;

export async function makePoster(C, sign, names) {
  const P = C.poster, css = getComputedStyle(document.documentElement), title = css.getPropertyValue('--title') || 'serif', text = css.getPropertyValue('--text') || 'serif';
  const heavy = P.titleWeight ? P.titleWeight + ' ' : '';
  const to = names.to ? P.to(names.to) : '', from = names.from ? P.from(names.from) : '';
  const [bg, burst, card, shadow] = await Promise.all([load(P.background), load(C.img.burst), load(C.img.sign(sign.id)), load(C.img.signShadow),
    document.fonts?.load(`${heavy}90px ${title}`, P.title).catch(() => {}), document.fonts?.load(`40px ${text}`, sign.quip + P.foot + to + from).catch(() => {})]);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high';
  c.drawImage(bg, 0, 0, W, H);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0c1f49b3'); g.addColorStop(0.25, '#0c1f4959'); g.addColorStop(0.72, '#0c1f4966'); g.addColorStop(0.86, '#0c1f49d9'); g.addColorStop(1, '#0c1f49e6'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.globalAlpha = 0.36; c.drawImage(burst, W / 2 - 760, 960 - 760, 1520, 1520); c.globalAlpha = 1;
  const cw = 860, ch = cw * 1026 / 740, x = (W - cw) / 2, y = 960 - ch / 2 + 10;
  c.drawImage(shadow, x - cw * 0.081, y - ch * 0.036, cw * 1.162, cw * 1.162 * shadow.height / shadow.width); c.drawImage(card, x, y, cw, ch);
  const line = (s, py, font, color = '#fff6e6') => { c.font = font; c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.shadowColor = '#0c1f49'; c.shadowBlur = 18; let f = +font.match(/(\d+)px/)[1]; while (c.measureText(s).width > W - 120 && f > 24) { f -= 2; c.font = font.replace(/\d+px/, f + 'px'); } c.fillText(s, W / 2, py); };
  line(P.title, 210, `${heavy}${P.titleSize || 92}px ${title}`); if (to) line(to, 292, `44px ${text}`, '#f3d9a0');
  const rows = P.rows?.(sign.quip) ?? [sign.quip]; rows.forEach((s, i) => line(s, 1690 - (rows.length - 1 - i) * 62, `44px ${text}`)); line([P.foot, from].filter(Boolean).join('　'), 1778, `34px ${text}`, '#f3d9a0');
  return new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('toBlob')), 'image/png'));
}
