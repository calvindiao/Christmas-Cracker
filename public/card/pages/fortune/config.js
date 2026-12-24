// 第 4 页「扭蛋幸运签」的配置：文案、素材、手感都在这里改
const A = '../../../assets/fortune/';
const url = f => new URL(A + f, import.meta.url).href;

export const CONFIG = {
  force: '',               // 固定抽到某一张，测试用，例如 'koi'；留空就是随机
  autoOpenAfter: 4.5,      // 扭蛋跳到眼前后，几秒没点就自己打开；0 表示一定要点
  autoOpenAgain: 3,        // 第二次起等得短一点
  againAutoTurn: true,     // 点「再扭一颗」后旋钮自动转；false 表示让用户自己再转一次
  dragToTurn: 120,         // 拖着旋钮转多少度就算扭成功
  quipEvery: 5.2,          // 机器下面那句话几秒换一句

  text: {
    title: '扭一颗幸运签',
    sub: '不用投币，许个愿，转一下旋钮',
    knob: '转动旋钮，扭出一颗幸运扭蛋',                        // 读屏用
    hint: '往下看，转一转中间那个旋钮',                        // 点到机器别的地方
    knob2: '别敲我啦，拧下面那个旋钮',                         // 一直敲玻璃
    more: '再多转一点点，它快出来了',                          // 旋钮没转够就松手
    turning: '咔嗒、咔嗒，好运正在排队',
    dropping: '有一颗自己举手了',
    egg: '就是它，点一下打开',
    opened: '今晚的好运归你了',
    openedRare: '扭到隐藏款了',
    save: '保存这张签',
    again: '再扭一颗',
    restart: '从头再玩',
    saved: '收好了，新一年的好运归你',
    savedBtn: '已收好',
    count: (n, all) => `已扭到 ${n}/${all}`,
    countAll: '8 张好运集齐了',
    declined: '没关系，想存的时候再点一次',
    manual: '长按图片，存进相册',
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
  // 敲玻璃时随机说一句
  knocks: ['别敲啦，里面的好运要晕了', '它们在里面换了个座位', '听见了听见了，正在挑最好的一颗'],
  // 罐子每次冒出来的拟声词
  sounds: { turn: '咔嗒', roll: '咕噜', pop: '啵！' },

  // 8 张签：图、读屏文字、签下面的一句话。capsule 指定扭蛋颜色，不写就随机
  signs: [
    { id: 'best-luck', name: '上上签', say: '备忘录里攒了很久的计划，今年一个个爽快打钩！想到就放手去干，顺风顺水带火花，件件都有响亮回音！', quip: '备忘录先放着，明年它自己会打钩' },
    { id: 'breakthrough', name: '破局签', say: '卡住的难题，在散步吹风、或吃顿热饭的功夫突然就通了。新念头冒出来别犹豫，大胆去试，准有惊喜！', quip: '卡住的事先放着，去吃顿热的再说' },
    { id: 'easter-egg', name: '彩蛋签', say: '恭喜扭到隐藏惊喜！快把这张签截图发我，咖啡、奶茶或者一顿热乎夜宵，随时找我请客兑现！', quip: '这张最值钱，先存好，凭签兑现', rare: true, capsule: 'white' },
    { id: 'freedom', name: '自在签', say: '想热闹就约上好友笑到深夜，想独处就窝进沙发追剧听歌。把不喜欢的日程通通划掉，怎么开心怎么来，新的一年，你说了算！', quip: '新年第一条规矩：你开心最大' },
    { id: 'health', name: '健康签', say: '干饭香喷喷，沾枕头就能一觉睡到自然醒！每天掀开被子都神清气爽有劲儿，一年到头少折腾，体检报告一路全绿！', quip: '今晚早点睡，这张签从枕头开始生效' },
    { id: 'koi', name: '锦鲤签', say: '出门一路绿灯，落雨前刚好迈进家门，想谁谁就发来消息！新的一年，多的是这种刚刚好的顺心事！', quip: '锦鲤已经朝你游过来了，记得接住' },
    { id: 'travel', name: '远行签', say: '背上包说走就走，换个城市晒晒太阳。逛几条没走过的街，看几场好看的日落，把鲜活的世界装进眼里。', quip: '行李箱听见了，已经在门口等你' },
    { id: 'wealth', name: '财气签', say: '正财偏财争先往兜里钻，账户数字一路往上蹿。想吃的大餐、想买的小玩意统统不手软，今年只管痛快享福！', quip: '口袋留个空位，财神说他路上不堵', capsule: 'yellow' },
  ],

  // 保存下来的签卡（1080×1920）
  poster: {
    title: '圣诞幸运签',
    foot: '圣诞快乐，2026',
    to: name => `送给 ${name}`,
    from: name => `来自 ${name}`,
    file: name => `圣诞幸运签-${name}.png`,
    background: new URL('../../../assets/bg-page2.jpg', import.meta.url).href,
  },

  img: {
    machine: url('machine.webp'), glass: url('glass.webp'), knob: url('knob.webp'), flap: url('flap.webp'), turn: url('turn.webp'),
    balls: url('balls.webp'), snowFar: url('snow-far.webp'), snowNear: url('snow-near.webp'), foot: url('foot.webp'), burst: url('burst.webp'), leak: url('leak.webp'), ground: url('ground.webp'),
    back: url('sign-back.webp'), crease: url('sign-crease.webp'), signShadow: url('sign-shadow.webp'),
    capsule: c => url(`capsule-${c}.webp`), sign: id => url(`sign-${id}.webp`),
  },
};
