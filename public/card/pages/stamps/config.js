// 第 2 页「抽邮票」的配置：文案、素材、时间都在这里改
const img = n => new URL(`../../../assets/stamps/${n}`, import.meta.url).href;

export default {
  force: null,             // 测试用：填 0、1、2 就固定抽到那一张，null 是随机

  // 开场
  title: '冬夜来信',
  intro: '三张圣诞邮票正在风里打盹\n哪一张跟你有缘？',
  drawLabel: '请风送一张下来',

  // 邮票飘落时轮流说的话
  flying: ['别眨眼，它正转着圈下来……', '嘘，它在挑一个好位置落脚', '风说：这一张，走得有点慢'],

  // 抽到以后标题下面的话：第一次抽到某一张、抽到重复的、三张集齐
  collected: ['第一张到手，册子里还空着两格', '两张了！最后一张还赖在天上'],
  repeated: '老朋友又来敲门了，看来你们很投缘',
  complete: '三张集齐！今年的好运，已经盖章寄出',

  againLabel: '再抽一张',
  nextLabel: '去捏点脆的',     // 去第 3 页捏捏乐
  albumLabel: '集邮册',

  // 三张邮票。mark：邮戳盖在哪里（相对邮票中心，-0.5 到 0.5）、多宽、转多少弧度；ink：墨水颜色
  stamps: [
    {
      image: img('santa.webp'), mini: img('santa-mini.webp'), alt: '圣诞老人和小驯鹿的邮票',
      name: '圣诞老人亲启', value: '一整夜好梦',
      text: '他的胡子里藏了一冬天的暖气，今晚派小驯鹿给你送货上门。',
      mark: [0.17, -0.325, 0.59, -0.15], ink: [0.42, 0.09, 0.07],
    },
    {
      image: img('gingerbread.webp'), mini: img('gingerbread-mini.webp'), alt: '两个姜饼人的邮票，其中一个被咬了一口',
      name: '姜饼人特快', value: '甜甜的一口',
      text: '右边那位说：头上缺的一口不是我摔的，是有人先替你尝过了。',
      mark: [0.215, -0.15, 0.54, -0.14], ink: [0.42, 0.08, 0.06],
    },
    {
      image: img('snowman.webp'), mini: img('snowman-mini.webp'), alt: '雪人和举着星星的小企鹅的邮票',
      name: '雪人挂号信', value: '一个大大的拥抱',
      text: '小企鹅踮着脚把星星递过来了：愿望请当面签收，过期也不作废。',
      mark: [0.115, -0.265, 0.49, -0.1], ink: [0.36, 0.09, 0.05],
    },
  ],

  // 邮戳上的字
  postmark: { top: 'CHRISTMAS', bottom: 'NIGHT POST', day: '25', date: 'DEC 2026' },

  // 邮票背面的底色，暖红、松针绿、深蓝
  backs: [[0.7, 0.19, 0.15], [0.17, 0.36, 0.27], [0.8, 0.55, 0.16]],

  // 时间（秒）
  time: {
    line: 1.2,             // 从第几秒换成飘落时说的话
    fall: 3.4,             // 从风里飘到中间
    unfold: 2.8,           // 从第几秒开始展开
    mark: 4.0,             // 从第几秒盖邮戳
    caption: 3.25,         // 从第几秒出现那句话
    leave: 1.15,           // 旧邮票被风吹走
    overlap: 0.45,         // 旧的吹走多久后，新的开始落下
    hurry: 2.4,            // 飘落时再点一下，加快多少倍
  },
  dragThreshold: 10,       // 手指移动超过多少像素算“拨弄邮票”，不算点击
};
