// 整张贺卡的配置。每一页自己的文案、素材路径、阈值在 pages/<页>/config.js
export const CARD = {
  to: '',            // 收卡人，例如 '小雪'。留空就不显示
  from: '',          // 署名，例如 'Chenhao'。留空就不显示
  pages: ['cracker', 'stamps', 'squishy', 'fortune'],
  backgrounds: [1, 2, 2, 2],   // 每页用背景 1 还是背景 2
  snow: 46,          // 飘雪的数量，0 是关掉
  music: true,       // 轻声的八音盒配乐，跟随右上角的声音开关
  musicVolume: 0.16,
};
