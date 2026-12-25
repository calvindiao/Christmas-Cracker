// Settings of page 4, catch a fortune: text, artwork and feel are all changed here
const A = '../../../assets/fortune/';
const deco = f => new URL('../../../assets/deco/' + f, import.meta.url).href;      // Small decorations shared by all four pages
const url = f => new URL(A + f, import.meta.url).href;

export const CONFIG = {
  chances: 2,              // One capsule each time the card is opened, and at most this many per person (counted for the whole browser, across links). After that they can only be viewed again. 0 means no limit (senders previewing their own card have none either). The snow has room for two at most
  force: '',               // Always draws this slip, for testing, for example koi. Leave empty for random
  autoOpenAfter: 4.5,      // How many seconds the capsule waits in front of the viewer before opening by itself. 0 means it must be tapped
  autoOpenAgain: 2.2,       // Shorter wait from the second one on
  dragToTurn: 120,         // How many degrees of dragging the knob count as a full turn
  cardWidth: 0.73,         // Share of the width taken by the open slip. Tap it to enlarge
  quipEvery: 5.2,          // How many seconds until the line below the machine changes

  text: {
    title: '接一颗好运',
    sub: '不用投币，许个愿，转一下旋钮',
    subAgain: '又见面啦，许个新的愿，转一下旋钮',              // Received one last time and has now opened the card again
    titleOne: '好运归你',                                     // Title after returning to the machine with a fortune
    titleFull: '好事成双',
    subDone: '圣诞快乐，愿你天天有好事',
    knob: '转动旋钮，接一颗装着好运的扭蛋',                        // For screen readers
    spinFirst: '先转一下旋钮，接一颗扭蛋再说',                // Tapped the gingerbread man before catching a capsule. The note always comes after it
    openFirst: '先点开雪地上的扭蛋，再来找他',                 // The same for someone who has caught everything already
    hint: '往下看，转一转中间那个旋钮',                        // Tapped another part of the machine
    knob2: '都敲醒啦，快拧下面那个旋钮',                       // Keeps knocking on the glass
    more: '再多转一点点，它快出来了',                          // Let go before the knob was turned far enough
    turnAgain: '再转一下，刚才那颗还在等你',                   // Turned it last time but closed the page before seeing the slip
    turning: '别急，好运正在排队下来',
    dropping: '有一颗自己举手了',
    egg: '就是它，点一下打开',
    opened: '圣诞快乐 好运归你',                               // The comma of the title font sits in the middle of its box, so no punctuation here
    openedFrom: name => `${name} 祝你圣诞快乐`,                // Used when the main settings contain a sender name
    openedRare: '接到隐藏款了',
    openedLast: '好事成双 都归你',
    openedLastRare: '好事成双 还有隐藏款',
    save: '保存这张签',
    again: '再接一颗',
    other: i => ['看第一张', '看第二张'][i],
    home: '回扭蛋机',
    take: '收下这份好运',                                     // After the slip, back to the machine, where the gingerbread man holds out the closing note
    restart: '从头再玩',
    restartFull: '从头再看',                                   // Everything received, coming back will not add another
    saved: '收好了，新一年的好运归你',
    savedNote: '收好了，还有张纸条等你',                      // The note has not been read yet
    preview: '（预览）',                                       // Follows the line below the slip when the sender is previewing, and is printed on the saved picture too
    savedBtn: '已收好',
    saveAgain: '再存一次',
    look: '点一下签，放大看',
    unlook: '再点一下收回',
    stuck: '哎呀卡住了，姜饼人来帮忙',
    kept: name => `打开${name}再看看`,                         // For screen readers
    noteComing: '别急，先看看姜饼人带了什么',                  // Turned the knob while the note is still on its way
    noteFrom: name => `${name}托姜饼人带来一张纸条，点一下打开`,      // He holds it out and waits until it is tapped
    noteAny: '姜饼人带来一张纸条，点一下打开',
    noteLands: '再点一下纸条，可以放大看',
    noteOpen: '打开纸条',                                      // For screen readers
    // Lines that take turns on the snow after the note is written
    reply: name => `回到聊天里，跟${name}说一声吧`,
    replyAny: '回到聊天里，跟寄卡的人说一声吧',
    keptOne: '你的好运在雪地上，点开还能再看',
    keptTwo: '两颗好运都在雪地上，点开还能再看',
    knobDone: '旋钮，你的好运已经在雪地上了',                  // For screen readers
    declined: '没关系，想存的时候再点一次',
    manual: '长按图片，存进相册或发给朋友',
    manualClose: '存好了',
    saveFailed: '图片没有生成出来，可以先截图留着',
  },
  // Lines that take turns below the machine
  quips: [
    '先转一下中间的旋钮，接一颗扭蛋',
    '圣诞老人刚来补过货，里面全是好消息',
    '敲敲玻璃，好运会醒得快一点',
    '转旋钮的时候笑一下，签会更甜',
    '手气这种事，转了才知道',
  ],
  // The small note stuck on the glass after a fortune, which closes the whole card. Uses the text of the sender (ctx.card.note) if there is one, otherwise the text here
  note: {
    hello: name => `${name}，`,
    text: '你能翻到这里，真好。愿你新的一年，天天都有一点小开心。',
    size: 19, min: 12,       // Font size. Shrinks to min when the text does not fit
    perChar: 0.12, stopPause: 0.2, rowPause: 0.3, longest: 4.4,      // Written one character at a time: seconds per character, pauses after punctuation and at line breaks, and the longest time for the whole note
  },
  // Lines that take turns for someone who received one last time and opened the card again
  quipsAgain: ['先转一下中间的旋钮，再接一颗', '上一颗在雪地上，点开还能再看', '这一颗要许个更大的愿', '转旋钮的时候笑一下，签会更甜'],
  // Said in order when the knob is turned after receiving one. Never mentions a used-up limit. spentOnce: done for this visit, more next time. spent: everything received, without suggesting there will be more
  spentOnce: [
    '旋钮说这次转够了，下次见面再转',
    '好运要一颗一颗来，这颗已经是你的了',
    '姜饼人摇摇头，说好运已经在你这儿了',
    '剩下的扭蛋睡着了，嘘，轻一点',
  ],
  spent: [
    '剩下的扭蛋商量了一下，决定在里面过年',
    '旋钮转晕了，要睡到明年圣诞',
    '口袋太满好运会掉出来，两颗刚刚好',
    '姜饼人摇摇头，说好运已经在你这儿了',
    '圣诞老人说，剩下的留给下一位',
  ],
  spentEvery: 2.2,         // Each line above stays for at least this many seconds, however often it is tapped
  // One of these at random when the glass is knocked
  knocks: ['别敲啦，里面的好运要晕了', '它们在里面换了个座位', '听见了听见了，正在挑最好的一颗'],

  // Knocking on the glass or tapping the gingerbread man after receiving one
  knocksDone: ['别敲啦，里面的好运要晕了', '它们在里面换了个座位'],
  gingers: ['姜饼人踮起脚，祝你圣诞快乐', '姜饼人说，纸条是他抱着跑来的', '姜饼人闻起来有一点点甜'],

  // The 8 slips: picture, screen reader text and the line below. capsule fixes the capsule colour, random if missing. odds is the chance per draw (0.05 is 5%), slips without it share the rest equally
  signs: [
    { id: 'best-luck', name: '上上签', say: '备忘录里攒了很久的计划，今年一个个爽快打钩！想到就放手去干，顺风顺水带火花，件件都有响亮回音！', quip: '先挑最小的一件，今晚就能打钩' },
    { id: 'breakthrough', name: '破局签', say: '卡住的难题，在散步吹风、或吃顿热饭的功夫突然就通了。新念头冒出来别犹豫，大胆去试，准有惊喜！', quip: '钥匙说不定就在兜里，再找找看' },
    { id: 'easter-egg', name: '彩蛋签', say: '恭喜扭到隐藏惊喜！快把这张签截图发我，咖啡、奶茶或者一顿热乎夜宵，随时找我请客兑现！', quip: '这张最值钱，先存好，凭签兑现', rare: true, odds: 0.05, capsule: 'white' },
    { id: 'freedom', name: '自在签', say: '想热闹就约上好友笑到深夜，想独处就窝进沙发追剧听歌。把不喜欢的日程通通划掉，怎么开心怎么来，新的一年，你说了算！', quip: '新年第一条规矩：你开心最大' },
    { id: 'health', name: '健康签', say: '干饭香喷喷，沾枕头就能一觉睡到自然醒！每天掀开被子都神清气爽有劲儿，一年到头少折腾，体检报告一路全绿！', quip: '今晚早点睡，这张签从枕头开始生效' },
    { id: 'koi', name: '锦鲤签', say: '出门一路绿灯，落雨前刚好迈进家门，想谁谁就发来消息！新的一年，多的是这种刚刚好的顺心事！', quip: '锦鲤已经朝你游过来了，记得接住' },
    { id: 'travel', name: '远行签', say: '背上包说走就走，换个城市晒晒太阳。逛几条没走过的街，看几场好看的日落，把鲜活的世界装进眼里。', quip: '行李箱听见了，已经在门口等你' },
    { id: 'wealth', name: '财气签', say: '正财偏财争先往兜里钻，账户数字一路往上蹿。想吃的大餐、想买的小玩意统统不手软，今年只管痛快享福！', quip: '口袋留个空位，财神说他路上不堵', capsule: 'yellow' },
  ],

  // The saved picture (1080×1920)
  poster: {
    title: '圣诞好运签',
    foot: '圣诞快乐，2026',
    to: name => `送给 ${name}`,
    from: name => `来自 ${name}`,
    file: name => `圣诞好运签-${name}.png`,
    background: new URL('../../../assets/bg-page2.jpg', import.meta.url).href,
  },

  img: {
    machine: url('machine.webp'), glass: url('glass.webp'), knob: url('knob.webp'), flap: url('flap.webp'), turn: url('turn.webp'),
    balls: url('balls.webp'), snowFar: url('snow-far.webp'), snowNear: url('snow-near.webp'), snowWide: url('snow-wide.webp'), foot: url('foot.webp'), cast: url('cast.webp'), bits: url('bits.webp'),
    sprig: deco('sprig.webp'), ginger: deco('gingerbread.webp'), star: deco('star.webp'), flake: deco('snowflake2.webp'), holly: deco('holly.webp'), burst: url('burst.webp'), leak: url('leak.webp'), ground: url('ground.webp'), snowFront: url('snow-front.webp'), shade: url('shade.webp'), note: url('note.webp'),
    back: url('sign-back.webp'), crease: url('sign-crease.webp'), signShadow: url('sign-shadow.webp'),
    capsule: c => url(`capsule-${c}.webp`), sign: id => url(`sign-${id}.webp`),
  },
};
