// 第 1 页「拉开圣诞拉炮」的全部可调参数。改这里就行，不用动 page.js
import { width } from '../../sign.js';

export default {
  // —— 素材（路径相对 index.html；三张拉炮图同尺寸、同位置，叠起来严丝合缝）——
  assets: {
    title: './assets/title.webp',           // 手写的 Merry Christmas，由 tools/title.cjs 生成
    full: './assets/cracker-full.png',      // 完整拉炮
    left: './assets/cracker-left.png',      // 裂开的左半（没有或加载失败时，自动用整图按锯齿线切开）
    right: './assets/cracker-right.png',    // 裂开的右半
    label: './assets/cracker-label.webp',   // 说明文字垫的纸片
    slip: './assets/cracker-slip.webp',     // 冷笑话纸条
    flash: './assets/cracker-flash.webp',   // 裂开那一下的星形闪光
    rays: './assets/cracker-rays.webp',     // 闪光的下一帧：中间烧空，只剩外圈几道光芒
    night: './assets/cracker-night.webp',   // 拆开以后淡入的夜景（背景 1 压暗、灯火点亮的版本，换背景 1 时要一起换）
    grain: './assets/cracker-grain.webp',   // 盖在标题、按钮上的干笔触纹理
    crown: './assets/cracker-crown.webp',   // 拉炮里掉出来的纸皇冠
    arrow: './assets/cracker-arrow.webp',   // 拉炮上方往两边引的箭头（画的是右边那支，左边镜像）
    // 四页共用的小装饰
    star: './assets/deco/star.webp',
    holly: './assets/deco/holly.webp',
    sprig: './assets/deco/sprig.webp',
    ginger: './assets/deco/gingerbread.webp',
  },

  // —— 文案 ——
  text: {
    title: 'Merry Christmas',               // 标题是图，这里只给读屏软件念
    sub: '拆一份来自冬夜的圣诞惊喜',
    note: ['在英式圣诞传统里，拉响圣诞拉炮', '就能拆出藏在里面的小礼物与祝福。'],
    sign: (from, to) => (to && width(to + from) <= 22 ? `给 ${to}，来自 ${from}` : `来自 ${from}`),   // 链接里带署名时，写在纸片最后一行；两个名字太长就只写寄的人
    hint: '点击拉开',                         // 拖拽、双指、轻甩也能拉开，只是不写出来
    almost: '再用力一点点',                   // 没拉够就松手时，提示区短暂换成这句
    sideways: '往两边拉哦',                   // 上下划的时候提示
    popped: '你的圣诞惊喜已拆封',
    button: '看看里面有什么',
    slipHead: '附赠：纸皇冠一顶、冷笑话一则',
    slipAgain: '再送一则',                    // 第二则起的抬头
    slipMore: '点一下纸条，还有一则',         // 答案揭晓以后，纸条底部浮出这句
    slipEnd: '没有了，剩下的留给明年',        // 几则都看完了
    // 每次随机抽一则，不会连着两次一样
    jokes: [
      ['圣诞树为什么学不会织毛衣？', '因为它老是掉针。'],
      ['雪人最怕听到哪句夸奖？', '“你好暖啊。”'],
      ['圣诞老人为什么总走烟囱？', '全世界的钥匙，他一把都没带。'],
      ['红鼻子驯鹿一路亮着红灯，圣诞老人怎么还敢往前飞？', '天上没有摄像头。'],
    ],
    forceJoke: null,                          // 测试用：填 0 到 3 固定抽到哪一则
  },

  // —— 手势 ——
  gesture: {
    threshold: 60,       // 拉开多少像素就裂开（单指横向距离，或两指张开的距离）
    edgeMin: 36,         // 从靠边的地方往外拉时手指没有余地，最少拉这么多就算数
    tapSlop: 8,          // 移动不超过这个像素算点击
    chargeMs: 300,       // 点击后自动绷紧多久才裂开
    lateSoundMs: 700,    // 手机要等手指抬起才准出声：裂开后这段时间内抬手，补上那一声
  },
  shake: {
    enabled: true,       // 轻甩手机也能拉响
    force: 13,           // 甩动力度（米每二次方秒），越大越要用力
    hits: 2,             // 600 毫秒内要超过几次才算，避免走路误触
  },

  // —— 拉开以后 ——
  autoTransition: false, // true：自动柔和进入第 2 页；false：点按钮再进入
  autoDelayMs: 2600,     // 自动进入前，让人看清文字的时间（从裂开算起）
  revealMs: 550,         // 裂开后多久浮现文字和按钮
  buttonReadyMs: 1200,   // 裂开后多久按钮才能点，免得连点时误触、错过皇冠和笑话
  punchlineMs: 2700,     // 裂开后多久揭晓冷笑话的答案
  slipMoreMs: 700,       // 答案揭晓后多久提示可以换一则

  // —— 彩纸：25 到 35 片，其中 crayons 列出的几片是蜡笔小雪花和星光 ——
  confetti: {
    count: 34,
    crayons: ['./assets/deco/snowflake.webp', './assets/deco/snowflake2.webp', './assets/deco/snowflake.webp', './assets/deco/snowflake2.webp', './assets/deco/star.webp', './assets/deco/star.webp'],
    colors: ['#b9483d', '#4f7358', '#f3deb0', '#e59a98'],  // 暖红、松针绿、奶油黄、草莓粉
  },
};
