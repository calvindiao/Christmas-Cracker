// 第 4 页「接一颗好运」的配置：文案、素材、手感都在这里改
const A = '../../../assets/fortune/';
const deco = f => new URL('../../../assets/deco/' + f, import.meta.url).href;      // 四页共用的小装饰
const url = f => new URL(A + f, import.meta.url).href;

export const CONFIG = {
  chances: 2,              // 每次打开贺卡接一颗，每个人一共最多接几颗（整个浏览器一起算，换链接也一样），接满就只能回看；0 是不限（寄卡的人自己预览时也不限）。雪地上最多摆两颗
  force: '',               // 固定抽到某一张，测试用，例如 'koi'；留空就是随机
  autoOpenAfter: 4.5,      // 扭蛋跳到眼前后，几秒没点就自己打开；0 表示一定要点
  autoOpenAgain: 2.2,       // 第二次起等得短一点
  dragToTurn: 120,         // 拖着旋钮转多少度就算扭成功
  cardWidth: 0.73,         // 展开后的签占画幅宽度多少；点一下能放大看
  quipEvery: 5.2,          // 机器下面那句话几秒换一句

  text: {
    title: '接一颗好运',
    sub: '不用投币，许个愿，转一下旋钮',
    subAgain: '又见面啦，许个新的愿，转一下旋钮',              // 上次接过一颗，这次又打开
    titleOne: '好运归你',                                     // 接到以后回到机器前，标题换成这句
    titleFull: '好事成双',
    subDone: '圣诞快乐，愿你天天有好事',
    knob: '转动旋钮，接一颗装着好运的扭蛋',                        // 读屏用
    hint: '往下看，转一转中间那个旋钮',                        // 点到机器别的地方
    knob2: '都敲醒啦，快拧下面那个旋钮',                       // 一直敲玻璃
    more: '再多转一点点，它快出来了',                          // 旋钮没转够就松手
    turnAgain: '再转一下，刚才那颗还在等你',                   // 上次转了没看到签就关掉了
    turning: '别急，好运正在排队下来',
    dropping: '有一颗自己举手了',
    egg: '就是它，点一下打开',
    opened: '圣诞快乐 好运归你',                               // 标题字体的逗号会落在字框正中，所以不用标点
    openedFrom: name => `${name} 祝你圣诞快乐`,                // 总配置里填了署名就用这一句
    openedRare: '接到隐藏款了',
    openedLast: '好事成双 都归你',
    openedLastRare: '好事成双 还有隐藏款',
    save: '保存这张签',
    again: '再接一颗',
    other: i => ['看第一张', '看第二张'][i],
    home: '回扭蛋机',
    toNote: '看写给你的纸条',                                 // 看过签，引着去看收尾的小纸条
    toNoteFrom: name => `看${name}的纸条`,                    // 名字不长就用这句
    restart: '从头再玩',
    restartFull: '从头再看',                                   // 都接到了，再来也不会多一颗
    saved: '收好了，新一年的好运归你',
    savedNote: '收好了，还有张纸条等你',                      // 纸条还没看
    preview: '（预览）',                                       // 寄卡的人先看一眼时，跟在签下面那句话后面，也印在保存的图上
    savedBtn: '已收好',
    saveAgain: '再存一次',
    look: '点一下签，放大看',
    unlook: '再点一下收回',
    stuck: '哎呀卡住了，姜饼人来帮忙',
    kept: name => `打开${name}再看看`,                         // 读屏用
    noteComing: '别急，先看看姜饼人带了什么',                  // 纸条还在路上就去转旋钮
    noteFrom: name => `${name}托姜饼人带来一张纸条，点一下放大看`,
    noteLands: '姜饼人带来一张纸条，点一下放大看',
    // 纸条写完以后，雪地上轮流出现的话
    reply: name => `回到聊天里，跟${name}说一声吧`,
    replyAny: '回到聊天里，跟寄卡的人说一声吧',
    keptOne: '你的好运在雪地上，点开还能再看',
    keptTwo: '两颗好运都在雪地上，点开还能再看',
    knobDone: '旋钮，你的好运已经在雪地上了',                  // 读屏用
    declined: '没关系，想存的时候再点一次',
    manual: '长按图片，存进相册或发给朋友',
    manualClose: '存好了',
    saveFailed: '图片没有生成出来，可以先截图留着',
  },
  // 机器下面轮流出现的话
  quips: [
    '圣诞老人刚来补过货，里面全是好消息',
    '敲敲玻璃，好运会醒得快一点',
    '转旋钮的时候笑一下，签会更甜',
    '手气这种事，转了才知道',
  ],
  // 接到好运以后贴在玻璃罐上的小纸条，整张贺卡的收尾。寄卡人写了话就用寄卡人的（ctx.card.note），没写用这里的
  note: {
    hello: name => `${name}，`,
    text: '你能翻到这里，真好。愿你新的一年，天天都有一点小开心。',
    size: 19, min: 12,       // 字号，写不下就缩小，最小到 min
    perChar: 0.12, stopPause: 0.2, rowPause: 0.3, longest: 4.4,      // 一个字一个字写出来：每个字几秒，标点后、换行时各停多久，整张最多写多久
  },
  // 上次接过一颗，这次又打开，轮流出现的话
  quipsAgain: ['上一颗在雪地上，点开还能再看', '姜饼人还留着纸条，点一下他就拿出来', '这一颗要许个更大的愿', '转旋钮的时候笑一下，签会更甜'],
  // 接过了还去转旋钮，就按顺序说一句。不说「次数用完」。spentOnce 是这次接过了、下次打开还有；spent 是都接到了，不让人以为还会再有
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
  spentEvery: 2.2,         // 上面的话每句至少停几秒，再怎么敲也不换
  // 敲玻璃时随机说一句
  knocks: ['别敲啦，里面的好运要晕了', '它们在里面换了个座位', '听见了听见了，正在挑最好的一颗'],

  // 接过以后再敲玻璃、点姜饼人
  knocksDone: ['别敲啦，里面的好运要晕了', '它们在里面换了个座位'],
  gingers: ['姜饼人踮起脚，祝你圣诞快乐', '姜饼人说，纸条是他抱着跑来的', '姜饼人闻起来有一点点甜'],

  // 8 张签：图、读屏文字、签下面的一句话。capsule 指定扭蛋颜色，不写就随机；odds 是每抽一次抽中它的机会（0.05 就是 5%），不写就平分剩下的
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

  // 保存下来的签卡（1080×1920）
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
