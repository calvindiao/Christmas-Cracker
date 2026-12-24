// 第 2 页「抽邮票」的配置：文案、素材、时间都在这里改
const img = n => new URL(`../../../assets/stamps/${n}`, import.meta.url).href;

export default {
  force: null,             // 测试用：填 0、1、2 就固定抽到那一张，null 是随机

  // 开场
  title: '冬夜来信',
  intro: '圣诞邮票正在风里打盹\n哪一张跟你有缘？',
  drawLabel: '请风送一张下来',
  pickHint: '点哪张，哪张就飞过来',

  // 邮票飘落时，下面空白处轮流说的话
  flying: ['别眨眼，它正转着圈下来……', '嘘，它在挑一个好位置落脚', '风说：这一张，它挑了很久'],

  // 抽到以后标题下面的话：第一张、之后再抽（轮流说）
  received: '签收成功\n这一张，是专门寄给你的',
  another: ['风又跑了一趟\n说这张也很配你', '邮差已经认得你了\n这张是他偷偷塞的', '换一张，好运不作废\n前一张的也还算数'],

  againLabel: '再抽一张',
  nextLabel: '看下一个惊喜',

  // 邮票正面，每次随机一张。text 里每一小段不会从中间断行。mark：邮戳盖在哪里（相对邮票中心，-0.5 到 0.5）、多宽、转多少弧度；ink：墨水颜色
  stamps: [
    {
      image: img('santa.webp'), alt: '圣诞老人和小驯鹿的邮票',
      name: '圣诞老人亲送', value: '一整夜好梦',
      text: ['他的胡子里', '藏了一冬天的暖气，', '今晚派小驯鹿', '给你送货上门。'],
      mark: [0.255, -0.36, 0.5, -0.1], ink: [0.42, 0.09, 0.07],
    },
    {
      image: img('gingerbread.webp'), alt: '两个姜饼人的邮票，其中一个被咬了一口',
      name: '姜饼人特快', value: '甜甜的一口',
      text: ['右边那位说：', '头上缺的一口', '不是我摔的，', '是有人先替你尝过了。'],
      mark: [0.235, -0.35, 0.46, -0.08], ink: [0.99, 0.93, 0.78],
    },
    {
      image: img('snowman.webp'), alt: '雪人和举着星星的小企鹅的邮票',
      name: '雪人挂号信', value: '一个大大的拥抱',
      text: ['小企鹅踮着脚', '把星星递过来了：', '愿望请当面签收，', '过期也不作废。'],
      mark: [0.25, -0.22, 0.42, -0.16], ink: [0.36, 0.09, 0.05],
    },
  ],

  // 邮戳上的字
  postmark: { top: 'CHRISTMAS', bottom: 'NIGHT POST', day: '25', date: 'DEC 2026' },

  // 邮票背面，开场从左到右
  backs: [img('back-snow.webp'), img('back-wreath.webp'), img('back-star.webp')],

  // 小装饰：飘着的星光和雪花（全贺卡共用的蜡笔素材）
  star: new URL('../../../assets/deco/star.webp', import.meta.url).href,
  flake: new URL('../../../assets/deco/snowflake2.webp', import.meta.url).href,
  sprig: new URL('../../../assets/deco/sprig.webp', import.meta.url).href,
  snowflake: new URL('../../../assets/deco/snowflake.webp', import.meta.url).href,

  // 时间（秒）
  time: {
    fall: 1.6,             // 从风里飘到中间
    unfold: 1.42,          // 从第几秒开始展开
    title: 1.55,           // 起飞时标题先淡下去，从第几秒带着新的话回来
    caption: 1.85,         // 从第几秒出现那句话
    mark: 2.35,            // 从第几秒盖邮戳
    leave: 0.75,           // 旧邮票被风吹走
    overlap: 0.25,         // 旧的吹走多久后，新的开始落下
    quiet: 0.6,            // 一直连点的话，手停下来这么久以后才出现按钮，免得误点到下一页
  },
  dragThreshold: 10,       // 手指移动超过多少像素算拖动，不算点击
};
