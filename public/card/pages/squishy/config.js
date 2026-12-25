// Everything adjustable on page 3, the squishy toy. Run tools/fonts.py after changing the text
const deco = f => new URL('../../../assets/deco/' + f, import.meta.url).href;   // Small crayon decorations shared by all four pages
export const CONFIG = {
  title: '捏碎它，不用赔',                     // Main title
  sub: '今年攒的烦恼，都让它替你碎',           // Subtitle
  skip: '先不捏了，看下一个惊喜',              // Button to the next page while the toy is not finished (modest, but always available)
  next: '看下一个惊喜',                        // The same button once the toy is finished (becomes the main red button)
  whole: ['用力', '一捏'],                     // Round sticker: holding it squeezes with four fingers at once
  renew: ['再捏', '一次'],                     // The round sticker turns into this once finished
  retry: ['再试', '一次'],                     // The round sticker turns into this when loading failed

  base: '../../../squishy/',                   // Folder of the squishy toys (relative to this file)
  force: '',                                   // For testing: always brings out this toy (gingerbread / sock / snowman). Empty means random, never the same on two visits in a row
  version: '45',                               // Change this whenever a file in public/squishy/ changes. Browsers keep those files for a day, and a new value makes phones that opened the card before fetch them right away
  files: ['model.bin', 'albedo.jpg', 'normal.jpg', 'rough.jpg', 'film1.jpg', 'film2.jpg', 'shade.jpg'],

  pad: { up: 56, down: 88, side: 20 },         // How many pixels the 3D canvas extends on each side, so the star clip and the lace are not cut off while the bag is dragged around
  settle: 750,                                 // Start 3D only after the page turn has finished (milliseconds), so the turn stays smooth
  seal: 1000,                                  // How long the bag is being sealed when the toy was already built in the background (milliseconds)
  timeout: 45000,                              // Offer a retry if it is not ready after this long
  hintAfter: 900,                              // Wait before the first demonstration
  idle: 4800,                                  // How long after the last touch the mitten demonstrates again
  lineGap: 2600,                               // Shortest time between two lines
  swayGap: 700,                                // The decorations sway when something breaks. Shortest time between two sways
  receiptAfter: 500,                           // The receipt prints no earlier than this after finishing
  restFor: 200,                                // And only after the hands have rested this long, so it does not interrupt someone still kneading
  receiptBy: 1200,                             // But at the latest this long after finishing, even while still held
  nudgeAfter: 4,                               // Someone who only taps and never holds is pointed to the round sticker after this many taps
  late: .6,                                    // From this share on, the hint suggests kneading the corners

  // Decorations in the empty space: lights hang at the top, cane leans on the corner of the slip, flakes float on both sides of the toy
  deco: { lights: deco('lights.webp'), cane: deco('candycane.webp'), flakes: [deco('snowflake.webp'), deco('snowflake2.webp')] },

  // The small line at the bottom that says how to play
  tips: { load: '正在装袋', open: '正在封口', tap: '伸手按住，捏一下', hold: '别松手，一直捏下去', whole: '懒得揉？按住右上角那张圆贴纸', grip: '对，就这样，别松手', knead: '按着来回揉，越揉越碎', late: '快透了，边边角角也揉一揉', done: '没捏够就再来一次，捏够了往下看', early: '马上就好，先别急着下手', error: '网络打了个盹，再试一次吧' },

  toys: {
    gingerbread: {
      name: '姜饼人', bytes: 2.87e6,           // bytes: total size of all files, used for the download progress
      tag: ['净含量', '一整年的烦恼'], tagAt: [-.95, 5.45, 'left'],   // Small text in the empty space: [x, y] in toy coordinates, and the direction it runs
      spot: [0, -.9], swirl: .95,              // Where the mitten demonstrates (toy coordinates) and the size of its circles
      edges: [[-1.1, -2.2], [.2, 2.3], [1.1, -2.2]],   // Demonstrates at these corners when almost finished
      load: '等我系个领结，见客人要体面',
      lines: [
        [0, '我刚出炉，外脆里软，不信捏捏看'],
        ['tap', '看见没，这身脆皮可贵了'],
        [.04, '裂了裂了，没事，我一点不疼'],
        [.14, '左边再来点，那儿攒着上周的加班'],
        [.30, '我已经不成饼形了，你的肩膀松了没'],
        [.48, '现在是一袋姜饼馅，闻着更香了'],
        [.66, '揉匀点，我还想当块饼干底'],
        [.84, '别停，还剩最后一口气，是你的闷气'],
        ['done', '透了透了！今年的烦恼，到我这儿结清'],
      ],
      idle: ['发什么呆，我还没碎完呢', '别心疼，我就是来挨捏的', '手酸了？换只手接着捏'],
    },
    sock: {
      name: '圣诞袜', bytes: 1.72e6,
      tag: ['配料表', '烦恼若干'], tagAt: [-1.2, 4.95, 'right'],
      spot: [.35, -.7], swirl: .9,
      edges: [[-1.3, -1.5], [.9, 1.7], [1.1, -1.5]],
      load: '正在翻面，洗过的，放心',
      lines: [
        [0, '礼物不在我里面，不信你捏捏看'],
        ['tap', '硬的吧？在窗台上冻了一整晚'],
        [.04, '哎，捏到脚趾头了'],
        [.14, '圣诞树倒了，不用扶，继续'],
        [.30, '尺码捏没了，就当均码吧'],
        [.48, '再捏下去，圣诞老人只能塞红包了'],
        [.66, '里里外外都松了，你也松一松'],
        [.84, '最后几下，把周一也一起捏进去'],
        ['done', '袜子捏扁了，烦恼也塞不进来了'],
      ],
      idle: ['另一只还在洗衣机里，先捏我', '往脚尖捏，那边还是脆的', '别停，我不臭'],
    },
    snowman: {
      name: '雪人', bytes: 2.06e6,
      tag: ['保质期', '到你开心为止'], tagAt: [-1.2, 4.95, 'right'],
      spot: [0, -.9], swirl: .9,
      edges: [[-1.2, -1.7], [0, 2.1], [1.2, -1.7]],
      load: '路上有点滑，雪人马上到',
      lines: [
        [0, '趁我还没化，快来捏我'],
        ['tap', '冻得结实着呢，再使点劲'],
        [.04, '鼻子歪了？歪着也好看'],
        [.14, '围巾别摘，肚子随便捏'],
        [.30, '你的手好暖，我有点站不住了'],
        [.48, '雪人的尽头，是一袋快乐的奶油'],
        [.66, '胡萝卜呢？算了，不找了'],
        [.84, '再揉两下，我就能去过春天了'],
        ['done', '我化了，你也松口气吧'],
      ],
      idle: ['愣着干嘛，我又不会冷', '轻点重点都行，我没有骨头', '帽子也能捏，别客气'],
    },
  },
  bell: '铃铛也能敲着玩，随便敲',
  frame: name => `${name}捏捏乐，按住捏碎`,       // For screen readers
  poster: name => `装在透明小袋里的${name}`,     // For screen readers
  stuck: name => `${name}卡在半路上了`,          // Loading failed

  // Reward for finishing: a printed receipt with real numbers
  receipt: {
    shop: '圣诞解压铺',
    rows: [['商品', d => d.name + ' 1 只'], ['捏了', d => d.count + ' 下'], ['碎成', d => d.pieces + ' 片'], ['用时', d => d.secs + ' 秒']],
    foot: [['烦恼', () => '已碎，概不退换'], ['找零', () => '一身轻松'], ['买单', d => d.from]],   // The last line appears only when card/config.js has a sender name
    close: '截图留念，点一下收起',
    stamp: '',                                 // Picture of the round stamp. Empty uses squishy/card/stamp.webp
  },
};
