// Every setting of page 1, pull the Christmas cracker. Change values here, page.js can stay as it is
import { width } from '../../sign.js';

export default {
  // -- Artwork (paths relative to index.html; the three cracker pictures share size and position, so they line up exactly) --
  assets: {
    title: './assets/title.webp',           // The handwritten Merry Christmas, made by tools/title.cjs
    full: './assets/cracker-full.png',      // The whole cracker
    left: './assets/cracker-left.png',      // Left half after the snap (if missing or not loaded, the whole picture is cut along the zigzag instead)
    right: './assets/cracker-right.png',    // Right half after the snap
    label: './assets/cracker-label.webp',   // Paper behind the introduction
    slip: './assets/cracker-slip.webp',     // Paper slip for the joke
    flash: './assets/cracker-flash.webp',   // Star-shaped flash of the snap
    rays: './assets/cracker-rays.webp',     // Next frame of the flash: burnt out in the middle, only the outer rays left
    night: './assets/cracker-night.webp',   // Night view that fades in after the snap (background 1, darker, with the lights on. Replace it together with background 1)
    grain: './assets/cracker-grain.webp',   // Dry brush texture over the title and buttons
    crown: './assets/cracker-crown.webp',   // The paper crown that falls out of the cracker
    arrow: './assets/cracker-arrow.webp',   // Arrow above the cracker pointing outwards (this is the right one, the left one is mirrored)
    // Small decorations shared by all four pages
    star: './assets/deco/star.webp',
    holly: './assets/deco/holly.webp',
    sprig: './assets/deco/sprig.webp',
    ginger: './assets/deco/gingerbread.webp',
  },

  // -- Text --
  text: {
    title: 'Merry Christmas',               // The title is a picture. This text is for screen readers only
    sub: '拆一份来自冬夜的圣诞惊喜',
    note: ['在英式圣诞传统里，拉响圣诞拉炮', '就能拆出藏在里面的小礼物与祝福。'],
    sign: (from, to) => (to && width(to + from) <= 22 ? `给 ${to}，来自 ${from}` : `来自 ${from}`),   // Last line on the paper when the link has names. If both names are too long, only the sender is shown
    hint: '点击拉开',                         // Dragging, two fingers and a flick also work, they are just not mentioned
    almost: '再用力一点点',                   // Shown briefly in the hint area when the pull was let go too early
    sideways: '往两边拉哦',                   // Hint after an up or down swipe
    popped: '你的圣诞惊喜已拆封',
    button: '看下一个惊喜',
    slipHead: '附赠：纸皇冠一顶、冷笑话一则',
    slipAgain: '再送一则',                    // Heading from the second joke on
    slipMore: '点一下纸条，还有一则',         // Appears at the bottom of the slip after the answer is revealed
    slipEnd: '没有了，剩下的留给明年',        // All jokes have been read
    // One random joke each time, never the same twice in a row
    jokes: [
      ['圣诞树为什么学不会织毛衣？', '因为它老是掉针。'],
      ['雪人最怕听到哪句夸奖？', '“你好暖啊。”'],
      ['圣诞老人为什么总走烟囱？', '全世界的钥匙，他一把都没带。'],
      ['红鼻子驯鹿一路亮着红灯，圣诞老人怎么还敢往前飞？', '天上没有摄像头。'],
    ],
    forceJoke: null,                          // For testing: 0 to 3 always picks that joke
  },

  // -- Gestures --
  gesture: {
    threshold: 60,       // How many pixels of pulling make it snap (sideways distance for one finger, spread for two)
    edgeMin: 36,         // Near the edge of the screen a finger has little room, so at least this much pulling is enough
    tapSlop: 8,          // Movement up to this many pixels counts as a tap
    chargeMs: 300,       // How long it tightens by itself after a tap before snapping
    lateSoundMs: 700,    // Phones allow sound only when the finger lifts: if it lifts within this time after the snap, the missed sound is played
  },
  shake: {
    enabled: true,       // Flicking the phone works too
    force: 13,           // Strength of the flick (metres per second squared). Higher needs more force
    hits: 2,             // How many peaks within 600 ms count as a flick, so walking does not trigger it
  },

  // -- After the snap --
  autoTransition: false, // true: moves on to page 2 by itself, gently. false: waits for the button
  autoDelayMs: 2600,     // Time to read the text before moving on by itself (counted from the snap)
  revealMs: 550,         // How long after the snap the text and the button appear
  buttonReadyMs: 1200,   // How long after the snap the button can be pressed, so fast taps do not skip the crown and the joke
  punchlineMs: 2700,     // How long after the snap the answer to the joke is revealed
  slipMoreMs: 700,       // How long after the answer the hint about another joke appears

  // -- Confetti: 25 to 35 pieces, those listed in crayons are small crayon snowflakes and sparkles --
  confetti: {
    count: 34,
    crayons: ['./assets/deco/snowflake.webp', './assets/deco/snowflake2.webp', './assets/deco/snowflake.webp', './assets/deco/snowflake2.webp', './assets/deco/star.webp', './assets/deco/star.webp'],
    colors: ['#b9483d', '#4f7358', '#f3deb0', '#e59a98'],  // Warm red, pine green, cream yellow, strawberry pink
  },
};
