// Settings of page 2, draw a stamp: text, artwork and timing are all changed here
const img = n => new URL(`../../../assets/stamps/${n}`, import.meta.url).href;

export default {
  force: null,             // For testing: 0, 1 or 2 always draws that stamp, null is random

  // Opening
  title: '冬夜来信',
  intro: '圣诞邮票正在风里打盹\n有一张，是留给你的',
  drawLabel: '请风送一张下来',

  // Lines that take turns in the space below while the stamp falls
  flying: ['别眨眼，它正转着圈下来……', '嘘，它在挑一个好位置落脚', '风说：这一张，它挑了很久'],

  // Text below the title after drawing: the first stamp, then later ones (taking turns)
  received: '收到啦\n它转了一圈，落到你手里',
  another: ['风又跑了一趟\n说这张也很配你', '邮差已经认得你了\n这张是他偷偷塞的', '换一张，好运不作废\n前一张的也还算数'],

  againLabel: '再抽一张',
  nextLabel: '看下一个惊喜',
  worth: v => `面值 ${v}`,
  late: '邮票还在路上，请检查网络后再点一下',   // The pictures have not loaded

  // Fronts of the stamps, one at random. No line breaks inside the parts of text. mark: where the postmark goes (from the centre of the stamp, -0.5 to 0.5), its width and its angle in radians. ink: ink colour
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

  // Text on the postmark
  postmark: { top: 'CHRISTMAS', bottom: 'NIGHT POST', day: '25', date: 'DEC 2026' },

  // Backs of the stamps, from left to right in the opening
  backs: [img('back-snow.webp'), img('back-wreath.webp'), img('back-star.webp')],

  // Small decorations: floating sparkles and snowflakes (crayon artwork shared by the whole card)
  star: new URL('../../../assets/deco/star.webp', import.meta.url).href,
  flake: new URL('../../../assets/deco/snowflake2.webp', import.meta.url).href,
  sprig: new URL('../../../assets/deco/sprig.webp', import.meta.url).href,
  snowflake: new URL('../../../assets/deco/snowflake.webp', import.meta.url).href,

  // Times (seconds)
  time: {
    fall: 1.6,             // Drifts from the wind to the middle
    unfold: 1.42,          // When it starts to unfold
    title: 1.55,           // The title fades at take-off. When it returns with new text
    caption: 1.85,         // When the line of text appears
    mark: 2.35,            // When the postmark is stamped
    leave: 0.75,           // The old stamp is blown away
    overlap: 0.25,         // How long after the old one leaves the new one starts to fall
    quiet: 0.6,            // With continued tapping, the buttons appear only after the hand has rested this long, so nobody lands on the next page by accident
  },
  dragThreshold: 10,       // Finger movement above this many pixels is a drag, not a tap
};
