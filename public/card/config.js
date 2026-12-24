// 整张贺卡的配置。每一页自己的文案、素材路径、阈值在 pages/<页>/config.js
export const CARD = {
  // 署名平时写在链接里（用 send.html 生成，见 sign.js）。这里填的是链接里没有署名时的默认值，留空就不显示
  to: '',
  from: '',
  note: '',          // 寄卡人捎的一句话，最后一页用
  pages: ['cracker', 'stamps', 'squishy', 'fortune'],
  backgrounds: [1, 2, 2, 2],   // 每页用背景 1 还是背景 2
  snow: 46,          // 飘雪的数量，0 是关掉
  music: true,       // 轻声的八音盒配乐，跟随右上角的声音开关
  musicVolume: 0.16,
};
