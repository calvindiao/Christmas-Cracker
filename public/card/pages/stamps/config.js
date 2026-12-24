// 第 2 页「抽邮票」的配置：文案、素材、时间都在这里改
const img = n => new URL(`../../../assets/stamps/${n}`, import.meta.url).href;

export default {
  force: null,             // 测试用：填 0、1、2 就固定抽到那一张，null 是随机

  // 开场
  title: '冬夜来信',
  intro: '三张圣诞邮票正在风里打盹\n哪一张跟你有缘？',
  drawLabel: '请风送一张下来',
  pickHint: '点哪张，哪张就飞过来',

  // 邮票飘落时，下面空白处轮流说的话
  flying: ['别眨眼，它正转着圈下来……', '嘘，它在挑一个好位置落脚', '风说：这一张，走得有点慢'],
  hurryHint: '等不及的话，点一下它就快一点',

  // 抽到以后标题下面的话：第一次抽到某一张、抽到重复的、三张集齐、集齐以后再抽（轮流说）
  collected: ['第一张到手\n册子里还空着两格', '两张了！\n最后一张还赖在天上'],
  repeated: ['老朋友又来敲门了\n看来你们很投缘', '又是它\n大概是忘了带走你的回信'],
  complete: '三张集齐！\n今年的好运，已经盖章寄出',
  after: ['册子满了，风还没下班\n它说再送几张也乐意', '这张当备用\n好运用完了可以续上', '多出来的这张\n留给你想起的那个人'],

  againLabel: '再抽一张',
  nextLabel: '下一页：捏点脆的',     // 去第 3 页捏捏乐
  albumLabel: '集邮册',

  // 三张邮票。text 里每一小段不会从中间断行。mark：邮戳盖在哪里（相对邮票中心，-0.5 到 0.5）、多宽、转多少弧度；ink：墨水颜色
  stamps: [
    {
      image: img('santa.webp'), mini: img('santa-mini.webp'), alt: '圣诞老人和小驯鹿的邮票',
      name: '圣诞老人亲启', value: '一整夜好梦',
      text: ['他的胡子里', '藏了一冬天的暖气，', '今晚派小驯鹿', '给你送货上门。'],
      mark: [0.255, -0.36, 0.5, -0.1], ink: [0.42, 0.09, 0.07],
    },
    {
      image: img('gingerbread.webp'), mini: img('gingerbread-mini.webp'), alt: '两个姜饼人的邮票，其中一个被咬了一口',
      name: '姜饼人特快', value: '甜甜的一口',
      text: ['右边那位说：', '头上缺的一口', '不是我摔的，', '是有人先替你尝过了。'],
      mark: [0.235, -0.35, 0.46, -0.08], ink: [0.99, 0.93, 0.78],
    },
    {
      image: img('snowman.webp'), mini: img('snowman-mini.webp'), alt: '雪人和举着星星的小企鹅的邮票',
      name: '雪人挂号信', value: '一个大大的拥抱',
      text: ['小企鹅踮着脚', '把星星递过来了：', '愿望请当面签收，', '过期也不作废。'],
      mark: [0.115, -0.265, 0.49, -0.1], ink: [0.36, 0.09, 0.05],
    },
  ],

  // 邮戳上的字
  postmark: { top: 'CHRISTMAS', bottom: 'NIGHT POST', day: '25', date: 'DEC 2026' },

  // 邮票背面，开场从左到右
  backs: [img('back-snow.webp'), img('back-wreath.webp'), img('back-star.webp')],

  // 时间（秒）
  time: {
    title: [1.45, 2.1],    // 起飞时标题先淡下去，从第几秒再亮起来：第一次、再抽时
    fall: 3.4,             // 从风里飘到中间
    unfold: 2.7,           // 从第几秒开始展开
    caption: 3.55,         // 从第几秒出现那句话
    mark: 4.15,            // 从第几秒盖邮戳
    leave: 1.15,           // 旧邮票被风吹走
    overlap: 0.3,          // 旧的吹走多久后，新的开始落下
    hurry: 2.4,            // 飘落时再点一下，加快多少倍
    guard: 1.2,            // 刚停稳的这段时间里点邮票只会抖一下，免得连点把它吹走
  },
  dragThreshold: 10,       // 手指移动超过多少像素算“拨弄邮票”，不算点击
};
