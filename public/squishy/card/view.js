// 贺卡里的构图：至少要装下多宽多高、镜头对着哪里（玩具自己的坐标，原点在身体中间，y 向上）。
// 内嵌页、静态图（tools/squishy_poster.cjs）和第三页的手套都用这一份，三边才对得上。改了要重新渲染静态图。
export const VIEW = {
  gingerbread: { w: 7.1, h: 9.75, x: -.43, y: .80 },
  sock: { w: 6.5, h: 8.75, x: 0, y: .90 },
  snowman: { w: 6.5, h: 8.75, x: 0, y: .90 },
};
